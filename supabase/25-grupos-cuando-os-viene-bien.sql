-- ClasUno · 25 · Grupos de estudio: cuándo os viene bien (varios días y franjas), sin fijar día ni hora al crearlo
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada. No borra nada.
--
-- Al crear un grupo ya no se elige un día y una hora fijos (no tiene sentido sin profe: cada profe tiene sus huecos).
-- La familia marca, si quiere, los días y las franjas que le vienen bien (por ejemplo «lunes, miércoles · tarde»)
-- y el día fijo se pone después en Ajustes, cuando el grupo tenga profe.
-- Se guarda en la columna nueva public.grupos.cuando, con un formato corto que entiende la web: «LXJ|tn»
-- (días L M X J V S D, una barra y franjas m = mañana, t = tarde, n = última hora). Vacío = lo decidís con el profe.
-- Mientras no se ejecute, el grupo se crea igual con día y hora «Por decidir» y lo que marcó va como primer mensaje del chat del grupo.

alter table public.grupos add column if not exists cuando text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'grupos_cuando_largo') then
    alter table public.grupos add constraint grupos_cuando_largo check (cuando is null or char_length(cuando) <= 20);
  end if;
end $$;

-- La fila de un grupo tal como la ve la web (la misma de supabase/3-crear-grupos.sql, con «cuando»)
create or replace function public.grupo_json(g public.grupos)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', g.id, 'profe', g.teacher_id, 'asignatura', g.asignatura, 'curso', g.curso, 'zona', g.zona, 'dia', g.dia, 'hora', g.hora,
    'cuando', g.cuando,
    'plazas', g.plazas, 'ocupadas', (select count(*) from public.grupo_miembros m where m.grupo_id = g.id),
    'privado', g.privado,
    'mio', g.creado_por is not null and g.creado_por = auth.uid(),
    'dentro', exists (select 1 from public.grupo_miembros m where m.grupo_id = g.id and m.familia_id = auth.uid()),
    'codigo', case when g.creado_por = auth.uid() or g.teacher_id = auth.uid()
                     or exists (select 1 from public.grupo_miembros m where m.grupo_id = g.id and m.familia_id = auth.uid())
                   then g.codigo end
  )
$$;
revoke all on function public.grupo_json(public.grupos) from public, anon, authenticated; -- solo la usan las otras funciones

-- Cambiar cuándo os viene bien: solo quien gestiona el grupo (quien lo creó o su profe)
create or replace function public.poner_cuando_grupo(gid uuid, p_cuando text)
returns void language plpgsql security definer set search_path = ''
as $$
declare c text := nullif(left(regexp_replace(coalesce(p_cuando, ''), '[^LMXJVSDmtn|]', '', 'g'), 20), '');
begin
  if not public.gestiona_grupo(gid) then raise exception 'Solo quien ha creado el grupo puede cambiar cuándo os viene bien'; end if;
  update public.grupos set cuando = c where id = gid;
end $$;
revoke all on function public.poner_cuando_grupo(uuid, text) from public;
grant execute on function public.poner_cuando_grupo(uuid, text) to authenticated;

-- Para comprobarlo: los últimos grupos con lo que les viene bien
-- select asignatura, curso, dia, hora, cuando from public.grupos order by creado desc limit 10;
