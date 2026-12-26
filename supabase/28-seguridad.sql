-- ClasUno · 28 · Seguridad (revisión del 26-dic-2026)
-- Se pega entero en Supabase → SQL Editor → Run, DESPUÉS de los SQL 11 a 27. Se puede volver a ejecutar. No borra ningún dato.
-- (Más cómodo: supabase/todo-junto-28-a-30.sql lleva este, el de los avisos en el móvil y el de los mensajes.)
--
-- Todo lo de aquí CIERRA cosas que se podían hacer llamando a la base de datos por fuera de la web; ninguna regla de antes se abre.
--   1. Un profe que el equipo ha puesto en pausa no se puede volver a publicar él solo, ni aceptar clases nuevas.
--      Y si un profe verificado se cambia el nombre, pierde el «verificado» hasta que el equipo lo revise (admin.html). Su ficha sigue publicada.
--   2. La familia no puede cancelar una clase aceptada que ya ha empezado (antes, por fuera de la web, se quedaba sin pagar).
--   3. Los correos de «grupo nuevo en tu zona»: sin enlaces en el nombre y como mucho 2 al día por persona que crea grupos.
--   4. Un ajuste de avisos raro en una cuenta ya no deja sin recordatorios a todas las demás.
--   5. Lista de espera: sin enlaces en el nombre ni en la zona y como mucho 100 correos a la hora.
--   6. Al borrar una cuenta se borra también el rastro de su correo en «correos_enviados».
--   7. La fecha de los mensajes y de las reseñas la pone la base de datos, no quien escribe («Responde en…» y el ranking no se falsean).
--   8. El precio de grupo, solo con profes que dan grupos. Una nota solo se asocia a un profe con el que ya hay clase aceptada o hecha.
--   9. Contador de uso del corrector de deberes (lo usa la función corregir-deberes) para que nadie gaste la cuenta de Claude.
--  10. Las funciones internas (esquema private) no las puede ejecutar nadie desde fuera, salvo las dos que necesitan las reglas.

do $$ begin
  if to_regprocedure('public.borrar_mi_cuenta(text)') is null or to_regclass('public.correos_enviados') is null then
    raise exception 'Antes hay que ejecutar los SQL 11 a 27';
  end if;
end $$;

-- ---------- 1. Pausa del equipo ----------
alter table public.teacher_profiles add column if not exists pausa_equipo boolean not null default false;
create or replace function private.proteger_profe() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if private.es_admin() or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' or session_user = 'postgres' then
    -- Quien pausa es el equipo: solo el equipo la vuelve a publicar
    if tg_op = 'UPDATE' and new.status is distinct from old.status then new.pausa_equipo := (new.status::text = 'paused' and new.user_id is distinct from auth.uid()); end if;
    new.updated_at := now(); return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.verified := false; new.certificado := false; new.classes_count := 0; new.positive_reviews := 0; new.pausa_equipo := false;
  else
    -- «clasuno.nombre» lo pone private.nombre_cambiado() y solo sirve para quitar el verificado, nunca para ponerlo
    new.verified := old.verified and coalesce(current_setting('clasuno.nombre', true), '') <> '1';
    new.certificado := old.certificado; new.classes_count := old.classes_count; new.positive_reviews := old.positive_reviews;
    new.pausa_equipo := old.pausa_equipo;
    if old.pausa_equipo and old.status = 'paused' and new.status = 'approved' then
      raise exception 'El equipo de ClasUno ha pausado tu ficha. Escríbenos a gestion@clasuno.com para volver a publicarla.';
    end if;
    new.status := case when old.status in ('approved', 'paused') and (new.degree is distinct from old.degree or new.center is distinct from old.center) then 'pending'
                       when new.status = 'paused' and old.status = 'approved' then 'paused'
                       when new.status = 'approved' and old.status = 'paused' then 'approved'
                       else old.status end;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Cambio de nombre de un profe verificado: se quita el «verificado» y se guarda, solo para el equipo, el nombre que se comprobó
create table if not exists private.nombres_por_revisar (
  teacher uuid primary key references auth.users (id) on delete cascade, antes text not null, creado timestamptz not null default now()
);
alter table private.nombres_por_revisar enable row level security;
revoke all on private.nombres_por_revisar from public, anon, authenticated;
-- Mayúsculas, tildes y espacios de más no cuentan como cambio
create or replace function private.nombre_igual(a text, b text) returns boolean language sql immutable set search_path = '' as $$
  select translate(lower(regexp_replace(trim(a), '\s+', ' ', 'g')), 'áéíóúàèìòùü', 'aeiouaeiouu') = translate(lower(regexp_replace(trim(b), '\s+', ' ', 'g')), 'áéíóúàèìòùü', 'aeiouaeiouu');
$$;
create or replace function private.nombre_cambiado() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_antes text := trim(coalesce(old.first_name, '') || ' ' || coalesce(old.last_name, ''));
begin
  -- Solo cuando se lo cambia el propio profe (no cuando lo corrige el equipo desde Supabase)
  if auth.uid() is distinct from new.id or private.nombre_igual(v_antes, coalesce(new.first_name, '') || ' ' || coalesce(new.last_name, '')) then return new; end if;
  if not exists (select 1 from public.teacher_profiles where user_id = new.id and verified) then return new; end if;
  insert into private.nombres_por_revisar as n (teacher, antes) values (new.id, v_antes) on conflict (teacher) do update set antes = excluded.antes, creado = now();
  perform set_config('clasuno.nombre', '1', true);
  update public.teacher_profiles set verified = false where user_id = new.id;
  perform set_config('clasuno.nombre', '', true);
  return new;
end $$;
drop trigger if exists nombre_cambiado on public.profiles;
create trigger nombre_cambiado after update of first_name, last_name on public.profiles for each row execute function private.nombre_cambiado();
-- Al volver a verificarlo, el nombre de antes se borra
create or replace function private.nombre_revisado() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from private.nombres_por_revisar where teacher = new.user_id; return new; end $$;
drop trigger if exists nombre_revisado on public.teacher_profiles;
create trigger nombre_revisado after update on public.teacher_profiles for each row when (new.verified and not old.verified) execute function private.nombre_revisado();

-- La lista del equipo (la del SQL 9, con el nombre que se verificó)
create or replace function public.admin_profes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.es_admin() then raise exception 'Solo administradores'; end if;
  return coalesce((select jsonb_agg(x order by x->>'creado' desc) from (
    select jsonb_build_object(
      'id', t.user_id, 'nombre', p.first_name, 'apellidos', p.last_name, 'email', u.email, 'avatar', p.avatar_url,
      'estado', t.status, 'verificado', t.verified, 'certificado', t.certificado, 'nombre_antes', n.antes, 'nombre_cambiado', n.creado,
      'titulacion', t.degree, 'centro', t.center, 'zona', t.zone, 'modalidad', t.modality, 'precio', t.price_per_hour,
      'frase', t.headline, 'huecos', coalesce(array_length(t.availability, 1), 0),
      'asignaturas', (select coalesce(jsonb_agg(s.name), '[]') from public.teacher_subjects ts join public.subjects s on s.id = ts.subject_id where ts.teacher_id = t.user_id),
      'niveles', (select coalesce(jsonb_agg(l.name order by l.sort_order), '[]') from public.teacher_levels tl join public.levels l on l.id = tl.level_id where tl.teacher_id = t.user_id),
      'videollamada', u.raw_user_meta_data->>'videollamada', 'cert_como', u.raw_user_meta_data->>'certificado',
      'nacimiento', u.raw_user_meta_data->>'nacimiento', 'ref', u.raw_user_meta_data->>'ref',
      'confirmado', u.email_confirmed_at is not null, 'creado', t.created_at) as x
    from public.teacher_profiles t join public.profiles p on p.id = t.user_id join auth.users u on u.id = t.user_id
      left join private.nombres_por_revisar n on n.teacher = t.user_id
  ) q), '[]'::jsonb);
end $$;
revoke all on function public.admin_profes() from public, anon;
grant execute on function public.admin_profes() to authenticated;
-- «Verificar el nombre» (admin.html): devuelve el verificado sin tocar si la ficha está publicada o en pausa
create or replace function public.admin_nombre(teacher uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.es_admin() then raise exception 'Solo administradores'; end if;
  update public.teacher_profiles t set verified = true where t.user_id = admin_nombre.teacher and exists (select 1 from private.nombres_por_revisar n where n.teacher = t.user_id);
end $$;
revoke all on function public.admin_nombre(uuid) from public, anon;
grant execute on function public.admin_nombre(uuid) to authenticated;

-- Un profe rechazado no puede seguir escribiendo por los chats que tuviera (los de una cuenta normal no cambian)
drop policy if exists "msj_profe_rechazado" on public.messages;
create policy "msj_profe_rechazado" on public.messages as restrictive for insert to authenticated
  with check (not exists (select 1 from public.teacher_profiles t where t.user_id = (select auth.uid()) and t.status::text = 'rejected'));

-- ---------- 1 y 2. Cambios de estado de una clase (la función del SQL 26, con dos comprobaciones más) ----------
create or replace function private.clases_cambio_valido() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- El cierre automático, el equipo desde Supabase y las funciones de «Proponer otra hora» llevan sus propias comprobaciones
  if auth.uid() is null or coalesce(current_setting('clasuno.cierre', true) = '1', false) or coalesce(current_setting('clasuno.propuesta', true) = '1', false) then return new; end if;
  if new.estado is distinct from old.estado then
    if old.estado in ('cancelada', 'rechazada') then raise exception 'Esa clase ya no está pendiente'; end if;
    if new.estado in ('aceptada', 'rechazada') and old.estado <> 'pedida' then raise exception 'Esa solicitud ya está respondida'; end if;
    if new.estado = 'aceptada' and old.empieza < now() then raise exception 'Esa hora ya ha pasado: propón otra a la familia'; end if;
    if new.estado = 'aceptada' and exists (select 1 from public.teacher_profiles t where t.user_id = old.teacher_id and (t.pausa_equipo or t.status::text = 'rejected')) then
      raise exception 'Tu ficha está parada por el equipo de ClasUno: escríbenos a gestion@clasuno.com'; end if;
    if new.estado = 'cancelada' and old.estado = 'aceptada' and auth.uid() = old.familia_id and now() >= old.empieza then
      raise exception 'La clase ya ha empezado y no se puede cancelar. Si ha habido un problema, escríbenos a gestion@clasuno.com'; end if;
  end if;
  new.empieza := old.empieza; new.lugar := old.lugar; new.alumno := old.alumno; new.asignatura := old.asignatura;
  return new;
end $$;

-- ---------- 3. Grupos: se crean solo con crear_grupo() (la web ya lo hace así) y el correo a la zona va con freno ----------
drop policy if exists "grupos_familia_crear" on public.grupos;
-- Quita enlaces, direcciones y símbolos de un texto corto que va a acabar en un correo a otras personas
create or replace function private.sin_enlaces(t text, n int) returns text language sql immutable set search_path = '' as $$
  select nullif(trim(left(regexp_replace(coalesce(t, ''), '(https?:|www\.)\S*|\S+\.(com|es|net|org|io|app|info|xyz|me|link|site|shop|ru|cn)\M\S*|\S*@\S*|[<>/\\]', '', 'gi'), n)), '');
$$;
create or replace function private.correo_grupo_nuevo() returns trigger language plpgsql security definer set search_path = '' as $$
declare lote jsonb; quien uuid := coalesce(new.creado_por, new.teacher_id);
begin
  if new.privado or now() < (private.lanzamiento()->>'anticipado_ts')::timestamptz then return new; end if;
  if (select count(*) from public.correos_enviados where correo = 'grupo' and para = quien and creado > now() - interval '1 day') >= 2 then return new; end if;
  with zonas(id, nombre) as (values ('centro', 'Centro'), ('chamberi', 'Chamberí'), ('salamanca', 'Salamanca'), ('chamartin', 'Chamartín'), ('retiro', 'Retiro'),
      ('moncloa', 'Moncloa-Aravaca'), ('arganzuela', 'Arganzuela'), ('carabanchel', 'Carabanchel'), ('usera', 'Usera'), ('vallecas', 'Vallecas'), ('hortaleza', 'Hortaleza'),
      ('alcobendas', 'Alcobendas'), ('rozas', 'Las Rozas de Madrid'), ('pozuelo', 'Pozuelo de Alarcón'), ('majadahonda', 'Majadahonda'), ('boadilla', 'Boadilla del Monte'),
      ('alcorcon', 'Alcorcón'), ('leganes', 'Leganés'), ('getafe', 'Getafe'), ('alcala', 'Alcalá de Henares')),
    destinos as (
      select u.id from auth.users u left join zonas z on z.id = u.raw_user_meta_data->>'zona'
      where coalesce(u.raw_user_meta_data->>'zona_bd', z.nombre) = new.zona and coalesce(u.raw_user_meta_data->>'role', 'student') <> 'teacher' and u.id is distinct from new.creado_por
        and u.email_confirmed_at is not null and private.quiere(u.id, 'grupos') limit 300)
  select jsonb_agg(jsonb_build_object('correo', 'grupo', 'para', private.persona(d.id), 'datos',
      jsonb_build_object('id', new.id, 'asignatura', coalesce(private.sin_enlaces(new.asignatura, 40), 'estudio'), 'curso', coalesce(private.sin_enlaces(new.curso, 30), 'su curso'),
        'zona', new.zona, 'dia', private.sin_enlaces(new.dia, 20), 'hora', private.sin_enlaces(new.hora, 12), 'plazas', new.plazas)))
    into lote from destinos d;
  if lote is not null then perform private.llamar_correos(jsonb_build_object('correos', lote)); end if;
  insert into public.correos_enviados (clave, correo, para) values ('grupo:' || new.id, 'grupo', quien);
  return new;
exception when others then raise warning 'correos (grupo nuevo): %', sqlerrm; return new;
end $$;

-- ---------- 4. ¿Quiere este aviso? Lo que no sea «true» o «false» cuenta como no elegido (antes daba error y paraba el envío de todos) ----------
create or replace function private.quiere(uid uuid, aviso text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select case lower(u.raw_user_meta_data->'avisos'->>aviso) when 'true' then true when 'false' then false end from auth.users u where u.id = uid), aviso not in ('resumen', 'novedades'));
$$;

-- ---------- 5. Lista de espera ----------
create or replace function public.apuntarme_lista(p_email text, p_nombre text default null, p_tipo text default 'familia', p_zona text default null,
  p_curso text default null, p_asignaturas text[] default '{}', p_profe uuid default null, p_origen text default null, p_ref text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_email is null or char_length(p_email) > 200 or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Ese correo no es válido.'; end if;
  insert into public.lista_espera as l (email, nombre, tipo, zona, curso, asignaturas, profe_id, origen, ref)
  values (lower(trim(p_email)), private.sin_enlaces(p_nombre, 60), coalesce(nullif(p_tipo, ''), 'familia'), private.sin_enlaces(p_zona, 60), private.sin_enlaces(p_curso, 40),
          coalesce((select array_agg(left(a, 60)) from unnest((p_asignaturas)[1:20]) a), '{}'), p_profe, left(p_origen, 80), left(p_ref, 40))
  on conflict (lower(email)) do update set
    nombre = coalesce(excluded.nombre, l.nombre), tipo = excluded.tipo, zona = coalesce(excluded.zona, l.zona),
    curso = coalesce(excluded.curso, l.curso),
    asignaturas = (select array(select distinct unnest(l.asignaturas || excluded.asignaturas))),
    profe_id = coalesce(excluded.profe_id, l.profe_id), actualizado = now();
end $$;
create or replace function private.correo_lista_espera() returns trigger language plpgsql security definer set search_path = '' as $$
declare l jsonb := private.lanzamiento(); v_para jsonb := jsonb_build_object('email', new.email, 'nombre', coalesce(new.nombre, '')); 
begin
  -- Queda apuntado en la lista igualmente; solo se deja de mandar el correo si alguien está apuntando direcciones a montones
  if (select count(*) from public.correos_enviados where correo = 'lista' and creado > now() - interval '1 hour') >= 100 then return new; end if;
  perform private.llamar_correos(jsonb_build_object('correos', jsonb_build_array(
    jsonb_build_object('correo', 'contacto_lista', 'para', v_para, 'datos', jsonb_build_object('FIRSTNAME', coalesce(new.nombre, ''), 'TIPO', new.tipo, 'ZONA', coalesce(new.zona, ''),
      'CURSO', coalesce(new.curso, ''), 'ASIGNATURAS', array_to_string(new.asignaturas, ', '))))
    || case when new.tipo = 'profe' then '[]'::jsonb else jsonb_build_array(jsonb_build_object('correo', 'lista', 'para', v_para,
         'datos', jsonb_build_object('zona', new.zona, 'apertura', l->>'apertura', 'anticipado', l->>'anticipado'))) end));
  insert into public.correos_enviados (clave, correo) values ('lista:' || lower(new.email), 'lista');
  return new;
exception when others then raise warning 'correos (lista de espera): %', sqlerrm; return new;
end $$;

-- ---------- 6. Al borrarse una cuenta, fuera también su correo del registro de envíos ----------
create or replace function private.olvidar_correo() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.correos_enviados where para = old.id or clave = 'lista:' || lower(old.email);
  return old;
exception when others then raise warning 'olvidar correo: %', sqlerrm; return old;
end $$;
drop trigger if exists olvidar_correo on auth.users;
create trigger olvidar_correo before delete on auth.users for each row execute function private.olvidar_correo();

-- ---------- 7. Lo que se puede escribir en mensajes y reseñas (las fechas las pone la base de datos) ----------
revoke insert on public.messages from anon, authenticated;
grant insert (conversation_id, sender_id, body) on public.messages to authenticated;
-- Si el SQL 30 (fotos y documentos en el chat) ya está puesto, sus dos columnas siguen pudiéndose escribir
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'messages' and column_name = 'adjunto') then
    execute 'grant insert (clave, adjunto) on public.messages to authenticated';
  end if;
end $$;
revoke insert, update on public.resenas from anon, authenticated;
grant insert (teacher_id, familia_id, estrellas, texto), update (teacher_id, familia_id, estrellas, texto) on public.resenas to authenticated;

-- ---------- 8. Precio de grupo y notas ----------
create or replace function private.clase_grupo_valida() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.tipo = 'grupo' and not exists (select 1 from public.teacher_profiles t where t.user_id = new.teacher_id and t.acepta_grupos)
     and not exists (select 1 from public.grupos g where g.teacher_id = new.teacher_id) then raise exception 'Ese profe no da clases en grupo'; end if;
  return new;
end $$;
drop trigger if exists clases_b_grupo_valida on public.clases;
create trigger clases_b_grupo_valida before insert on public.clases for each row execute function private.clase_grupo_valida();

create or replace function public.notas_comprobar()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.teacher_id is not null and not exists (
    select 1 from public.clases c where c.teacher_id = new.teacher_id and c.familia_id = new.familia_id and c.estado in ('aceptada', 'hecha')
  ) then
    raise exception 'Solo puedes asociar la nota a un profe con el que tienes clases';
  end if;
  if new.fecha > current_date then raise exception 'La fecha de la nota no puede ser futura'; end if;
  return new;
end $$;

-- ---------- 9. Uso del corrector ----------
-- Quién: el id de la cuenta o, sin cuenta, una huella de la conexión que cambia cada día (nunca la IP). Se borra a los 2 días.
create table if not exists public.corrector_usos (
  quien text not null, modo text not null, hora timestamptz not null, n int not null default 1,
  primary key (quien, modo, hora)
);
alter table public.corrector_usos enable row level security; -- sin reglas: nadie la lee ni la escribe desde fuera
revoke all on public.corrector_usos from anon, authenticated;
-- true = puede; false = ha llegado al límite de la hora (el suyo) o del día (el de toda la web, sin contar las cuentas con sesión)
create or replace function public.corrector_usar(p_quien text, p_modo text, p_max int, p_anonimo boolean, p_max_dia int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v int; h timestamptz := date_trunc('hour', now());
begin
  delete from public.corrector_usos where hora < now() - interval '2 days';
  if p_anonimo and (select coalesce(sum(n), 0) from public.corrector_usos where quien like 'x:%' and hora > now() - interval '1 day') >= p_max_dia then return false; end if;
  insert into public.corrector_usos as u (quien, modo, hora) values (left(p_quien, 80), left(p_modo, 20), h)
    on conflict (quien, modo, hora) do update set n = u.n + 1 returning n into v;
  return v <= p_max;
end $$;
revoke all on function public.corrector_usar(text, text, int, boolean, int) from public, anon, authenticated;
grant execute on function public.corrector_usar(text, text, int, boolean, int) to service_role;

-- ---------- 10. Funciones internas ----------
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.es_admin() to authenticated;
grant execute on function private.es_profe(uuid) to authenticated;

-- Comprobar (opcional): tiene que salir una fila con todo «true»
-- select exists (select 1 from information_schema.columns where table_name = 'teacher_profiles' and column_name = 'pausa_equipo') as pausa,
--   has_column_privilege('authenticated', 'public.messages', 'body', 'insert') and not has_column_privilege('authenticated', 'public.messages', 'created_at', 'insert') as mensajes,
--   not has_function_privilege('authenticated', 'private.persona(uuid)', 'execute') as internas, not has_function_privilege('anon', 'public.corrector_usar(text,text,int,boolean,int)', 'execute') as corrector;
