-- ClasUno · 10 · Reservas, mensajes y grupos cerrados hasta la apertura (también en la base de datos)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada.
--
-- Hasta ahora el «abrimos el 6 de enero» lo controlaba solo la web (assets/supa.js, LANZA). Con esto, la base de datos
-- tampoco deja pedir clases, escribir a un profe ni entrar en grupos antes de tiempo, aunque alguien se salte la web.
--   · Desde el domingo 3-ene-2027 a las 9:00 (acceso anticipado) pueden las familias con cuenta; el miércoles 6 abrimos a todos,
--     y como para pedir clase hace falta cuenta, en la base de datos basta con la fecha del 3.
--   · Siempre pueden: los profes, los administradores, las cuentas del equipo (@clasuno.com) y el propio Supabase (service_role).
-- Si se cambia la fecha en la web (LANZA en web/assets/supa.js), hay que cambiarla también aquí y volver a ejecutarlo.

create or replace function private.reservas_abiertas() returns boolean language sql stable security definer set search_path = '' as $$
  select now() >= timestamptz '2027-01-03 09:00:00+01'
      or coalesce(auth.role(), '') = 'service_role'
      or session_user = 'postgres'
      or private.es_admin()
      or exists (select 1 from public.profiles where id = auth.uid() and role = 'teacher')
      or exists (select 1 from auth.users where id = auth.uid() and email ilike '%@clasuno.com');
$$;

create or replace function private.cerrado_hasta_apertura() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not private.reservas_abiertas() then
    raise exception 'Abrimos las reservas el miércoles 6 de enero (las familias con cuenta, el domingo 3). Apúntate y te avisamos antes que a nadie.' using errcode = 'P0001';
  end if;
  return new;
end $$;

-- Se pone en todo lo que crea una familia: pedir clase, empezar un chat con un profe, crear un grupo, entrar en uno o proponerlo.
-- Al ser un trigger, también vale cuando se hace a través de funciones (crear_grupo, unirse_con_codigo…).
do $$
declare t text;
begin
  foreach t in array array['clases', 'conversations', 'grupos', 'grupo_miembros', 'grupo_propuestas'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists cerrado_hasta_apertura on public.%I', t);
      execute format('create trigger cerrado_hasta_apertura before insert on public.%I for each row execute function private.cerrado_hasta_apertura()', t);
    end if;
  end loop;
end $$;

-- Para comprobarlo (debe salir false antes del 3 de enero si lo ejecutas sin ser admin; en el SQL Editor sale true porque eres postgres):
-- select private.reservas_abiertas();
