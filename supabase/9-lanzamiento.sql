-- ClasUno · 9 · Lanzamiento: lista de espera, cifras públicas y herramientas del equipo (admin.html)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada.
-- Qué crea:
--   · lista_espera: familias, alumnos y profes que dejan su correo antes de abrir (no se lee desde la web; solo el equipo).
--   · apuntarme_lista(...): la web apunta a alguien sin poder leer la lista (anon y con sesión).
--   · cifras_lanzamiento(): números redondos para la web (profes apuntados, familias esperando).
--   · admin_profes(), admin_lista_espera(), admin_certificado(): para la página del equipo admin.html (solo is_admin).
-- Para hacerte admin (una vez, con tu cuenta ya creada):
--   update public.profiles set is_admin = true where id = (select id from auth.users where email = 'TU_CORREO');

-- ---------- Lista de espera ----------
create table if not exists public.lista_espera (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) between 5 and 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  nombre text check (char_length(nombre) <= 80),
  tipo text not null default 'familia' check (tipo in ('familia', 'alumno', 'kids', 'profe')),
  zona text check (char_length(zona) <= 80),
  curso text check (char_length(curso) <= 60),
  asignaturas text[] not null default '{}',
  profe_id uuid,                       -- si se apuntó desde la ficha de un profe
  origen text check (char_length(origen) <= 80),   -- página desde la que se apuntó
  ref text check (char_length(ref) <= 40),          -- código de quien le invitó (?ref=…)
  avisado timestamptz,                 -- cuándo se le mandó el aviso de apertura
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create unique index if not exists lista_espera_email on public.lista_espera (lower(email));
alter table public.lista_espera enable row level security;
-- Nadie lee ni escribe la tabla directamente desde la web: todo pasa por las funciones de abajo.
drop policy if exists "lista_admin" on public.lista_espera;
create policy "lista_admin" on public.lista_espera for select to authenticated using (private.es_admin());

create or replace function public.apuntarme_lista(p_email text, p_nombre text default null, p_tipo text default 'familia', p_zona text default null,
  p_curso text default null, p_asignaturas text[] default '{}', p_profe uuid default null, p_origen text default null, p_ref text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_email is null or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Ese correo no es válido.'; end if;
  insert into public.lista_espera as l (email, nombre, tipo, zona, curso, asignaturas, profe_id, origen, ref)
  values (lower(trim(p_email)), nullif(trim(p_nombre), ''), coalesce(nullif(p_tipo, ''), 'familia'), nullif(p_zona, ''), nullif(p_curso, ''),
          coalesce(p_asignaturas, '{}'), p_profe, left(p_origen, 80), left(p_ref, 40))
  on conflict (lower(email)) do update set
    nombre = coalesce(excluded.nombre, l.nombre), tipo = excluded.tipo, zona = coalesce(excluded.zona, l.zona),
    curso = coalesce(excluded.curso, l.curso),
    asignaturas = (select array(select distinct unnest(l.asignaturas || excluded.asignaturas))),
    profe_id = coalesce(excluded.profe_id, l.profe_id), actualizado = now();
end $$;
revoke all on function public.apuntarme_lista(text, text, text, text, text, text[], uuid, text, text) from public;
grant execute on function public.apuntarme_lista(text, text, text, text, text, text[], uuid, text, text) to anon, authenticated;

-- ---------- Cifras para la web (solo números, nada personal) ----------
create or replace function public.cifras_lanzamiento() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'profes', (select count(*) from public.teacher_profiles where status <> 'rejected'),
    'aprobados', (select count(*) from public.teacher_profiles where status = 'approved'),
    'familias', (select count(*) from public.lista_espera where tipo <> 'profe')
              + (select count(*) from public.profiles p where p.role = 'student'
                   and not exists (select 1 from auth.users u join public.lista_espera l on lower(l.email) = lower(u.email) where u.id = p.id)),
    'barrios', (select count(distinct zone) from public.teacher_profiles where status <> 'rejected' and zone is not null)
  );
$$;
revoke all on function public.cifras_lanzamiento() from public;
grant execute on function public.cifras_lanzamiento() to anon, authenticated;

-- ---------- Equipo (admin.html) ----------
-- Todos los profes con lo que hace falta para la videollamada y el certificado (el correo solo lo ve el equipo)
create or replace function public.admin_profes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.es_admin() then raise exception 'Solo administradores'; end if;
  return coalesce((select jsonb_agg(x order by x->>'creado' desc) from (
    select jsonb_build_object(
      'id', t.user_id, 'nombre', p.first_name, 'apellidos', p.last_name, 'email', u.email, 'avatar', p.avatar_url,
      'estado', t.status, 'verificado', t.verified, 'certificado', t.certificado,
      'titulacion', t.degree, 'centro', t.center, 'zona', t.zone, 'modalidad', t.modality, 'precio', t.price_per_hour,
      'frase', t.headline, 'huecos', coalesce(array_length(t.availability, 1), 0),
      'asignaturas', (select coalesce(jsonb_agg(s.name), '[]') from public.teacher_subjects ts join public.subjects s on s.id = ts.subject_id where ts.teacher_id = t.user_id),
      'niveles', (select coalesce(jsonb_agg(l.name order by l.sort_order), '[]') from public.teacher_levels tl join public.levels l on l.id = tl.level_id where tl.teacher_id = t.user_id),
      'videollamada', u.raw_user_meta_data->>'videollamada', 'cert_como', u.raw_user_meta_data->>'certificado',
      'nacimiento', u.raw_user_meta_data->>'nacimiento', 'ref', u.raw_user_meta_data->>'ref',
      'confirmado', u.email_confirmed_at is not null, 'creado', t.created_at) as x
    from public.teacher_profiles t join public.profiles p on p.id = t.user_id join auth.users u on u.id = t.user_id
  ) q), '[]'::jsonb);
end $$;
revoke all on function public.admin_profes() from public, anon;
grant execute on function public.admin_profes() to authenticated;

create or replace function public.admin_lista_espera() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.es_admin() then raise exception 'Solo administradores'; end if;
  return coalesce((select jsonb_agg(to_jsonb(l) order by l.creado desc) from public.lista_espera l), '[]'::jsonb);
end $$;
revoke all on function public.admin_lista_espera() from public, anon;
grant execute on function public.admin_lista_espera() to authenticated;

-- Marcar que se ha visto el certificado negativo de delitos sexuales (no se guarda el documento)
create or replace function public.admin_certificado(teacher uuid, visto boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.es_admin() then raise exception 'Solo administradores'; end if;
  update public.teacher_profiles set certificado = visto where user_id = teacher;
end $$;
revoke all on function public.admin_certificado(uuid, boolean) from public, anon;
grant execute on function public.admin_certificado(uuid, boolean) to authenticated;

-- Marcar en la lista de espera a quién ya se le ha mandado el aviso de apertura
create or replace function public.admin_avisados(ids uuid[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.es_admin() then raise exception 'Solo administradores'; end if;
  update public.lista_espera set avisado = now() where id = any(ids);
end $$;
revoke all on function public.admin_avisados(uuid[]) from public, anon;
grant execute on function public.admin_avisados(uuid[]) to authenticated;
