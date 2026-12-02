-- ClasUno · 13 · Ranking del barrio y pizarras guardadas (2-dic-2026)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada.
--
-- 1. Ranking del barrio: «mejor valorados de Chamberí este mes». Los 3 profes de cada barrio con mejor nota en las
--    reseñas de los últimos 30 días (al menos 3 reseñas en ese tiempo y nota media de 4 o más). Sale en el buscador
--    (al elegir barrio) y como sello en la ficha del profe. Lo puede leer cualquiera, como las notas de profes_publicos().
-- 2. Pizarras guardadas: la pizarra de cada clase online se guarda sola mientras se usa. El profe puede retomar la de la
--    clase anterior con ese alumno, y la familia la ve en su panel (Informes → «Lo trabajado en la pizarra»).
--    Solo la ven el profe y la familia de esa clase.

-- ---------- 1. Ranking del barrio ----------
create or replace function public.ranking_barrios()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with notas as (
    select t.user_id as id, t.zone as zona, avg(r.estrellas)::numeric as nota, count(*) as n
    from public.resenas r
    join public.teacher_profiles t on t.user_id = r.teacher_id
    where coalesce(r.cambiada, r.creada) >= now() - interval '30 days'
      and t.zone is not null
      and lower(t.status::text) in ('approved', 'aprobado', 'publicado', 'active', 'activo')
    group by t.user_id, t.zone
    having count(*) >= 3 and avg(r.estrellas) >= 4
  ), puestos as (
    select *, row_number() over (partition by zona order by nota desc, n desc, id) as puesto from notas
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'zona', zona, 'puesto', puesto, 'nota', round(nota, 1), 'n', n) order by zona, puesto), '[]'::jsonb)
  from puestos where puesto <= 3;
$$;
revoke all on function public.ranking_barrios() from public;
grant execute on function public.ranking_barrios() to anon, authenticated;

-- ---------- 2. Pizarras guardadas ----------
create table if not exists public.pizarras (
  clase_id uuid primary key references public.clases (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  familia_id uuid not null references public.profiles (id) on delete cascade,
  alumno text,
  contenido jsonb not null,                    -- lo que hay en la pizarra (fondo y páginas), para retomarla
  imagenes jsonb not null default '[]'::jsonb, -- una imagen JPEG por página, para verla en el panel
  miniatura text,                              -- la primera página en pequeño, para la lista
  n_paginas smallint not null default 1,
  actualizada timestamptz not null default now()
);
create index if not exists pizarras_pareja_idx on public.pizarras (teacher_id, familia_id, actualizada desc);
alter table public.pizarras enable row level security;
-- Solo la ven el profe y la familia de la clase. Nadie escribe directamente: se guarda con guardar_pizarra().
drop policy if exists "pizarras_ver" on public.pizarras;
create policy "pizarras_ver" on public.pizarras for select to authenticated using ((select auth.uid()) in (teacher_id, familia_id));
grant select on public.pizarras to authenticated;

create or replace function public.guardar_pizarra(p_clase uuid, p_contenido jsonb, p_imagenes jsonb, p_miniatura text)
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare c record; ahora timestamptz := now();
begin
  select id, teacher_id, familia_id, alumno, estado into c from public.clases where id = p_clase;
  if not found or (select auth.uid()) is null or (select auth.uid()) not in (c.teacher_id, c.familia_id) then
    raise exception 'No puedes guardar esta pizarra';
  end if;
  if c.estado in ('cancelada', 'rechazada') then raise exception 'Esta clase está cancelada'; end if;
  if jsonb_typeof(p_contenido -> 'paginas') is distinct from 'array' or jsonb_typeof(coalesce(p_imagenes, '[]'::jsonb)) <> 'array' then
    raise exception 'Pizarra no válida';
  end if;
  if octet_length(p_contenido::text) + octet_length(coalesce(p_imagenes, '[]'::jsonb)::text) + octet_length(coalesce(p_miniatura, '')) > 9000000 then
    raise exception 'La pizarra es demasiado grande para guardarla';
  end if;
  insert into public.pizarras (clase_id, teacher_id, familia_id, alumno, contenido, imagenes, miniatura, n_paginas, actualizada)
  values (c.id, c.teacher_id, c.familia_id, c.alumno, p_contenido, coalesce(p_imagenes, '[]'::jsonb), left(p_miniatura, 200000),
          greatest(1, jsonb_array_length(p_contenido -> 'paginas')), ahora)
  on conflict (clase_id) do update set contenido = excluded.contenido, imagenes = excluded.imagenes, miniatura = excluded.miniatura,
    n_paginas = excluded.n_paginas, actualizada = ahora;
  return ahora;
end $$;
revoke all on function public.guardar_pizarra(uuid, jsonb, jsonb, text) from public, anon;
grant execute on function public.guardar_pizarra(uuid, jsonb, jsonb, text) to authenticated;
