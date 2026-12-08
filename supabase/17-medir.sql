-- ClasUno · 17 · Medición propia, sin cookies y sin datos personales
-- Lo ejecuta Bruno en Supabase → SQL Editor (una sola vez; se puede repetir sin romper nada).
--
-- Qué guarda: solo QUÉ pasó (un evento de una lista cerrada), EN QUÉ PÁGINA, un dato corto sin datos de personas
-- (por ejemplo «mat|chamberi|ESO» en una búsqueda, o de qué web llega la visita) y si fue desde la app.
-- No guarda quién: ni usuario, ni correo, ni IP, ni cookies, ni identificadores del navegador.
-- Por eso no hace falta pedir permiso de cookies (ver web/legal.html → Cookies).
-- La web (web/assets/supa.js → medir) no mide en localhost, al equipo (?probar=1 o cuenta @clasuno.com)
-- ni a quien tiene activado «No rastrear» (Global Privacy Control / Do Not Track).
-- Los eventos de más de 13 meses se borran solos.
--
-- Las cifras se ven en web/admin.html → pestaña «Medición» (solo is_admin).

create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  evento text not null,
  pagina text,
  dato text,
  app boolean not null default false
);
create index if not exists eventos_creado on public.eventos (creado desc);
create index if not exists eventos_evento_creado on public.eventos (evento, creado desc);

-- Nadie lee ni escribe la tabla directamente: solo con las dos funciones de abajo
alter table public.eventos enable row level security;
revoke all on public.eventos from anon, authenticated;

-- Apuntar un evento (lo puede llamar cualquiera, con o sin cuenta)
create or replace function public.medir(e text, p text default null, d text default null, a boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if e is null or not (e = any (array[
    'visita', 'clic_buscar', 'busqueda', 'sin_resultados', 'ver_perfil', 'pedir_clase', 'solicitud',
    'registro_inicio', 'registro_fin', 'alta_profe_inicio', 'alta_profe_fin', 'corrector', 'herramienta', 'invitar'
  ])) then return; end if;
  insert into public.eventos (evento, pagina, dato, app)
  values (e, left(nullif(p, ''), 60), left(nullif(d, ''), 80), coalesce(a, false));
  -- De vez en cuando, fuera lo de hace más de 13 meses
  if random() < 0.002 then delete from public.eventos where creado < now() - interval '13 months'; end if;
end $$;
revoke all on function public.medir(text, text, text, boolean) from public;
grant execute on function public.medir(text, text, text, boolean) to anon, authenticated;

-- Resumen para el equipo (admin.html): totales, por día, páginas más visitadas y los datos más repetidos de cada evento
create or replace function public.admin_medicion(dias int default 30)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare desde timestamptz := now() - make_interval(days => greatest(1, least(coalesce(dias, 30), 400)));
begin
  if not private.es_admin() then raise exception 'Solo administradores'; end if;
  return jsonb_build_object(
    'total', coalesce((select jsonb_object_agg(t.evento, t.n) from (
      select ev.evento, count(*) n from public.eventos ev where ev.creado >= desde group by ev.evento) t), '{}'::jsonb),
    'app', coalesce((select jsonb_object_agg(t.evento, t.n) from (
      select ev.evento, count(*) n from public.eventos ev where ev.creado >= desde and ev.app group by ev.evento) t), '{}'::jsonb),
    'paginas', coalesce((select jsonb_agg(jsonb_build_object('pagina', t.pagina, 'n', t.n) order by t.n desc) from (
      select ev.pagina, count(*) n from public.eventos ev where ev.creado >= desde and ev.evento = 'visita'
      group by ev.pagina order by n desc limit 20) t), '[]'::jsonb),
    'datos', coalesce((select jsonb_agg(jsonb_build_object('evento', t.evento, 'dato', t.dato, 'n', t.n) order by t.evento, t.n desc) from (
      select ev.evento, ev.dato, count(*) n, row_number() over (partition by ev.evento order by count(*) desc) r
      from public.eventos ev where ev.creado >= desde and coalesce(ev.dato, '') <> '' group by ev.evento, ev.dato) t where t.r <= 10), '[]'::jsonb),
    'dias', coalesce((select jsonb_agg(jsonb_build_object('dia', t.dia, 'evento', t.evento, 'n', t.n) order by t.dia) from (
      select (ev.creado at time zone 'Europe/Madrid')::date dia, ev.evento, count(*) n
      from public.eventos ev where ev.creado >= desde group by 1, 2) t), '[]'::jsonb)
  );
end $$;
revoke all on function public.admin_medicion(int) from public, anon;
grant execute on function public.admin_medicion(int) to authenticated;
