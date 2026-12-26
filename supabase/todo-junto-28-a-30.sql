-- =====================================================================
--  ClasUno · Todo junto: los SQL 28 (seguridad), 29 (avisos en el móvil) y 30 (mensajes)
--  Supabase → SQL Editor → pegar ENTERO → Run. No borra ningún dato y se puede ejecutar más de una vez.
--  Al terminar sale una tabla con 14 filas: todas tienen que decir «Hecho».
--  Si sale un error, no se guarda nada a medias: se corrige y se vuelve a ejecutar entero.
--
--  Lo genera supabase/juntar.sh a partir de los archivos sueltos: los cambios se hacen en ellos, no aquí.
--  Los avisos no se mandan hasta desplegar la función «push» con sus claves: supabase/functions/push/LEEME.md
-- =====================================================================
do $$ begin
  if to_regprocedure('public.borrar_mi_cuenta(text)') is null or to_regclass('public.correos_enviados') is null then
    raise exception 'Faltan los SQL anteriores: ejecuta antes supabase/todo-junto-11-a-27.sql';
  end if;
end $$;


-- #####################################################################
-- ##  28-seguridad.sql
-- #####################################################################
-- ClasUno · 28 · Seguridad (revisión del 26-dic-2026)
-- Se pega entero en Supabase → SQL Editor → Run, DESPUÉS de los SQL 11 a 27. Se puede volver a ejecutar. No borra ningún dato.
-- (Más cómodo: supabase/todo-junto-28-a-30.sql lleva este, el de los avisos en el móvil y el de los mensajes.)
--
-- Todo lo de aquí CIERRA cosas que se podían hacer llamando a la base de datos por fuera de la web; ninguna regla de antes se abre.
--   1. Un profe que el equipo ha puesto en pausa no se puede volver a publicar él solo, ni aceptar clases nuevas.
--      Y si un profe verificado se cambia el nombre, pierde el «verificado» hasta que el equipo lo revise (admin.html). Su ficha sigue publicada.
--   2. La familia no puede cancelar una clase aceptada que ya ha empezado (antes, por fuera de la web, se quedaba sin pagar).
--   3. Los correos de «grupo nuevo en tu zona»: sin enlaces en el nombre y como mucho 2 al día por persona que crea grupos.
--   4. Un ajuste de avisos raro en una cuenta ya no deja sin recordatorios a todas las demás.
--   5. Lista de espera: sin enlaces en el nombre ni en la zona y como mucho 100 correos a la hora.
--   6. Al borrar una cuenta se borra también el rastro de su correo en «correos_enviados».
--   7. La fecha de los mensajes y de las reseñas la pone la base de datos, no quien escribe («Responde en…» y el ranking no se falsean).
--   8. El precio de grupo, solo con profes que dan grupos. Una nota solo se asocia a un profe con el que ya hay clase aceptada o hecha.
--   9. Contador de uso del corrector de deberes (lo usa la función corregir-deberes) para que nadie gaste la cuenta de Claude.
--  10. Las funciones internas (esquema private) no las puede ejecutar nadie desde fuera, salvo las dos que necesitan las reglas.

do $$ begin
  if to_regprocedure('public.borrar_mi_cuenta(text)') is null or to_regclass('public.correos_enviados') is null then
    raise exception 'Antes hay que ejecutar los SQL 11 a 27';
  end if;
end $$;

-- ---------- 1. Pausa del equipo ----------
alter table public.teacher_profiles add column if not exists pausa_equipo boolean not null default false;
create or replace function private.proteger_profe() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if private.es_admin() or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' or session_user = 'postgres' then
    -- Quien pausa es el equipo: solo el equipo la vuelve a publicar
    if tg_op = 'UPDATE' and new.status is distinct from old.status then new.pausa_equipo := (new.status::text = 'paused' and new.user_id is distinct from auth.uid()); end if;
    new.updated_at := now(); return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.verified := false; new.certificado := false; new.classes_count := 0; new.positive_reviews := 0; new.pausa_equipo := false;
  else
    -- «clasuno.nombre» lo pone private.nombre_cambiado() y solo sirve para quitar el verificado, nunca para ponerlo
    new.verified := old.verified and coalesce(current_setting('clasuno.nombre', true), '') <> '1';
    new.certificado := old.certificado; new.classes_count := old.classes_count; new.positive_reviews := old.positive_reviews;
    new.pausa_equipo := old.pausa_equipo;
    if old.pausa_equipo and old.status = 'paused' and new.status = 'approved' then
      raise exception 'El equipo de ClasUno ha pausado tu ficha. Escríbenos a gestion@clasuno.com para volver a publicarla.';
    end if;
    new.status := case when old.status in ('approved', 'paused') and (new.degree is distinct from old.degree or new.center is distinct from old.center) then 'pending'
                       when new.status = 'paused' and old.status = 'approved' then 'paused'
                       when new.status = 'approved' and old.status = 'paused' then 'approved'
                       else old.status end;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Cambio de nombre de un profe verificado: se quita el «verificado» y se guarda, solo para el equipo, el nombre que se comprobó
create table if not exists private.nombres_por_revisar (
  teacher uuid primary key references auth.users (id) on delete cascade, antes text not null, creado timestamptz not null default now()
);
alter table private.nombres_por_revisar enable row level security;
revoke all on private.nombres_por_revisar from public, anon, authenticated;
-- Mayúsculas, tildes y espacios de más no cuentan como cambio
create or replace function private.nombre_igual(a text, b text) returns boolean language sql immutable set search_path = '' as $$
  select translate(lower(regexp_replace(trim(a), '\s+', ' ', 'g')), 'áéíóúàèìòùü', 'aeiouaeiouu') = translate(lower(regexp_replace(trim(b), '\s+', ' ', 'g')), 'áéíóúàèìòùü', 'aeiouaeiouu');
$$;
create or replace function private.nombre_cambiado() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_antes text := trim(coalesce(old.first_name, '') || ' ' || coalesce(old.last_name, ''));
begin
  -- Solo cuando se lo cambia el propio profe (no cuando lo corrige el equipo desde Supabase)
  if auth.uid() is distinct from new.id or private.nombre_igual(v_antes, coalesce(new.first_name, '') || ' ' || coalesce(new.last_name, '')) then return new; end if;
  if not exists (select 1 from public.teacher_profiles where user_id = new.id and verified) then return new; end if;
  insert into private.nombres_por_revisar as n (teacher, antes) values (new.id, v_antes) on conflict (teacher) do update set antes = excluded.antes, creado = now();
  perform set_config('clasuno.nombre', '1', true);
  update public.teacher_profiles set verified = false where user_id = new.id;
  perform set_config('clasuno.nombre', '', true);
  return new;
end $$;
drop trigger if exists nombre_cambiado on public.profiles;
create trigger nombre_cambiado after update of first_name, last_name on public.profiles for each row execute function private.nombre_cambiado();
-- Al volver a verificarlo, el nombre de antes se borra
create or replace function private.nombre_revisado() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from private.nombres_por_revisar where teacher = new.user_id; return new; end $$;
drop trigger if exists nombre_revisado on public.teacher_profiles;
create trigger nombre_revisado after update on public.teacher_profiles for each row when (new.verified and not old.verified) execute function private.nombre_revisado();

-- La lista del equipo (la del SQL 9, con el nombre que se verificó)
create or replace function public.admin_profes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.es_admin() then raise exception 'Solo administradores'; end if;
  return coalesce((select jsonb_agg(x order by x->>'creado' desc) from (
    select jsonb_build_object(
      'id', t.user_id, 'nombre', p.first_name, 'apellidos', p.last_name, 'email', u.email, 'avatar', p.avatar_url,
      'estado', t.status, 'verificado', t.verified, 'certificado', t.certificado, 'nombre_antes', n.antes, 'nombre_cambiado', n.creado,
      'titulacion', t.degree, 'centro', t.center, 'zona', t.zone, 'modalidad', t.modality, 'precio', t.price_per_hour,
      'frase', t.headline, 'huecos', coalesce(array_length(t.availability, 1), 0),
      'asignaturas', (select coalesce(jsonb_agg(s.name), '[]') from public.teacher_subjects ts join public.subjects s on s.id = ts.subject_id where ts.teacher_id = t.user_id),
      'niveles', (select coalesce(jsonb_agg(l.name order by l.sort_order), '[]') from public.teacher_levels tl join public.levels l on l.id = tl.level_id where tl.teacher_id = t.user_id),
      'videollamada', u.raw_user_meta_data->>'videollamada', 'cert_como', u.raw_user_meta_data->>'certificado',
      'nacimiento', u.raw_user_meta_data->>'nacimiento', 'ref', u.raw_user_meta_data->>'ref',
      'confirmado', u.email_confirmed_at is not null, 'creado', t.created_at) as x
    from public.teacher_profiles t join public.profiles p on p.id = t.user_id join auth.users u on u.id = t.user_id
      left join private.nombres_por_revisar n on n.teacher = t.user_id
  ) q), '[]'::jsonb);
end $$;
revoke all on function public.admin_profes() from public, anon;
grant execute on function public.admin_profes() to authenticated;
-- «Verificar el nombre» (admin.html): devuelve el verificado sin tocar si la ficha está publicada o en pausa
create or replace function public.admin_nombre(teacher uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.es_admin() then raise exception 'Solo administradores'; end if;
  update public.teacher_profiles t set verified = true where t.user_id = admin_nombre.teacher and exists (select 1 from private.nombres_por_revisar n where n.teacher = t.user_id);
end $$;
revoke all on function public.admin_nombre(uuid) from public, anon;
grant execute on function public.admin_nombre(uuid) to authenticated;

-- Un profe rechazado no puede seguir escribiendo por los chats que tuviera (los de una cuenta normal no cambian)
drop policy if exists "msj_profe_rechazado" on public.messages;
create policy "msj_profe_rechazado" on public.messages as restrictive for insert to authenticated
  with check (not exists (select 1 from public.teacher_profiles t where t.user_id = (select auth.uid()) and t.status::text = 'rejected'));

-- ---------- 1 y 2. Cambios de estado de una clase (la función del SQL 26, con dos comprobaciones más) ----------
create or replace function private.clases_cambio_valido() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- El cierre automático, el equipo desde Supabase y las funciones de «Proponer otra hora» llevan sus propias comprobaciones
  if auth.uid() is null or coalesce(current_setting('clasuno.cierre', true) = '1', false) or coalesce(current_setting('clasuno.propuesta', true) = '1', false) then return new; end if;
  if new.estado is distinct from old.estado then
    if old.estado in ('cancelada', 'rechazada') then raise exception 'Esa clase ya no está pendiente'; end if;
    if new.estado in ('aceptada', 'rechazada') and old.estado <> 'pedida' then raise exception 'Esa solicitud ya está respondida'; end if;
    if new.estado = 'aceptada' and old.empieza < now() then raise exception 'Esa hora ya ha pasado: propón otra a la familia'; end if;
    if new.estado = 'aceptada' and exists (select 1 from public.teacher_profiles t where t.user_id = old.teacher_id and (t.pausa_equipo or t.status::text = 'rejected')) then
      raise exception 'Tu ficha está parada por el equipo de ClasUno: escríbenos a gestion@clasuno.com'; end if;
    if new.estado = 'cancelada' and old.estado = 'aceptada' and auth.uid() = old.familia_id and now() >= old.empieza then
      raise exception 'La clase ya ha empezado y no se puede cancelar. Si ha habido un problema, escríbenos a gestion@clasuno.com'; end if;
  end if;
  new.empieza := old.empieza; new.lugar := old.lugar; new.alumno := old.alumno; new.asignatura := old.asignatura;
  return new;
end $$;

-- ---------- 3. Grupos: se crean solo con crear_grupo() (la web ya lo hace así) y el correo a la zona va con freno ----------
drop policy if exists "grupos_familia_crear" on public.grupos;
-- Quita enlaces, direcciones y símbolos de un texto corto que va a acabar en un correo a otras personas
create or replace function private.sin_enlaces(t text, n int) returns text language sql immutable set search_path = '' as $$
  select nullif(trim(left(regexp_replace(coalesce(t, ''), '(https?:|www\.)\S*|\S+\.(com|es|net|org|io|app|info|xyz|me|link|site|shop|ru|cn)\M\S*|\S*@\S*|[<>/\\]', '', 'gi'), n)), '');
$$;
create or replace function private.correo_grupo_nuevo() returns trigger language plpgsql security definer set search_path = '' as $$
declare lote jsonb; quien uuid := coalesce(new.creado_por, new.teacher_id);
begin
  if new.privado or now() < (private.lanzamiento()->>'anticipado_ts')::timestamptz then return new; end if;
  if (select count(*) from public.correos_enviados where correo = 'grupo' and para = quien and creado > now() - interval '1 day') >= 2 then return new; end if;
  with zonas(id, nombre) as (values ('centro', 'Centro'), ('chamberi', 'Chamberí'), ('salamanca', 'Salamanca'), ('chamartin', 'Chamartín'), ('retiro', 'Retiro'),
      ('moncloa', 'Moncloa-Aravaca'), ('arganzuela', 'Arganzuela'), ('carabanchel', 'Carabanchel'), ('usera', 'Usera'), ('vallecas', 'Vallecas'), ('hortaleza', 'Hortaleza'),
      ('alcobendas', 'Alcobendas'), ('rozas', 'Las Rozas de Madrid'), ('pozuelo', 'Pozuelo de Alarcón'), ('majadahonda', 'Majadahonda'), ('boadilla', 'Boadilla del Monte'),
      ('alcorcon', 'Alcorcón'), ('leganes', 'Leganés'), ('getafe', 'Getafe'), ('alcala', 'Alcalá de Henares')),
    destinos as (
      select u.id from auth.users u left join zonas z on z.id = u.raw_user_meta_data->>'zona'
      where coalesce(u.raw_user_meta_data->>'zona_bd', z.nombre) = new.zona and coalesce(u.raw_user_meta_data->>'role', 'student') <> 'teacher' and u.id is distinct from new.creado_por
        and u.email_confirmed_at is not null and private.quiere(u.id, 'grupos') limit 300)
  select jsonb_agg(jsonb_build_object('correo', 'grupo', 'para', private.persona(d.id), 'datos',
      jsonb_build_object('id', new.id, 'asignatura', coalesce(private.sin_enlaces(new.asignatura, 40), 'estudio'), 'curso', coalesce(private.sin_enlaces(new.curso, 30), 'su curso'),
        'zona', new.zona, 'dia', private.sin_enlaces(new.dia, 20), 'hora', private.sin_enlaces(new.hora, 12), 'plazas', new.plazas)))
    into lote from destinos d;
  if lote is not null then perform private.llamar_correos(jsonb_build_object('correos', lote)); end if;
  insert into public.correos_enviados (clave, correo, para) values ('grupo:' || new.id, 'grupo', quien);
  return new;
exception when others then raise warning 'correos (grupo nuevo): %', sqlerrm; return new;
end $$;

-- ---------- 4. ¿Quiere este aviso? Lo que no sea «true» o «false» cuenta como no elegido (antes daba error y paraba el envío de todos) ----------
create or replace function private.quiere(uid uuid, aviso text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select case lower(u.raw_user_meta_data->'avisos'->>aviso) when 'true' then true when 'false' then false end from auth.users u where u.id = uid), aviso not in ('resumen', 'novedades'));
$$;

-- ---------- 5. Lista de espera ----------
create or replace function public.apuntarme_lista(p_email text, p_nombre text default null, p_tipo text default 'familia', p_zona text default null,
  p_curso text default null, p_asignaturas text[] default '{}', p_profe uuid default null, p_origen text default null, p_ref text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_email is null or char_length(p_email) > 200 or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Ese correo no es válido.'; end if;
  insert into public.lista_espera as l (email, nombre, tipo, zona, curso, asignaturas, profe_id, origen, ref)
  values (lower(trim(p_email)), private.sin_enlaces(p_nombre, 60), coalesce(nullif(p_tipo, ''), 'familia'), private.sin_enlaces(p_zona, 60), private.sin_enlaces(p_curso, 40),
          coalesce((select array_agg(left(a, 60)) from unnest((p_asignaturas)[1:20]) a), '{}'), p_profe, left(p_origen, 80), left(p_ref, 40))
  on conflict (lower(email)) do update set
    nombre = coalesce(excluded.nombre, l.nombre), tipo = excluded.tipo, zona = coalesce(excluded.zona, l.zona),
    curso = coalesce(excluded.curso, l.curso),
    asignaturas = (select array(select distinct unnest(l.asignaturas || excluded.asignaturas))),
    profe_id = coalesce(excluded.profe_id, l.profe_id), actualizado = now();
end $$;
create or replace function private.correo_lista_espera() returns trigger language plpgsql security definer set search_path = '' as $$
declare l jsonb := private.lanzamiento(); v_para jsonb := jsonb_build_object('email', new.email, 'nombre', coalesce(new.nombre, '')); 
begin
  -- Queda apuntado en la lista igualmente; solo se deja de mandar el correo si alguien está apuntando direcciones a montones
  if (select count(*) from public.correos_enviados where correo = 'lista' and creado > now() - interval '1 hour') >= 100 then return new; end if;
  perform private.llamar_correos(jsonb_build_object('correos', jsonb_build_array(
    jsonb_build_object('correo', 'contacto_lista', 'para', v_para, 'datos', jsonb_build_object('FIRSTNAME', coalesce(new.nombre, ''), 'TIPO', new.tipo, 'ZONA', coalesce(new.zona, ''),
      'CURSO', coalesce(new.curso, ''), 'ASIGNATURAS', array_to_string(new.asignaturas, ', '))))
    || case when new.tipo = 'profe' then '[]'::jsonb else jsonb_build_array(jsonb_build_object('correo', 'lista', 'para', v_para,
         'datos', jsonb_build_object('zona', new.zona, 'apertura', l->>'apertura', 'anticipado', l->>'anticipado'))) end));
  insert into public.correos_enviados (clave, correo) values ('lista:' || lower(new.email), 'lista');
  return new;
exception when others then raise warning 'correos (lista de espera): %', sqlerrm; return new;
end $$;

-- ---------- 6. Al borrarse una cuenta, fuera también su correo del registro de envíos ----------
create or replace function private.olvidar_correo() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.correos_enviados where para = old.id or clave = 'lista:' || lower(old.email);
  return old;
exception when others then raise warning 'olvidar correo: %', sqlerrm; return old;
end $$;
drop trigger if exists olvidar_correo on auth.users;
create trigger olvidar_correo before delete on auth.users for each row execute function private.olvidar_correo();

-- ---------- 7. Lo que se puede escribir en mensajes y reseñas (las fechas las pone la base de datos) ----------
revoke insert on public.messages from anon, authenticated;
grant insert (conversation_id, sender_id, body) on public.messages to authenticated;
-- Si el SQL 30 (fotos y documentos en el chat) ya está puesto, sus dos columnas siguen pudiéndose escribir
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'messages' and column_name = 'adjunto') then
    execute 'grant insert (clave, adjunto) on public.messages to authenticated';
  end if;
end $$;
revoke insert, update on public.resenas from anon, authenticated;
grant insert (teacher_id, familia_id, estrellas, texto), update (teacher_id, familia_id, estrellas, texto) on public.resenas to authenticated;

-- ---------- 8. Precio de grupo y notas ----------
create or replace function private.clase_grupo_valida() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.tipo = 'grupo' and not exists (select 1 from public.teacher_profiles t where t.user_id = new.teacher_id and t.acepta_grupos)
     and not exists (select 1 from public.grupos g where g.teacher_id = new.teacher_id) then raise exception 'Ese profe no da clases en grupo'; end if;
  return new;
end $$;
drop trigger if exists clases_b_grupo_valida on public.clases;
create trigger clases_b_grupo_valida before insert on public.clases for each row execute function private.clase_grupo_valida();

create or replace function public.notas_comprobar()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.teacher_id is not null and not exists (
    select 1 from public.clases c where c.teacher_id = new.teacher_id and c.familia_id = new.familia_id and c.estado in ('aceptada', 'hecha')
  ) then
    raise exception 'Solo puedes asociar la nota a un profe con el que tienes clases';
  end if;
  if new.fecha > current_date then raise exception 'La fecha de la nota no puede ser futura'; end if;
  return new;
end $$;

-- ---------- 9. Uso del corrector ----------
-- Quién: el id de la cuenta o, sin cuenta, una huella de la conexión que cambia cada día (nunca la IP). Se borra a los 2 días.
create table if not exists public.corrector_usos (
  quien text not null, modo text not null, hora timestamptz not null, n int not null default 1,
  primary key (quien, modo, hora)
);
alter table public.corrector_usos enable row level security; -- sin reglas: nadie la lee ni la escribe desde fuera
revoke all on public.corrector_usos from anon, authenticated;
-- true = puede; false = ha llegado al límite de la hora (el suyo) o del día (el de toda la web, sin contar las cuentas con sesión)
create or replace function public.corrector_usar(p_quien text, p_modo text, p_max int, p_anonimo boolean, p_max_dia int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v int; h timestamptz := date_trunc('hour', now());
begin
  delete from public.corrector_usos where hora < now() - interval '2 days';
  if p_anonimo and (select coalesce(sum(n), 0) from public.corrector_usos where quien like 'x:%' and hora > now() - interval '1 day') >= p_max_dia then return false; end if;
  insert into public.corrector_usos as u (quien, modo, hora) values (left(p_quien, 80), left(p_modo, 20), h)
    on conflict (quien, modo, hora) do update set n = u.n + 1 returning n into v;
  return v <= p_max;
end $$;
revoke all on function public.corrector_usar(text, text, int, boolean, int) from public, anon, authenticated;
grant execute on function public.corrector_usar(text, text, int, boolean, int) to service_role;

-- ---------- 10. Funciones internas ----------
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.es_admin() to authenticated;
grant execute on function private.es_profe(uuid) to authenticated;

-- Comprobar (opcional): tiene que salir una fila con todo «true»
-- select exists (select 1 from information_schema.columns where table_name = 'teacher_profiles' and column_name = 'pausa_equipo') as pausa,
--   has_column_privilege('authenticated', 'public.messages', 'body', 'insert') and not has_column_privilege('authenticated', 'public.messages', 'created_at', 'insert') as mensajes,
--   not has_function_privilege('authenticated', 'private.persona(uuid)', 'execute') as internas, not has_function_privilege('anon', 'public.corrector_usar(text,text,int,boolean,int)', 'execute') as corrector;


-- #####################################################################
-- ##  29-avisos-movil.sql
-- #####################################################################
-- ClasUno · 29 · Avisos en el móvil (push): mensajes, solicitudes, clases confirmadas o canceladas, cambios de hora, informes y recordatorios
-- Se pega entero en Supabase → SQL Editor → Run, DESPUÉS del 28. Se puede volver a ejecutar. No borra ningún dato.
-- Guía completa (claves de Apple, de Google y de la web, y cómo desplegar la función «push»): supabase/functions/push/LEEME.md
-- Mientras no esté la función desplegada con sus secretos no se manda nada, y la web no enseña el interruptor.
--
-- Cómo funciona: el móvil guarda aquí su «dirección de avisos» (tabla dispositivos) cuando su dueño activa el interruptor de Ajustes → Avisos.
-- Cuando pasa algo, la base de datos decide a quién avisar y llama a la función, que lo manda por Apple, Google o el navegador.
-- En el aviso NO va el texto de los mensajes ni el nombre de los hijos: se ve en la pantalla bloqueada. Si algo falla, nunca rompe lo que lo ha provocado.

create extension if not exists pg_net with schema extensions;

-- Clave compartida con la función (al azar, se crea sola). Se copia en Edge Functions → Secrets como PUSH_CLAVE:
--   select decrypted_secret from vault.decrypted_secrets where name = 'push_clave';
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'push_clave') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'push_clave', 'Clave compartida con la función push (PUSH_CLAVE)');
  end if;
end $$;

-- ---------- Los dispositivos que quieren avisos ----------
create table if not exists public.dispositivos (
  id bigint generated always as identity primary key,
  usuario uuid not null references auth.users (id) on delete cascade,
  plataforma text not null check (plataforma in ('ios', 'android', 'web')),
  token text not null unique check (char_length(token) between 20 and 1000), -- en la web, la dirección que da el navegador
  claves jsonb, -- solo web: { p256dh, auth }
  creado timestamptz not null default now(),
  visto timestamptz not null default now()
);
create index if not exists dispositivos_usuario on public.dispositivos (usuario);
alter table public.dispositivos enable row level security; -- sin reglas: solo se entra por las dos funciones de abajo
revoke all on public.dispositivos from anon, authenticated;
grant select, delete on public.dispositivos to service_role;

create or replace function public.guardar_dispositivo(p_plataforma text, p_token text, p_claves jsonb default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Hace falta iniciar sesión'; end if;
  if p_plataforma = 'web' then
    -- Solo los servicios de avisos de los navegadores (que no se pueda usar para llamar a otras páginas)
    if p_token !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then raise exception 'Este navegador no permite avisos'; end if;
    if coalesce(char_length(p_claves->>'p256dh'), 0) not between 80 and 100 or coalesce(char_length(p_claves->>'auth'), 0) not between 20 and 30 then raise exception 'Este navegador no permite avisos'; end if;
  elsif p_token !~ '^[A-Za-z0-9:_-]+$' then raise exception 'Dispositivo no válido';
  end if;
  insert into public.dispositivos as d (usuario, plataforma, token, claves)
    values (auth.uid(), p_plataforma, p_token, case when p_plataforma = 'web' then jsonb_build_object('p256dh', p_claves->>'p256dh', 'auth', p_claves->>'auth') end)
    on conflict (token) do update set usuario = excluded.usuario, plataforma = excluded.plataforma, claves = excluded.claves, visto = now();
  delete from public.dispositivos where usuario = auth.uid() and id not in (select id from public.dispositivos where usuario = auth.uid() order by visto desc limit 10);
end $$;
-- Sin p_token quita todos los de la cuenta (cerrar sesión en todos los dispositivos)
create or replace function public.quitar_dispositivo(p_token text default null) returns void language sql security definer set search_path = '' as $$
  delete from public.dispositivos where usuario = auth.uid() and (p_token is null or token = p_token);
$$;
revoke all on function public.guardar_dispositivo(text, text, jsonb), public.quitar_dispositivo(text) from public, anon;
grant execute on function public.guardar_dispositivo(text, text, jsonb), public.quitar_dispositivo(text) to authenticated;

-- ---------- Piezas ----------
-- Para no repetir un aviso (o no mandar veinte seguidos de la misma conversación)
create table if not exists public.avisos_enviados (clave text primary key, creado timestamptz not null default now());
alter table public.avisos_enviados enable row level security;
revoke all on public.avisos_enviados from anon, authenticated;

create or replace function private.cuando_corto(t timestamptz) returns text language sql stable set search_path = '' as $$
  select (array['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'])[extract(isodow from x)::int] || ' ' || extract(day from x)::int || ' '
    || (array['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'])[extract(month from x)::int] || ', ' || to_char(x, 'HH24:MI')
  from (select t at time zone 'Europe/Madrid' as x) y;
$$;

-- p_clave: para no repetirlo. p_cada: nulo = una sola vez; si no, como mucho uno cada ese tiempo. p_solo: 'web' = solo navegadores.
create or replace function private.avisar(p_para uuid, p_titulo text, p_texto text, p_ir text, p_tag text, p_clave text, p_cada interval default null, p_solo text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare secreto text; toca boolean;
begin
  if p_para is null or not exists (select 1 from public.dispositivos where usuario = p_para and (p_solo is null or plataforma = p_solo)) then return; end if;
  select decrypted_secret into secreto from vault.decrypted_secrets where name = 'push_clave' limit 1;
  if secreto is null then return; end if;
  insert into public.avisos_enviados as a (clave) values (p_clave)
    on conflict (clave) do update set creado = now() where p_cada is not null and a.creado < now() - p_cada returning true into toca;
  if toca is not true then return; end if;
  perform net.http_post(url := 'https://zlugjjcoatjdvvepilhx.supabase.co/functions/v1/push',
    body := jsonb_build_object('para', p_para, 'titulo', left(p_titulo, 80), 'texto', left(p_texto, 160), 'ir', p_ir, 'tag', left(p_tag, 60), 'solo', p_solo),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave-push', secreto), timeout_milliseconds := 10000);
exception when others then raise warning 'push: %', sqlerrm;
end $$;

-- ---------- Clases ----------
create or replace function private.push_clase() returns trigger language plpgsql security definer set search_path = '' as $$
declare fam text; pro text; yo uuid := auth.uid();
begin
  fam := coalesce(private.nombre_corto(new.familia_id), 'Una familia'); pro := coalesce(nullif(split_part(private.nombre_largo(new.teacher_id), ' ', 1), ''), 'Tu profe');
  if tg_op = 'INSERT' then
    if new.estado = 'pedida' then perform private.avisar(new.teacher_id, 'Nueva solicitud de clase', fam || ' · ' || private.cuando_corto(new.empieza), 'panel.html#solicitudes', 'clase-' || new.id, 'pedida:' || new.id); end if;
    return new;
  end if;
  if new.estado is distinct from old.estado then
    if new.estado = 'aceptada' and yo = new.familia_id then -- la familia acepta la hora que propuso el profe
      perform private.avisar(new.teacher_id, 'Clase confirmada', fam || ' acepta el cambio · ' || private.cuando_corto(new.empieza), 'panel.html#calendario', 'clase-' || new.id, 'aceptada:' || new.id);
    elsif new.estado = 'aceptada' then
      perform private.avisar(new.familia_id, 'Clase confirmada', pro || ' · ' || private.cuando_corto(new.empieza), 'panel.html#calendario', 'clase-' || new.id, 'aceptada:' || new.id);
    elsif new.estado = 'rechazada' then
      perform private.avisar(new.familia_id, pro || ' no puede dar esa clase', 'Era el ' || private.cuando_corto(old.empieza) || '. Prueba con otra hora.', 'panel.html#calendario', 'clase-' || new.id, 'rechazada:' || new.id);
    elsif new.estado = 'cancelada' and yo = new.teacher_id then
      perform private.avisar(new.familia_id, 'Clase cancelada', pro || ' · ' || private.cuando_corto(old.empieza), 'panel.html#calendario', 'clase-' || new.id, 'cancelada:' || new.id);
    elsif new.estado = 'cancelada' and yo = new.familia_id then
      perform private.avisar(new.teacher_id, case when old.estado = 'pedida' then 'Solicitud cancelada' else 'Clase cancelada' end, fam || ' · ' || private.cuando_corto(old.empieza), 'panel.html#calendario', 'clase-' || new.id, 'cancelada:' || new.id);
    end if;
  elsif new.propuesta_en is not null and new.propuesta_en is distinct from old.propuesta_en then
    perform private.avisar(new.familia_id, pro || ' propone otra hora', private.cuando_corto(new.propuesta_empieza) || '. ¿Te viene bien?', 'panel.html#mensajes', 'clase-' || new.id, 'propuesta:' || new.id || ':' || new.propuesta_en);
  end if;
  return new;
exception when others then raise warning 'push (clase): %', sqlerrm; return new;
end $$;
drop trigger if exists push_clase on public.clases;
create trigger push_clase after insert or update on public.clases for each row execute function private.push_clase();

create or replace function private.push_informe() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.avisar(new.familia_id, 'Informe de la clase', coalesce(nullif(split_part(private.nombre_largo(new.teacher_id), ' ', 1), ''), 'Tu profe') || ' ya ha contado cómo ha ido.', 'panel.html#informes', 'informe-' || new.id, 'informe:' || new.id);
  return new;
exception when others then raise warning 'push (informe): %', sqlerrm; return new;
end $$;
drop trigger if exists push_informe on public.informes;
create trigger push_informe after insert on public.informes for each row execute function private.push_informe();

-- ---------- Mensajes (sin el texto; como mucho uno cada 20 segundos por conversación, y se van sustituyendo) ----------
create or replace function private.push_mensaje() returns trigger language plpgsql security definer set search_path = '' as $$
declare c record; v_para uuid; v_de text;
begin
  -- Las tarjetas de solicitud y de cambio de hora ya tienen su propio aviso
  if new.body like E'Solicitud de clase\n%' or new.body like E'Cambio de clase propuesto\n%' then return new; end if;
  select * into c from public.conversations where id = new.conversation_id;
  if not found then return new; end if;
  v_para := case when new.sender_id = c.student_id then c.teacher_id else c.student_id end;
  if v_para is null or v_para = new.sender_id then return new; end if;
  v_de := case when new.sender_id = c.teacher_id then private.nombre_largo(new.sender_id) else private.nombre_corto(new.sender_id) end;
  perform private.avisar(v_para, coalesce(nullif(v_de, ''), 'ClasUno'), 'Te ha escrito un mensaje', 'panel.html#mensajes', 'chat-' || c.id, 'msj:' || c.id || ':' || v_para, interval '20 seconds');
  return new;
exception when others then raise warning 'push (mensaje): %', sqlerrm; return new;
end $$;
drop trigger if exists push_mensaje on public.messages;
create trigger push_mensaje after insert on public.messages for each row execute function private.push_mensaje();

-- Los demás del grupo: las familias, quien lo creó y el profe
create or replace function private.avisar_grupo(p_grupo uuid, p_menos uuid, p_titulo text, p_texto text, p_ir text, p_tag text, p_clave text, p_cada interval default null) returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in select m.familia_id as id from public.grupo_miembros m where m.grupo_id = p_grupo
           union select g.creado_por from public.grupos g where g.id = p_grupo union select g.teacher_id from public.grupos g where g.id = p_grupo loop
    if r.id is not null and r.id is distinct from p_menos then perform private.avisar(r.id, p_titulo, p_texto, p_ir, p_tag, p_clave || ':' || r.id, p_cada); end if;
  end loop;
end $$;
create or replace function private.push_grupo_mensaje() returns trigger language plpgsql security definer set search_path = '' as $$
declare g record;
begin
  select asignatura, curso into g from public.grupos where id = new.grupo_id;
  perform private.avisar_grupo(new.grupo_id, new.autor_id, 'Grupo de ' || coalesce(private.sin_enlaces(g.asignatura, 40), 'estudio'), 'Hay un mensaje nuevo', 'grupo.html?id=' || new.grupo_id || '#chat', 'grupo-' || new.grupo_id, 'gmsj:' || new.grupo_id, interval '1 minute');
  return new;
exception when others then raise warning 'push (grupo): %', sqlerrm; return new;
end $$;
drop trigger if exists push_grupo_mensaje on public.grupo_mensajes;
create trigger push_grupo_mensaje after insert on public.grupo_mensajes for each row execute function private.push_grupo_mensaje();

-- Clase del grupo cancelada o extra
create or replace function private.push_grupo_sesion() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.avisar_grupo(new.grupo_id, new.creado_por, case new.estado when 'cancelada' then 'Clase de grupo cancelada' else 'Clase extra del grupo' end,
    'El ' || to_char(new.fecha, 'DD/MM') || coalesce(' a las ' || nullif(new.hora, ''), ''), 'grupo.html?id=' || new.grupo_id || '#calendario', 'gses-' || new.id, 'gses:' || new.id);
  return new;
exception when others then raise warning 'push (sesión de grupo): %', sqlerrm; return new;
end $$;
drop trigger if exists push_grupo_sesion on public.grupo_sesiones;
create trigger push_grupo_sesion after insert on public.grupo_sesiones for each row execute function private.push_grupo_sesion();

-- ---------- Recordatorios (solo navegadores: la app los pone ella misma en el móvil y funcionan sin conexión) ----------
create or replace function private.push_recordatorios() returns void language plpgsql security definer set search_path = '' as $$
declare c record; e record; ahora timestamp := now() at time zone 'Europe/Madrid';
begin
  for c in select * from public.clases where estado = 'aceptada' and empieza > now() + interval '20 minutes' and empieza <= now() + interval '60 minutes' loop
    perform private.avisar(c.familia_id, 'Clase a las ' || to_char(c.empieza at time zone 'Europe/Madrid', 'HH24:MI'), 'Con ' || coalesce(nullif(split_part(private.nombre_largo(c.teacher_id), ' ', 1), ''), 'tu profe') || case when c.modalidad = 'online' then ', online' else '' end, 'panel.html#calendario', 'clase-' || c.id, 'antes:' || c.id || ':f:' || c.empieza, null, 'web');
    perform private.avisar(c.teacher_id, 'Clase a las ' || to_char(c.empieza at time zone 'Europe/Madrid', 'HH24:MI'), 'Con ' || coalesce(private.nombre_corto(c.familia_id), 'una familia') || case when c.modalidad = 'online' then ', online' else '' end, 'panel.html#calendario', 'clase-' || c.id, 'antes:' || c.id || ':p:' || c.empieza, null, 'web');
  end loop;
  -- Examen de mañana: la tarde de antes
  if ahora::time between '18:00' and '18:59' then
    for e in select id, familia_id from public.examenes where fecha = ahora::date + 1 loop
      perform private.avisar(e.familia_id, 'Mañana hay examen', 'Echad un vistazo al plan de hoy: repaso ligero y a dormir.', 'panel.html#calendario', 'examen-' || e.id, 'examen:' || e.id || ':' || (ahora::date + 1), null, 'web');
    end loop;
  end if;
  delete from public.avisos_enviados where creado < now() - interval '40 days';
end $$;
select cron.schedule('clasuno-push-recordatorios', '*/10 * * * *', 'select private.push_recordatorios()');

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.es_admin() to authenticated;
grant execute on function private.es_profe(uuid) to authenticated;

-- Comprobar (opcional): 5 disparadores
-- select tgrelid::regclass, tgname from pg_trigger where tgname like 'push_%' order by 1;


-- #####################################################################
-- ##  30-mensajes.sql
-- #####################################################################
-- ClasUno · 30 · Mensajes: entregado y leído, fotos y documentos, «está escribiendo»
-- Pegar en Supabase → SQL Editor → Run, después del 28 y el 29. No borra nada y se puede ejecutar más de una vez.
-- (Más cómodo: supabase/todo-junto-28-a-30.sql lleva los tres. Si más adelante se vuelve a ejecutar el 28 o el 29 suelto, ejecutar después este.)
--
-- Sin este SQL el chat funciona como hasta ahora (texto al momento) y la web no enseña el clip, ni los tics, ni «está escribiendo».
--   · entregado_en y read_at: los pone la base de datos, solo en los mensajes que te han mandado a ti (chat_entregado, chat_leido).
--   · clave: la pone la app en cada mensaje; si se reintenta por un corte, la base de datos no deja que entre dos veces.
--   · adjunto: una foto o un documento. El archivo va al almacén privado «chat», que solo abren las dos personas de esa conversación.
--   · «Está escribiendo» y «En línea»: un canal privado por conversación. No se guarda nada.

-- ---------- 1. Columnas nuevas ----------
alter table public.messages add column if not exists entregado_en timestamptz;
alter table public.messages add column if not exists clave uuid;
alter table public.messages add column if not exists adjunto jsonb;

-- Un mensaje repetido por un reintento no entra
create unique index if not exists messages_clave on public.messages (sender_id, clave) where clave is not null;
-- Los que faltan por leer, para marcarlos sin recorrer la tabla
create index if not exists messages_sin_leer on public.messages (conversation_id) where read_at is null;

-- El adjunto tiene que estar en la carpeta de quien lo manda y de esa conversación
alter table public.messages drop constraint if exists messages_adjunto;
alter table public.messages add constraint messages_adjunto check (adjunto is null or coalesce(
  jsonb_typeof(adjunto) = 'object'
  and adjunto->>'ruta' like conversation_id::text || '/' || sender_id::text || '/%'
  and char_length(adjunto->>'ruta') <= 300
  and char_length(adjunto->>'nombre') between 1 and 160
  and char_length(adjunto->>'tipo') between 3 and 120
  and pg_column_size(adjunto) < 2000, false));

-- Lo que se puede escribir (como en el SQL 28, más lo nuevo). Las fechas las pone la base de datos
revoke insert on public.messages from anon, authenticated;
grant insert (conversation_id, sender_id, body, clave, adjunto) on public.messages to authenticated;

-- ---------- 2. Entregado y leído ----------
-- Los mensajes que te han mandado en esta conversación, leídos
create or replace function public.chat_leido(conv uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  update public.messages m set read_at = now(), entregado_en = coalesce(m.entregado_en, now())
  from public.conversations c
  where c.id = chat_leido.conv and m.conversation_id = c.id and auth.uid() in (c.student_id, c.teacher_id)
    and m.sender_id <> auth.uid() and m.read_at is null;
end $$;
-- Todo lo que te han mandado ha llegado a tu dispositivo
create or replace function public.chat_entregado() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  update public.messages m set entregado_en = now()
  from public.conversations c
  where m.conversation_id = c.id and auth.uid() in (c.student_id, c.teacher_id)
    and m.sender_id <> auth.uid() and m.entregado_en is null and m.read_at is null;
end $$;
revoke all on function public.chat_leido(uuid), public.chat_entregado() from public, anon;
grant execute on function public.chat_leido(uuid), public.chat_entregado() to authenticated;

-- ---------- 3. Quién puede ver y mandar en una conversación (para los archivos y el canal) ----------
-- «ruta» empieza por el identificador de la conversación
create or replace function private.en_conversacion(ruta text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations c
    where auth.uid() in (c.student_id, c.teacher_id) and c.id::text = split_part(ruta, '/', 1));
$$;
-- Las mismas reglas que para mandar un mensaje: ni entre dos profes ni un profe rechazado
create or replace function private.escribe_en(ruta text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations c
      where auth.uid() in (c.student_id, c.teacher_id) and c.id::text = split_part(ruta, '/', 1) and not private.es_profe(c.student_id))
    and not exists (select 1 from public.teacher_profiles t where t.user_id = auth.uid() and t.status::text = 'rejected');
$$;
revoke all on function private.en_conversacion(text), private.escribe_en(text) from public, anon;
grant execute on function private.en_conversacion(text), private.escribe_en(text) to authenticated;

-- ---------- 4. Almacén privado de fotos y documentos (10 MB por archivo) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat', 'chat', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/plain',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.oasis.opendocument.text'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- La ruta es conversación/quien-lo-manda/archivo
drop policy if exists "chat_ver" on storage.objects;
create policy "chat_ver" on storage.objects for select to authenticated
  using (bucket_id = 'chat' and private.en_conversacion(name));
drop policy if exists "chat_subir" on storage.objects;
create policy "chat_subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat' and (storage.foldername(name))[2] = (select auth.uid())::text and private.escribe_en(name));
-- Cada uno borra solo lo suyo (la web lo hace al borrar la cuenta)
drop policy if exists "chat_borrar" on storage.objects;
create policy "chat_borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'chat' and (storage.foldername(name))[2] = (select auth.uid())::text);

-- ---------- 5. «Está escribiendo» y «En línea»: canal privado conv:<conversación> ----------
-- Si el proyecto no dejara crear estas reglas, lo demás funciona igual y solo falta esto
do $$ begin
  execute 'drop policy if exists "chat_canal_oir" on realtime.messages';
  execute 'drop policy if exists "chat_canal_decir" on realtime.messages';
  execute $p$create policy "chat_canal_oir" on realtime.messages for select to authenticated
    using (realtime.topic() like 'conv:%' and extension in ('broadcast', 'presence') and private.en_conversacion(substr(realtime.topic(), 6)))$p$;
  execute $p$create policy "chat_canal_decir" on realtime.messages for insert to authenticated
    with check (realtime.topic() like 'conv:%' and extension in ('broadcast', 'presence') and private.escribe_en(substr(realtime.topic(), 6)))$p$;
exception when others then raise notice 'Canal de «está escribiendo» sin activar: %', sqlerrm;
end $$;

-- Comprobar (opcional): las cuatro columnas tienen que decir true
-- select exists (select 1 from information_schema.columns where table_name = 'messages' and column_name = 'adjunto') as columnas,
--   to_regprocedure('public.chat_leido(uuid)') is not null as leido, exists (select 1 from storage.buckets where id = 'chat' and not public) as almacen,
--   exists (select 1 from pg_policies where policyname = 'chat_canal_oir') as canal;


-- Comprobación: tienen que salir 14 filas y todas «Hecho»
with dis(n) as (select tgname::text from pg_trigger where not tgisinternal), pol(n) as (select policyname::text from pg_policies)
select que, case when bien then 'Hecho' else 'FALTA' end as estado
from (values
  (1, '28 · Profes en pausa', exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'teacher_profiles' and column_name = 'pausa_equipo')),
  (2, '28 · Un profe rechazado no escribe', exists (select 1 from pol where n = 'msj_profe_rechazado')),
  (3, '28 · Al borrar la cuenta se borra el rastro del correo', exists (select 1 from dis where n = 'olvidar_correo')),
  (4, '28 · Límite del corrector', to_regclass('public.corrector_usos') is not null),
  (5, '28 · Las piezas internas no se pueden llamar desde fuera', not has_function_privilege('anon', 'private.sin_enlaces(text, int)', 'execute')),
  (6, '29 · Dispositivos', to_regclass('public.dispositivos') is not null),
  (7, '29 · Clave de los avisos', exists (select 1 from vault.secrets where name = 'push_clave')),
  (8, '29 · Disparadores (5)', (select count(*) from dis where n in ('push_clase', 'push_informe', 'push_mensaje', 'push_grupo_mensaje', 'push_grupo_sesion')) = 5),
  (9, '29 · Recordatorios programados', exists (select 1 from cron.job where jobname = 'clasuno-push-recordatorios')),
  (10, '28 · Cambio de nombre de un profe verificado', exists (select 1 from dis where n = 'nombre_cambiado') and to_regprocedure('public.admin_nombre(uuid)') is not null),
  (11, '30 · Entregado y leído', to_regprocedure('public.chat_leido(uuid)') is not null and to_regprocedure('public.chat_entregado()') is not null),
  (12, '30 · Fotos y documentos', has_column_privilege('authenticated', 'public.messages', 'adjunto', 'insert')),
  (13, '30 · Almacén privado', exists (select 1 from storage.buckets where id = 'chat' and not public) and (select count(*) from pol where n in ('chat_ver', 'chat_subir', 'chat_borrar')) = 3),
  (14, '30 · «Está escribiendo»', (select count(*) from pol where n in ('chat_canal_oir', 'chat_canal_decir')) = 2)
) as v(n, que, bien) order by n;
