-- ClasUno · Borrar la cuenta desde Ajustes (lo exigen Apple y Google para publicar la app)
-- Pegar en Supabase → SQL Editor → Run, después del 26. Se puede ejecutar más de una vez.
-- Al ejecutarlo NO se borra nada: solo crea la función que usa el botón «Borrar mi cuenta» de Ajustes.
-- Sin este SQL, el botón sigue como hasta ahora: manda la petición al equipo y se borra a mano.
--
-- · Cada persona solo puede borrar SU cuenta (auth.uid()), y tiene que escribir BORRAR.
-- · Con clases aceptadas por delante no deja: antes hay que cancelarlas, para que la otra persona se entere.
-- · Sus grupos de estudio no desaparecen si hay más familias: pasan a la que lleva más tiempo.
-- · Con la cuenta se va lo que cuelga de ella (clases, chats, informes, exámenes, notas…). Cuando se activen los pagos,
--   guardar antes las facturas en una tabla aparte: hoy no hay ninguna.

create or replace function public.borrar_mi_cuenta(confirmar text)
returns void language plpgsql security definer set search_path = ''
as $$
declare yo uuid := auth.uid(); mi_correo text;
begin
  if yo is null then raise exception 'Entra en tu cuenta para poder borrarla'; end if;
  if private.es_admin() then raise exception 'Esta cuenta es del equipo: se borra desde Supabase'; end if;
  if exists (select 1 from public.clases c where (c.teacher_id = yo or c.familia_id = yo) and c.estado::text = 'aceptada' and c.empieza > now()) then
    raise exception 'Tienes clases por delante. Cancélalas antes en tu calendario, para que la otra persona se entere.';
  end if;

  -- Al final de las comprobaciones: la web llama primero sin confirmar para saber si se puede
  if confirmar is distinct from 'BORRAR' then raise exception 'Escribe BORRAR para confirmarlo'; end if;

  -- Los grupos que ha creado, o los que publicó como profe y no tienen dueño, pasan a la familia que lleva más tiempo
  update public.grupos g set creado_por = m.familia_id
  from (select distinct on (grupo_id) grupo_id, familia_id from public.grupo_miembros where familia_id <> yo order by grupo_id, unido) m
  where m.grupo_id = g.id and (g.creado_por = yo or (g.teacher_id = yo and g.creado_por is null));
  -- Si no hay más familias pero sí otro profe, el grupo se queda con el profe
  update public.grupos set creado_por = null where creado_por = yo and teacher_id is not null and teacher_id <> yo;
  -- Si se va el profe, el grupo se queda sin profe (y sigue)
  update public.grupos set teacher_id = null where teacher_id = yo and creado_por is not null and creado_por <> yo;
  -- Las clases del grupo que apuntó siguen en el calendario de los demás
  update public.grupo_sesiones s set creado_por = coalesce(g.creado_por, g.teacher_id)
  from public.grupos g
  where g.id = s.grupo_id and s.creado_por = yo and coalesce(g.creado_por, g.teacher_id) is distinct from yo
    and (s.estado <> 'extra' or (select count(*) from public.grupo_miembros m where m.grupo_id = g.id) >= 2);

  select email into mi_correo from auth.users where id = yo;
  if to_regclass('public.lista_espera') is not null then execute 'delete from public.lista_espera where lower(email) = lower($1)' using mi_correo; end if;
  if to_regclass('public.correos_enviados') is not null then execute 'delete from public.correos_enviados where para = $1 or lower(correo) = lower($2)' using yo, mi_correo; end if;

  delete from auth.users where id = yo; -- lo demás cuelga de aquí (on delete cascade)
end $$;
revoke all on function public.borrar_mi_cuenta(text) from public, anon;
grant execute on function public.borrar_mi_cuenta(text) to authenticated;

-- Comprobar (opcional): desde el editor debe dar «Entra en tu cuenta para poder borrarla»
-- select public.borrar_mi_cuenta('BORRAR');
