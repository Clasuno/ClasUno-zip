#!/usr/bin/env bash
# Junta los SQL 11 a 27 en supabase/todo-junto-11-a-27.sql. Si se cambia alguno de ellos, volver a ejecutar:  bash supabase/juntar.sh
cd "$(dirname "$0")" || exit 1
sal=todo-junto-11-a-27.sql
{
cat <<'SQL'
-- =====================================================================
--  ClasUno · Todo junto: los SQL 11 a 27 en un solo archivo
--  Supabase → SQL Editor → pegar ENTERO → Run. No borra ningún dato y se puede ejecutar más de una vez.
--  Al terminar sale una tabla con los 17 pasos: todos tienen que decir «Hecho».
--  Si sale un error, no se guarda nada a medias: se corrige y se vuelve a ejecutar entero.
--
--  Lo genera supabase/juntar.sh a partir de los archivos sueltos: los cambios se hacen en ellos, no aquí.
--  La clave de los correos (CORREOS_CLAVE) no se enseña al ejecutarlo; cómo sacarla: supabase/correos/LEEME.md, paso 4.
-- =====================================================================

-- Antes de nada: ¿están los SQL anteriores (hasta el 10)?
do $$ begin
  if to_regclass('public.clases') is null or to_regclass('public.grupo_sesiones') is null or to_regclass('public.resenas') is null
     or to_regclass('public.examenes') is null or to_regclass('public.lista_espera') is null
     or to_regprocedure('private.reservas_abiertas()') is null then
    raise exception 'Faltan los SQL anteriores (del 0 al 10): hay que ejecutarlos antes que este';
  end if;
  if to_regnamespace('cron') is null then
    raise exception 'Falta pg_cron: actívalo en Database → Extensions → pg_cron y vuelve a ejecutar este archivo';
  end if;
end $$;
SQL
for n in $(seq 11 27); do
  f=$(ls "$n"-*.sql) || exit 1
  printf '\n\n-- #####################################################################\n-- ##  %s\n-- #####################################################################\n' "$f"
  # El 11 enseña al final la clave de los correos: aquí se quita, para que no acabe en una captura
  tr -d '\r' < "$f" | sed '/^-- Copia esta clave en Supabase/d; /^select decrypted_secret as "CORREOS_CLAVE/d'
done
cat <<'SQL'


-- #####################################################################
-- ##  Comprobación: tienen que salir 17 filas y todas «Hecho»
-- #####################################################################
with col(t, c) as (select table_name::text, column_name::text from information_schema.columns where table_schema = 'public'),
     dis(t, n) as (select c.relname::text, g.tgname::text from pg_trigger g join pg_class c on c.oid = g.tgrelid where not g.tgisinternal)
select paso, que, case when bien then 'Hecho' else 'FALTA' end as estado
from (values
  (11, 'Avisos por correo', to_regclass('public.correos_enviados') is not null and exists (select 1 from dis where n = 'correo_bienvenida')),
  (12, 'Invitaciones y cupones', to_regclass('public.cupones') is not null and exists (select 1 from dis where n = 'registrar_invitacion')),
  (13, 'Ranking del barrio y pizarras', to_regclass('public.pizarras') is not null and to_regprocedure('public.ranking_barrios()') is not null),
  (14, 'Primera clase que elige el profe', exists (select 1 from col where t = 'teacher_profiles' and c = 'primera_clase')),
  (15, 'Zonas de toda España', (select count(*) from public.zones) > 400),
  (16, 'Grupos de una sola familia', exists (select 1 from dis where n = 'grupo_con_dos')),
  (17, 'Medición', to_regclass('public.eventos') is not null),
  (18, 'Los profes no se escriben', exists (select 1 from pg_policies where policyname = 'conv_abrir' and with_check like '%es_profe%')),
  (19, 'Los profes no se piden clases', exists (select 1 from pg_policies where policyname = 'clases_pedir' and with_check like '%es_profe%')),
  (20, 'Profes sin grupos de alumno', exists (select 1 from dis where n = 'grupo_sin_profes')),
  (21, 'Dónde es la clase', exists (select 1 from col where t = 'clases' and c = 'lugar')),
  (22, 'El profe propone otra hora', to_regprocedure('public.responder_propuesta_clase(uuid, boolean)') is not null),
  (23, 'Marcadores del calendario', to_regclass('public.marcadores') is not null),
  (24, 'Asignatura de cada clase', exists (select 1 from col where t = 'clases' and c = 'asignatura')),
  (25, 'Grupos: cuándo os viene bien', exists (select 1 from col where t = 'grupos' and c = 'cuando')),
  (26, 'Arreglos de seguridad', exists (select 1 from dis where n = 'clases_a_cambio_valido')),
  (27, 'Borrar mi cuenta', to_regprocedure('public.borrar_mi_cuenta(text)') is not null)
) as v(paso, que, bien) order by paso;
SQL
} > "$sal"
echo "$sal: $(wc -c < "$sal") bytes"
