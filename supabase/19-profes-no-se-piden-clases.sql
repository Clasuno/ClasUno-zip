-- ClasUno · 19 · Un profe no puede pedir clases a otro profe (también en la base de datos)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada. No borra nada.
-- Va bien antes o después del 18 (las dos crean la misma función private.es_profe).
--
-- Las clases las piden las familias (o los alumnos) a un profe. Hasta ahora la regla solo comprobaba que quien pide
-- es quien pone como familia, así que una cuenta de profe también podía pedir clase a otro profe (y los profes no tienen
-- el cierre hasta la apertura del 6 de enero, ver 10-reservas-tras-apertura.sql). Con esto:
--   · Una cuenta de profe ya no puede pedir clase (ni a otro profe ni a sí misma).
--   · Las clases que ya existan se quedan como están (no se borra ni se cambia ninguna).
-- La web ya no enseña «Pedir clase» a las cuentas de profe (web/profe.html).

-- ¿Es una cuenta de profe? (por su perfil o porque tiene ficha de profe, aunque esté pendiente)
create or replace function private.es_profe(uid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = uid and role = 'teacher')
      or exists (select 1 from public.teacher_profiles where user_id = uid);
$$;
revoke all on function private.es_profe(uuid) from public, anon;
grant execute on function private.es_profe(uuid) to authenticated; -- la necesita la regla de abajo (como private.es_admin)

-- Pedir clase: quien pide es la familia de la clase y no es profe
drop policy if exists "clases_pedir" on public.clases;
create policy "clases_pedir" on public.clases for insert to authenticated with check (
  familia_id = (select auth.uid())
  and not private.es_profe((select auth.uid())));

-- Para comprobarlo: cuántas clases hay ahora pedidas por una cuenta de profe (se quedan como están)
-- select count(*) from public.clases c where private.es_profe(c.familia_id);
