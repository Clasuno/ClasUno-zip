-- ClasUno · 26 · Arreglos de la revisión del 22-dic-2026 (seguridad y fallos que la web no puede arreglar sola)
-- Se pega entero en Supabase → SQL Editor → Run, DESPUÉS de los SQL 11 a 25. Se puede volver a ejecutar sin romper nada. No borra nada.
--
--   1. Una clase cancelada o rechazada no puede volver a «aceptada», ni aceptarse una hora que ya ha pasado, y nadie cambia
--      por su cuenta la hora, el sitio, el alumno o la asignatura de una clase ya pedida (para eso está «Proponer otra hora»).
--   2. Permisos de lectura y escritura que les faltaban a las tablas de cupones, marcadores y correos enviados.
--   3. Tus profes en pausa: la familia sigue viendo su nombre y su foto en sus clases y mensajes.
--   4. Un profe en pausa que cambia sus estudios también vuelve a revisión.
--   5. Grupos: dos familias a la vez no pueden pasarse de plazas, quien ya está dentro puede volver a abrir la invitación,
--      el código de invitación no se puede leer desde fuera y solo un profe con ficha revisada publica grupos.

do $$ begin
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'clases' and column_name in ('lugar', 'asignatura', 'propuesta_en')) < 3 then
    raise exception 'Antes hay que ejecutar los SQL 21, 22 y 24';
  end if;
end $$;

-- ---------- 1. Cambios de estado de una clase ----------
create or replace function private.clases_cambio_valido() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- El cierre automático, el equipo desde Supabase y las funciones de «Proponer otra hora» llevan sus propias comprobaciones
  if auth.uid() is null or coalesce(current_setting('clasuno.cierre', true) = '1', false) or coalesce(current_setting('clasuno.propuesta', true) = '1', false) then return new; end if;
  if new.estado is distinct from old.estado then
    if old.estado in ('cancelada', 'rechazada') then raise exception 'Esa clase ya no está pendiente'; end if;
    if new.estado in ('aceptada', 'rechazada') and old.estado <> 'pedida' then raise exception 'Esa solicitud ya está respondida'; end if;
    if new.estado = 'aceptada' and old.empieza < now() then raise exception 'Esa hora ya ha pasado: propón otra a la familia'; end if;
  end if;
  new.empieza := old.empieza; new.lugar := old.lugar; new.alumno := old.alumno; new.asignatura := old.asignatura;
  return new;
end $$;
-- El nombre va delante de «clases_calcular»: los disparadores se ejecutan por orden alfabético
drop trigger if exists clases_a_cambio_valido on public.clases;
create trigger clases_a_cambio_valido before update on public.clases for each row execute function private.clases_cambio_valido();

-- ---------- 2. Permisos (las reglas RLS de cada tabla siguen mandando: cada uno solo ve lo suyo) ----------
do $$ begin
  if to_regclass('public.cupones') is not null then grant select on public.cupones to authenticated; end if;
  if to_regclass('public.invitaciones') is not null then grant select on public.invitaciones to authenticated; end if;
  if to_regclass('public.marcadores') is not null then grant select, insert, update, delete on public.marcadores to authenticated; end if;
  if to_regclass('public.correos_enviados') is not null then grant select on public.correos_enviados to authenticated; end if;
end $$;

-- ---------- 3. Los profes con los que tienes clases, chat o grupo, aunque no estén publicados ----------
create or replace function public.mis_profes()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nombre', trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), 'avatar', p.avatar_url)), '[]'::jsonb)
  from public.profiles p
  where auth.uid() is not null and p.id in (
    select c.teacher_id from public.clases c where c.familia_id = auth.uid()
    union select v.teacher_id from public.conversations v where v.student_id = auth.uid()
    union select g.teacher_id from public.grupos g join public.grupo_miembros m on m.grupo_id = g.id where m.familia_id = auth.uid() and g.teacher_id is not null);
$$;
revoke all on function public.mis_profes() from public, anon;
grant execute on function public.mis_profes() to authenticated;

-- ---------- 4. Cambiar los estudios con la ficha en pausa también la manda a revisión ----------
create or replace function private.proteger_profe() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if private.es_admin() or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' or session_user = 'postgres' then
    new.updated_at := now(); return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.verified := false; new.certificado := false; new.classes_count := 0; new.positive_reviews := 0;
  else
    new.verified := old.verified; new.certificado := old.certificado; new.classes_count := old.classes_count; new.positive_reviews := old.positive_reviews;
    new.status := case when old.status in ('approved', 'paused') and (new.degree is distinct from old.degree or new.center is distinct from old.center) then 'pending'
                       when new.status = 'paused' and old.status = 'approved' then 'paused'
                       when new.status = 'approved' and old.status = 'paused' then 'approved'
                       else old.status end;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- ---------- 5. Grupos ----------
create or replace function public.grupo_con_sitio()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare n int;
begin
  -- Quien ya está dentro no ocupa otra plaza (vuelve a abrir la invitación)
  if exists (select 1 from public.grupo_miembros where grupo_id = new.grupo_id and familia_id = new.familia_id) then return new; end if;
  -- «for update»: si dos familias entran a la vez en la última plaza, la segunda espera y ve el grupo ya completo
  select plazas into n from public.grupos where id = new.grupo_id for update;
  if (select count(*) from public.grupo_miembros where grupo_id = new.grupo_id) >= n then raise exception 'El grupo está completo'; end if;
  return new;
end $$;

-- En una base montada con 0-base-clasuno.sql el disparador llamaba a otra función con el mismo nombre (private): que use esta
drop trigger if exists grupo_con_sitio on public.grupo_miembros;
create trigger grupo_con_sitio before insert on public.grupo_miembros for each row execute function public.grupo_con_sitio();

-- El código de invitación no se puede leer de la tabla: solo lo dan las funciones, a quien ya está dentro o tiene el enlace.
do $$ declare cols text; begin
  select string_agg(quote_ident(column_name), ', ') into cols from information_schema.columns where table_schema = 'public' and table_name = 'grupos' and column_name <> 'codigo';
  revoke select on public.grupos from anon, authenticated;
  execute format('grant select (%s) on public.grupos to anon, authenticated', cols);
end $$;

-- Solo un profe con la ficha revisada publica grupos (la web ya lo hace así; esto lo comprueba también la base de datos)
drop policy if exists "grupos_profe" on public.grupos;
create policy "grupos_profe" on public.grupos for all to authenticated using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()) and exists (select 1 from public.teacher_profiles t where t.user_id = (select auth.uid()) and t.status::text in ('approved', 'paused')));

-- Comprobar (opcional):
-- select public.mis_profes();   → [] desde el editor
-- select tgname from pg_trigger where tgrelid = 'public.clases'::regclass and not tgisinternal order by 1;   → sale clases_a_cambio_valido
