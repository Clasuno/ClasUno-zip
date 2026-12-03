-- 14. Cada profe elige cómo es su primera clase con una familia nueva (3-dic-2026)
-- Pegar en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
--
--   prueba    → como hasta ahora: precio normal y, si no encaja y la familia avisa en 24 h, no la paga (ClasUno le paga al profe la mitad)
--   descuento → la primera clase sale un 10, 20, 25, 30 o 50 % más barata (lo pone el profe; se paga siempre)
--   gratis    → la primera clase no se cobra
--   normal    → sin clase de prueba: la primera clase es una clase suelta a su precio
--
-- La web ya manda y enseña esto; hasta que se ejecute este archivo, todos los profes siguen «a prueba».
-- La primera clase sigue siendo de 60 minutos (2-prueba-60-minutos.sql) y solo hay una por profe y familia.

-- ---------- 1. Lo que elige el profe ----------
alter table public.teacher_profiles add column if not exists primera_clase text not null default 'prueba';
alter table public.teacher_profiles add column if not exists primera_descuento smallint not null default 0;
alter table public.teacher_profiles drop constraint if exists primera_clase_valida;
alter table public.teacher_profiles add constraint primera_clase_valida check (
  primera_clase in ('prueba', 'descuento', 'gratis', 'normal')
  and (primera_clase <> 'descuento' or primera_descuento in (10, 20, 25, 30, 50)));

-- Cómo era la primera clase al pedirla (para saber luego si se puede devolver: solo las «prueba»)
alter table public.clases add column if not exists primera text check (primera in ('prueba', 'descuento', 'gratis'));

-- ---------- 2. Su perfil (lo de 5-mi-perfil-profe.sql y, además, la primera clase) ----------
create or replace function public.mi_perfil_profe()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', t.user_id, 'status', t.status,
    'nombre', trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')),
    'first_name', p.first_name, 'last_name', p.last_name, 'avatar', p.avatar_url,
    'degree', t.degree, 'center', t.center, 'headline', t.headline, 'description', t.description,
    'modality', t.modality, 'zone', t.zone, 'price', t.price_per_hour,
    'classes', t.classes_count, 'positive', t.positive_reviews, 'verified', t.verified,
    'certificado', t.certificado, 'grupos', t.acepta_grupos,
    'primera', t.primera_clase, 'primera_pct', t.primera_descuento,
    'languages', to_jsonb(t.languages), 'availability', to_jsonb(t.availability), 'experience', t.experience_years,
    'subjects', (select coalesce(jsonb_agg(s.name), '[]'::jsonb) from public.teacher_subjects ts join public.subjects s on s.id = ts.subject_id where ts.teacher_id = t.user_id),
    'levels',   (select coalesce(jsonb_agg(l.name), '[]'::jsonb) from public.teacher_levels tl join public.levels l on l.id = tl.level_id where tl.teacher_id = t.user_id)
  )
  from public.teacher_profiles t join public.profiles p on p.id = t.user_id
  where t.user_id = auth.uid()
$$;
revoke all on function public.mi_perfil_profe() from public, anon;
grant execute on function public.mi_perfil_profe() to authenticated;

create or replace function public.guardar_perfil_profe(datos jsonb, asignaturas text[], niveles text[])
returns void
language plpgsql security invoker set search_path = ''
as $$
declare r public.teacher_profiles;
begin
  if auth.uid() is null then raise exception 'Hace falta iniciar sesión'; end if;
  r := jsonb_populate_record(null::public.teacher_profiles, datos);
  -- Si no dice nada de la primera clase, se queda como estaba (o «a prueba» al crear el perfil)
  update public.teacher_profiles set
    degree = r.degree, center = r.center, headline = r.headline, description = r.description,
    modality = r.modality, zone = r.zone, price_per_hour = r.price_per_hour,
    availability = r.availability, languages = r.languages, acepta_grupos = coalesce(r.acepta_grupos, false),
    experience_years = coalesce(r.experience_years, experience_years),
    primera_clase = coalesce(r.primera_clase, primera_clase),
    primera_descuento = case when coalesce(r.primera_clase, primera_clase) = 'descuento' then coalesce(r.primera_descuento, primera_descuento) else 0 end
  where user_id = auth.uid();
  if not found then
    insert into public.teacher_profiles (user_id, degree, center, headline, description, modality, zone, price_per_hour, availability, languages, acepta_grupos, experience_years, primera_clase, primera_descuento)
    values (auth.uid(), r.degree, r.center, r.headline, r.description, r.modality, r.zone, r.price_per_hour, r.availability, r.languages, coalesce(r.acepta_grupos, false), r.experience_years,
      coalesce(r.primera_clase, 'prueba'), case when r.primera_clase = 'descuento' then coalesce(r.primera_descuento, 0) else 0 end);
  end if;
  delete from public.teacher_subjects where teacher_id = auth.uid();
  insert into public.teacher_subjects (teacher_id, subject_id) select auth.uid(), s.id from public.subjects s where s.name = any (asignaturas);
  delete from public.teacher_levels where teacher_id = auth.uid();
  insert into public.teacher_levels (teacher_id, level_id) select auth.uid(), l.id from public.levels l where l.name = any (niveles);
end $$;
revoke all on function public.guardar_perfil_profe(jsonb, text[], text[]) from public;
grant execute on function public.guardar_perfil_profe(jsonb, text[], text[]) to authenticated;

-- ---------- 3. El precio de la primera clase lo pone la base de datos ----------
-- Igual que en 8-clases-hechas-notas.sql y, además: la primera clase («prueba») sigue lo que ha elegido el profe
-- y solo hay una por profe y familia.
create or replace function public.clases_calcular()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare base numeric; hechas int; pc text; pd smallint; servidor boolean := auth.uid() is null or coalesce(current_setting('clasuno.cierre', true) = '1', false);
begin
  if tg_op = 'INSERT' then
    select price_per_hour, primera_clase, primera_descuento into base, pc, pd from public.teacher_profiles
      where user_id = new.teacher_id and lower(status::text) in ('approved', 'aprobado', 'publicado', 'active', 'activo');
    if base is null then raise exception 'Ese profe no está disponible'; end if;
    if new.teacher_id = new.familia_id then raise exception 'No puedes reservarte una clase a ti mismo'; end if;
    new.primera := null;
    if new.tipo = 'prueba' then
      if exists (select 1 from public.clases c where c.teacher_id = new.teacher_id and c.familia_id = new.familia_id and c.estado not in ('cancelada', 'rechazada')) then
        raise exception 'Ya tienes clases con este profe: la primera clase es solo para empezar. Pide una clase suelta.';
      end if;
      -- Sin clase de prueba: es una clase suelta normal
      if pc = 'normal' then new.tipo := 'suelta'; else new.primera := coalesce(pc, 'prueba'); new.minutos := 60; end if;
    end if;
    new.precio := round(base * new.minutos / 60.0 * case new.tipo when 'bono' then 9.5 when 'grupo' then 0.58 else 1 end
      * case new.primera when 'gratis' then 0 when 'descuento' then (100 - pd) / 100.0 else 1 end, 2);
    select count(*) into hechas from public.clases where teacher_id = new.teacher_id and familia_id = new.familia_id and estado = 'hecha';
    new.comision := case when hechas < 5 then 15 when hechas < 20 then 10 else 5 end;
    new.estado := 'pedida'; new.llegada := null; new.terminada := null; new.cerrada_sola := false;
    return new;
  end if;

  -- Al cambiar una clase solo se puede tocar el estado y la hora
  new.teacher_id := old.teacher_id; new.familia_id := old.familia_id; new.tipo := old.tipo; new.primera := old.primera;
  new.precio := old.precio; new.comision := old.comision; new.minutos := old.minutos; new.creada := old.creada;
  if auth.uid() = old.familia_id and new.estado not in (old.estado, 'cancelada') then raise exception 'La familia solo puede cancelar'; end if;

  -- Una clase hecha ya no cambia (es la que se cobra y la que baja la comisión)
  if old.estado = 'hecha' and new.estado <> 'hecha' and not servidor then raise exception 'Esa clase ya está hecha y no se puede cambiar'; end if;

  -- «He llegado»: solo el profe, con la clase aceptada y desde media hora antes. La hora la pone la base de datos.
  if new.llegada is not null and old.llegada is null then
    if not servidor and auth.uid() <> old.teacher_id then raise exception 'Solo el profe puede marcar que ha llegado'; end if;
    if old.estado <> 'aceptada' then raise exception 'Esa clase no está aceptada'; end if;
    if now() < old.empieza - interval '30 minutes' then raise exception 'Todavía es pronto: puedes marcarlo desde media hora antes'; end if;
    new.llegada := now();
  else
    new.llegada := old.llegada;
  end if;

  -- «Clase terminada»: solo el profe (o el cierre automático), con la clase aceptada y ya empezada
  if new.estado = 'hecha' and old.estado <> 'hecha' then
    if not servidor and auth.uid() <> old.teacher_id then raise exception 'Solo el profe puede marcar la clase como hecha'; end if;
    if old.estado <> 'aceptada' then raise exception 'Solo se puede dar por hecha una clase aceptada'; end if;
    if now() < old.empieza then raise exception 'La clase todavía no ha empezado'; end if;
    new.terminada := now();
    new.cerrada_sola := coalesce(current_setting('clasuno.cierre', true) = '1', false);
  else
    new.terminada := old.terminada; new.cerrada_sola := old.cerrada_sola;
  end if;
  return new;
end $$;
drop trigger if exists clases_calcular on public.clases;
create trigger clases_calcular before insert or update on public.clases for each row execute function public.clases_calcular();

-- ---------- 4. La lista pública de profes (la de 8-clases-hechas-notas.sql y, además, la primera clase) ----------
create or replace function public.profes_publicos()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', t.user_id,
    'nombre', trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')),
    'avatar', p.avatar_url,
    'degree', t.degree, 'center', t.center, 'headline', t.headline, 'description', t.description,
    'modality', t.modality, 'zone', t.zone, 'price', t.price_per_hour,
    'primera', t.primera_clase, 'primera_pct', t.primera_descuento,
    'classes', greatest(coalesce(t.classes_count, 0), (select count(*) from public.clases c where c.teacher_id = t.user_id and c.estado = 'hecha')),
    'positive', t.positive_reviews, 'verified', t.verified,
    'certificado', t.certificado, 'grupos', t.acepta_grupos, 'completo', t.completo,
    'languages', to_jsonb(t.languages), 'availability', to_jsonb(t.availability), 'experience', t.experience_years,
    'subjects', (select coalesce(jsonb_agg(s.name), '[]'::jsonb) from public.teacher_subjects ts join public.subjects s on s.id = ts.subject_id where ts.teacher_id = t.user_id),
    'levels',   (select coalesce(jsonb_agg(l.name), '[]'::jsonb) from public.teacher_levels tl join public.levels l on l.id = tl.level_id where tl.teacher_id = t.user_id),
    'nota',      (select round(avg(r.estrellas)::numeric, 1) from public.resenas r where r.teacher_id = t.user_id),
    'n_resenas', (select count(*) from public.resenas r where r.teacher_id = t.user_id),
    'reparto',   (select jsonb_build_array(
                    count(*) filter (where r.estrellas = 5), count(*) filter (where r.estrellas = 4), count(*) filter (where r.estrellas = 3),
                    count(*) filter (where r.estrellas = 2), count(*) filter (where r.estrellas = 1))
                  from public.resenas r where r.teacher_id = t.user_id),
    'resenas',   (select coalesce(jsonb_agg(jsonb_build_object('autor', x.autor, 'estrellas', x.estrellas, 'texto', x.texto, 'creada', x.creada) order by x.creada desc), '[]'::jsonb)
                  from (select r.autor, r.estrellas, r.texto, r.creada from public.resenas r where r.teacher_id = t.user_id order by r.creada desc limit 20) x),
    'responde_min', public.responde_minutos(t.user_id),
    'mejora', public.mejora_profe(t.user_id)
  )), '[]'::jsonb)
  from public.teacher_profiles t
  join public.profiles p on p.id = t.user_id
  where lower(t.status::text) in ('approved', 'aprobado', 'publicado', 'active', 'activo');
$$;
revoke all on function public.profes_publicos() from public;
grant execute on function public.profes_publicos() to anon, authenticated;
