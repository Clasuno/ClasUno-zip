-- ClasUno · 23 · Marcadores propios en el calendario: un examen, la entrega de un trabajo, unos deberes…
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada. No borra nada.
--
-- Desde el calendario del panel (familias y profes) se pueden apuntar cosas propias en un día:
-- tipo (entrega, deberes, otro… y examen para los profes), qué es, la hora si se quiere, la asignatura y el alumno.
-- Los exámenes de las familias siguen yendo a public.examenes (8-clases-hechas-notas.sql), que es lo que usa el plan de estudio.
-- Cada uno solo ve, cambia y borra los suyos (RLS).
-- Mientras no se ejecute, al guardar con una cuenta real sale «Falta preparar la base de datos…» y no se guarda nada.

create table if not exists public.marcadores (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  tipo text not null check (tipo in ('examen', 'entrega', 'deberes', 'otro')),
  titulo text not null check (char_length(titulo) between 1 and 120),
  fecha date not null,
  hora text check (hora is null or hora ~ '^[0-2][0-9]:[0-5][0-9]$'),
  alumno text check (alumno is null or char_length(alumno) <= 80),
  asignatura text check (asignatura is null or char_length(asignatura) <= 40),
  hecho boolean not null default false,
  creado timestamptz not null default now()
);
create index if not exists marcadores_usuario_idx on public.marcadores (usuario_id, fecha);
alter table public.marcadores enable row level security;
drop policy if exists "marcadores_propios" on public.marcadores;
create policy "marcadores_propios" on public.marcadores for all to authenticated
  using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

-- Comprobar (opcional): debe salir la tabla con sus columnas
-- select column_name from information_schema.columns where table_schema = 'public' and table_name = 'marcadores';
