-- ClasUno · 20 · Un profe no puede apuntarse a un grupo de estudio como alumno (también en la base de datos)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada. No borra nada.
-- Va bien antes o después del 18 y del 19 (las tres crean la misma función private.es_profe).
--
-- Los grupos de estudio son para familias y alumnos: un profe da clase al grupo, pero no entra como alumno.
-- Hasta ahora una cuenta de profe podía unirse a un grupo (también con el enlace de invitación), crear uno como familia
-- o proponerlo, que en la práctica es pedir clases a otro profe. Con esto la base de datos no lo deja:
--   · ni entrar en un grupo (grupo_miembros), tampoco a través de unirse_con_codigo() o crear_grupo();
--   · ni crear un grupo «de familia» (grupos sin profe, creado_por = la cuenta);
--   · ni proponer un grupo (grupo_propuestas).
-- Se hace con triggers (y no solo con reglas RLS) para que valga también dentro de esas funciones.
-- Lo que ya exista se queda como está (no se borra a nadie de ningún grupo). Los grupos que un profe da (teacher_id) no cambian.

-- ¿Es una cuenta de profe? (por su perfil o porque tiene ficha de profe, aunque esté pendiente)
create or replace function private.es_profe(uid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = uid and role = 'teacher')
      or exists (select 1 from public.teacher_profiles where user_id = uid);
$$;
revoke all on function private.es_profe(uuid) from public, anon;
grant execute on function private.es_profe(uuid) to authenticated;

create or replace function private.grupo_sin_profes() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.role(), '') = 'service_role' or session_user = 'postgres' then return new; end if; -- el equipo desde Supabase, sí
  if (tg_table_name = 'grupos' and new.teacher_id is null and private.es_profe(new.creado_por))
     or (tg_table_name in ('grupo_miembros', 'grupo_propuestas') and private.es_profe(new.familia_id)) then
    raise exception 'Con cuenta de profe no puedes apuntarte ni crear grupos: son para familias y alumnos.' using errcode = 'P0001';
  end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['grupos', 'grupo_miembros', 'grupo_propuestas'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists grupo_sin_profes on public.%I', t);
      execute format('create trigger grupo_sin_profes before insert on public.%I for each row execute function private.grupo_sin_profes()', t);
    end if;
  end loop;
end $$;

-- Para comprobarlo: cuántas cuentas de profe están ahora dentro de algún grupo como alumno (se quedan como están)
-- select count(*) from public.grupo_miembros m where private.es_profe(m.familia_id);
