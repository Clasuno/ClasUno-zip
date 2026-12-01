-- ClasUno · 11 · Avisos por correo (con la función «correos» y Brevo)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada.
-- Antes: tener la función «correos» desplegada (supabase/functions/correos) con sus secretos. Guía completa: supabase/correos/LEEME.md
--
-- Qué hace:
--   · Cuando pasa algo, la base de datos decide a quién avisar, mira si esa persona quiere ese aviso (Panel → Ajustes → Avisos)
--     y si ya se le ha mandado (para no repetir), y llama a la función, que pinta el correo y lo envía con Brevo.
--   · Avisos: solicitud de clase nueva (profe) · clase aceptada o rechazada (familia) · informe de la clase (familia) ·
--     mensaje nuevo (como mucho uno cada 30 minutos por conversación) · ficha publicada (profe) · grupo nuevo en tu zona (familia) ·
--     bienvenida al confirmar la cuenta (profe o familia) · «estás en la lista» (lista de espera, y se añade a la lista de Brevo).
--   · Cada día a las 18:00 (hora de Madrid en invierno), recordatorio de las clases de mañana. Los lunes, resumen semanal al profe que lo quiera.
--   · Si algo falla al mandar un correo, nunca rompe lo que lo ha provocado (la reserva, el mensaje…): solo queda un aviso en el registro.
--   · Las fechas del lanzamiento (6 y 3 de enero) están aquí abajo y en LANZA (web/assets/supa.js): si cambian, cambiarlas en los dos sitios.

create extension if not exists pg_net with schema extensions;

-- Clave compartida con la función (se crea sola la primera vez, al azar). Al final de este archivo se enseña para copiarla
-- en Supabase → Edge Functions → Secrets como CORREOS_CLAVE. No la pegues en el chat ni en GitHub.
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'correos_clave') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'correos_clave', 'Clave compartida con la función correos (CORREOS_CLAVE)');
  end if;
end $$;

-- Registro de lo enviado (para no repetir y para limitar los avisos de mensajes)
create table if not exists public.correos_enviados (
  id bigint generated always as identity primary key,
  clave text not null,
  correo text not null,
  para uuid,
  creado timestamptz not null default now()
);
create index if not exists correos_enviados_clave on public.correos_enviados (clave, creado desc);
alter table public.correos_enviados enable row level security;
drop policy if exists "correos_admin" on public.correos_enviados;
create policy "correos_admin" on public.correos_enviados for select to authenticated using (private.es_admin());

-- ---------- Piezas ----------
create or replace function private.lanzamiento() returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('apertura_ts', '2027-01-06 09:00:00+01', 'anticipado_ts', '2027-01-03 09:00:00+01',
    'apertura', 'miércoles 6 de enero', 'anticipado', 'domingo 3 de enero', 'fin_fundador', '30 de junio de 2027');
$$;

-- Correo y nombre de una cuenta
create or replace function private.persona(uid uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('email', u.email, 'nombre', trim(coalesce(nullif(p.first_name, ''), u.raw_user_meta_data->>'first_name', '') || ' ' || coalesce(nullif(p.last_name, ''), u.raw_user_meta_data->>'last_name', '')))
  from auth.users u left join public.profiles p on p.id = u.id where u.id = uid and u.email is not null;
$$;
-- «Marta P.» (lo que se enseña de una familia)
create or replace function private.nombre_corto(uid uuid) returns text language sql stable security definer set search_path = '' as $$
  select trim(coalesce(nullif(p.first_name, ''), 'Una familia') || coalesce(' ' || nullif(left(p.last_name, 1), '') || '.', '')) from public.profiles p where p.id = uid;
$$;
create or replace function private.nombre_largo(uid uuid) returns text language sql stable security definer set search_path = '' as $$
  select trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')) from public.profiles p where p.id = uid;
$$;
-- ¿Quiere este aviso? (Ajustes → Avisos). Por defecto sí, salvo el resumen semanal y las novedades.
create or replace function private.quiere(uid uuid, aviso text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select (u.raw_user_meta_data->'avisos'->>aviso)::boolean from auth.users u where u.id = uid), aviso not in ('resumen', 'novedades'));
$$;
-- ¿Ya se ha mandado? (en los últimos N minutos; sin N, nunca)
create or replace function private.ya_enviado(p_clave text, p_minutos int default null) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.correos_enviados where clave = p_clave and (p_minutos is null or creado > now() - make_interval(mins => p_minutos)));
$$;

-- Llama a la función (sin esperar: pg_net lo manda por detrás). Si aún no hay clave, no hace nada. Nunca da error.
create or replace function private.llamar_correos(p_cuerpo jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare secreto text;
begin
  select decrypted_secret into secreto from vault.decrypted_secrets where name = 'correos_clave' limit 1;
  if secreto is null then return; end if;
  perform net.http_post(url := 'https://zlugjjcoatjdvvepilhx.supabase.co/functions/v1/correos', body := p_cuerpo,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave-correos', secreto), timeout_milliseconds := 10000);
exception when others then raise warning 'correos: no se ha podido llamar a la función: %', sqlerrm;
end $$;
-- Un aviso a una cuenta (con su clave para no repetirlo)
create or replace function private.mandar_correo(p_correo text, p_para uuid, p_datos jsonb, p_clave text) returns void language plpgsql security definer set search_path = '' as $$
declare destino jsonb;
begin
  if p_clave is not null and private.ya_enviado(p_clave) then return; end if;
  destino := private.persona(p_para);
  if destino is null then return; end if;
  perform private.llamar_correos(jsonb_build_object('correo', p_correo, 'para', destino, 'datos', p_datos));
  insert into public.correos_enviados (clave, correo, para) values (coalesce(p_clave, p_correo || ':' || p_para || ':' || now()), p_correo, p_para);
exception when others then raise warning 'correos: % a % no enviado: %', p_correo, p_para, sqlerrm;
end $$;

-- ---------- Avisos ----------
-- Solicitud nueva → profe
create or replace function private.correo_clase_nueva() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.estado = 'pedida' and private.quiere(new.teacher_id, 'solicitudes') then
    perform private.mandar_correo('solicitud', new.teacher_id, jsonb_build_object(
      'familia', private.nombre_corto(new.familia_id), 'alumno', new.alumno,
      'curso', (select h->>'curso' from auth.users u, jsonb_array_elements(coalesce(u.raw_user_meta_data->'hijos', '[]'::jsonb)) h where u.id = new.familia_id and h->>'nombre' = new.alumno limit 1),
      'tipo', new.tipo, 'empieza', new.empieza, 'minutos', new.minutos, 'modalidad', new.modalidad,
      'precio', new.precio, 'neto', round(new.precio * (1 - coalesce(new.comision, 0) / 100.0), 2)), 'solicitud:' || new.id);
  end if;
  return new;
exception when others then raise warning 'correos (clase nueva): %', sqlerrm; return new;
end $$;
drop trigger if exists correo_clase_nueva on public.clases;
create trigger correo_clase_nueva after insert on public.clases for each row execute function private.correo_clase_nueva();

-- Aceptada o rechazada → familia (siempre: es de su clase)
create or replace function private.correo_clase_estado() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.estado = 'pedida' and new.estado in ('aceptada', 'rechazada') then
    perform private.mandar_correo(new.estado, new.familia_id, jsonb_build_object('profe', private.nombre_largo(new.teacher_id), 'alumno', new.alumno,
      'tipo', new.tipo, 'empieza', new.empieza, 'minutos', new.minutos, 'modalidad', new.modalidad), 'estado:' || new.id || ':' || new.estado);
  end if;
  return new;
exception when others then raise warning 'correos (estado de clase): %', sqlerrm; return new;
end $$;
drop trigger if exists correo_clase_estado on public.clases;
create trigger correo_clase_estado after update of estado on public.clases for each row execute function private.correo_clase_estado();

-- Informe de la clase → familia
create or replace function private.correo_informe() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if private.quiere(new.familia_id, 'informe') then
    perform private.mandar_correo('informe', new.familia_id, jsonb_build_object('profe', private.nombre_largo(new.teacher_id), 'alumno', new.alumno,
      'tema', new.tema, 'bien', new.bien, 'cuesta', new.cuesta, 'luego', new.luego), 'informe:' || new.id);
  end if;
  return new;
exception when others then raise warning 'correos (informe): %', sqlerrm; return new;
end $$;
drop trigger if exists correo_informe on public.informes;
create trigger correo_informe after insert on public.informes for each row execute function private.correo_informe();

-- Mensaje nuevo → la otra persona (como mucho un correo cada 30 minutos por conversación)
create or replace function private.correo_mensaje() returns trigger language plpgsql security definer set search_path = '' as $$
declare c record; v_para uuid; v_de text; v_clave text;
begin
  select * into c from public.conversations where id = new.conversation_id;
  if not found then return new; end if;
  v_para := case when new.sender_id = c.student_id then c.teacher_id else c.student_id end;
  if v_para is null or v_para = new.sender_id or not private.quiere(v_para, 'mensajes') then return new; end if;
  v_clave := 'mensaje:' || c.id || ':' || v_para;
  if private.ya_enviado(v_clave, 30) then return new; end if;
  v_de := case when new.sender_id = c.teacher_id then private.nombre_largo(new.sender_id) else private.nombre_corto(new.sender_id) end;
  perform private.llamar_correos(jsonb_build_object('correo', 'mensaje', 'para', private.persona(v_para), 'datos', jsonb_build_object('de', v_de, 'texto', left(new.body, 600))));
  insert into public.correos_enviados (clave, correo, para) values (v_clave, 'mensaje', v_para);
  return new;
exception when others then raise warning 'correos (mensaje): %', sqlerrm; return new;
end $$;
drop trigger if exists correo_mensaje on public.messages;
create trigger correo_mensaje after insert on public.messages for each row execute function private.correo_mensaje();

-- Ficha publicada → profe
create or replace function private.correo_ficha_publicada() returns trigger language plpgsql security definer set search_path = '' as $$
declare l jsonb := private.lanzamiento();
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    perform private.mandar_correo('publicada', new.user_id, jsonb_build_object('id', new.user_id, 'fundador', now() < (l->>'apertura_ts')::timestamptz,
      'fin_fundador', l->>'fin_fundador'), 'publicada:' || new.user_id);
  end if;
  return new;
exception when others then raise warning 'correos (ficha publicada): %', sqlerrm; return new;
end $$;
drop trigger if exists correo_ficha_publicada on public.teacher_profiles;
create trigger correo_ficha_publicada after update of status on public.teacher_profiles for each row execute function private.correo_ficha_publicada();

-- Grupo nuevo y público → familias de esa zona que quieren el aviso (desde el acceso anticipado; como mucho 300)
create or replace function private.correo_grupo_nuevo() returns trigger language plpgsql security definer set search_path = '' as $$
declare lote jsonb;
begin
  if new.privado or now() < (private.lanzamiento()->>'anticipado_ts')::timestamptz then return new; end if;
  with zonas(id, nombre) as (values ('centro', 'Centro'), ('chamberi', 'Chamberí'), ('salamanca', 'Salamanca'), ('chamartin', 'Chamartín'), ('retiro', 'Retiro'),
      ('moncloa', 'Moncloa-Aravaca'), ('arganzuela', 'Arganzuela'), ('carabanchel', 'Carabanchel'), ('usera', 'Usera'), ('vallecas', 'Vallecas'), ('hortaleza', 'Hortaleza'),
      ('alcobendas', 'Alcobendas'), ('rozas', 'Las Rozas de Madrid'), ('pozuelo', 'Pozuelo de Alarcón'), ('majadahonda', 'Majadahonda'), ('boadilla', 'Boadilla del Monte'),
      ('alcorcon', 'Alcorcón'), ('leganes', 'Leganés'), ('getafe', 'Getafe'), ('alcala', 'Alcalá de Henares')),
    destinos as (
      select u.id from auth.users u join zonas z on z.id = u.raw_user_meta_data->>'zona'
      where z.nombre = new.zona and coalesce(u.raw_user_meta_data->>'role', 'student') <> 'teacher' and u.id is distinct from new.creado_por
        and u.email_confirmed_at is not null and private.quiere(u.id, 'grupos') limit 300)
  select jsonb_agg(jsonb_build_object('correo', 'grupo', 'para', private.persona(d.id), 'datos',
      jsonb_build_object('id', new.id, 'asignatura', new.asignatura, 'curso', new.curso, 'zona', new.zona, 'dia', new.dia, 'hora', new.hora, 'plazas', new.plazas)))
    into lote from destinos d;
  if lote is not null then perform private.llamar_correos(jsonb_build_object('correos', lote)); end if;
  insert into public.correos_enviados (clave, correo) values ('grupo:' || new.id, 'grupo');
  return new;
exception when others then raise warning 'correos (grupo nuevo): %', sqlerrm; return new;
end $$;
drop trigger if exists correo_grupo_nuevo on public.grupos;
create trigger correo_grupo_nuevo after insert on public.grupos for each row execute function private.correo_grupo_nuevo();

-- Lista de espera → «estás en la lista» y a la lista de Brevo (para el correo de la apertura)
create or replace function private.correo_lista_espera() returns trigger language plpgsql security definer set search_path = '' as $$
declare l jsonb := private.lanzamiento(); v_para jsonb := jsonb_build_object('email', new.email, 'nombre', coalesce(new.nombre, ''));
begin
  perform private.llamar_correos(jsonb_build_object('correos', jsonb_build_array(
    jsonb_build_object('correo', 'contacto_lista', 'para', v_para, 'datos', jsonb_build_object('FIRSTNAME', coalesce(new.nombre, ''), 'TIPO', new.tipo, 'ZONA', coalesce(new.zona, ''),
      'CURSO', coalesce(new.curso, ''), 'ASIGNATURAS', array_to_string(new.asignaturas, ', '))))
    || case when new.tipo = 'profe' then '[]'::jsonb else jsonb_build_array(jsonb_build_object('correo', 'lista', 'para', v_para,
         'datos', jsonb_build_object('zona', new.zona, 'apertura', l->>'apertura', 'anticipado', l->>'anticipado'))) end));
  insert into public.correos_enviados (clave, correo) values ('lista:' || lower(new.email), 'lista');
  return new;
exception when others then raise warning 'correos (lista de espera): %', sqlerrm; return new;
end $$;
drop trigger if exists correo_lista_espera on public.lista_espera;
create trigger correo_lista_espera after insert on public.lista_espera for each row execute function private.correo_lista_espera();

-- Bienvenida cuando la cuenta queda confirmada (al crearla si no hace falta confirmar el correo, o al pulsar el enlace)
create or replace function private.correo_bienvenida() returns trigger language plpgsql security definer set search_path = '' as $$
declare l jsonb := private.lanzamiento(); profe boolean := coalesce(new.raw_user_meta_data->>'role', '') = 'teacher';
begin
  if new.email_confirmed_at is null then return new; end if;
  if tg_op = 'UPDATE' then if old.email_confirmed_at is not null then return new; end if; end if;
  if not private.ya_enviado('bienvenida:' || new.id) then
    perform private.llamar_correos(jsonb_build_object('correo', case when profe then 'bienvenida_profe' else 'bienvenida_familia' end,
      'para', jsonb_build_object('email', new.email, 'nombre', trim(coalesce(new.raw_user_meta_data->>'first_name', '') || ' ' || coalesce(new.raw_user_meta_data->>'last_name', ''))),
      'datos', jsonb_build_object('fundador', now() < (l->>'apertura_ts')::timestamptz, 'abierto', now() >= (l->>'apertura_ts')::timestamptz,
        'apertura', l->>'apertura', 'anticipado', l->>'anticipado')));
    insert into public.correos_enviados (clave, correo, para) values ('bienvenida:' || new.id, 'bienvenida', null);
  end if;
  return new;
exception when others then raise warning 'correos (bienvenida): %', sqlerrm; return new;
end $$;
drop trigger if exists correo_bienvenida on auth.users;
create trigger correo_bienvenida after insert or update of email_confirmed_at on auth.users for each row execute function private.correo_bienvenida();

-- ---------- Programados ----------
-- Recordatorio de las clases de mañana (a la familia y al profe que lo quieran)
create or replace function private.recordatorios() returns integer language plpgsql security definer set search_path = '' as $$
declare c record; n integer := 0; manana date := (now() at time zone 'Europe/Madrid')::date + 1;
begin
  for c in select * from public.clases where estado = 'aceptada' and (empieza at time zone 'Europe/Madrid')::date = manana loop
    if private.quiere(c.familia_id, 'recordatorio') then
      perform private.mandar_correo('recordatorio', c.familia_id, jsonb_build_object('rol', 'familia', 'profe', private.nombre_largo(c.teacher_id), 'alumno', c.alumno,
        'empieza', c.empieza, 'minutos', c.minutos, 'modalidad', c.modalidad), 'recordatorio:' || c.id || ':' || c.familia_id); n := n + 1;
    end if;
    if private.quiere(c.teacher_id, 'recordatorio') then
      perform private.mandar_correo('recordatorio', c.teacher_id, jsonb_build_object('rol', 'profe', 'familia', private.nombre_corto(c.familia_id), 'alumno', c.alumno,
        'empieza', c.empieza, 'minutos', c.minutos, 'modalidad', c.modalidad), 'recordatorio:' || c.id || ':' || c.teacher_id); n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- Resumen semanal para los profes que lo han activado (los lunes)
create or replace function private.resumenes_semanales() returns integer language plpgsql security definer set search_path = '' as $$
declare t record; n integer := 0; lunes date := date_trunc('week', now() at time zone 'Europe/Madrid')::date;
begin
  for t in select tp.user_id from public.teacher_profiles tp where tp.status = 'approved' and private.quiere(tp.user_id, 'resumen') loop
    perform private.mandar_correo('resumen', t.user_id, (select jsonb_build_object(
        'clases_semana', count(*) filter (where c.estado = 'aceptada' and (c.empieza at time zone 'Europe/Madrid')::date between lunes and lunes + 6),
        'hechas', count(*) filter (where c.estado = 'hecha' and (c.empieza at time zone 'Europe/Madrid')::date between lunes - 7 and lunes - 1),
        'ingresos', coalesce(round(sum(c.precio * (1 - coalesce(c.comision, 0) / 100.0)) filter (where c.estado = 'hecha' and (c.empieza at time zone 'Europe/Madrid')::date between lunes - 7 and lunes - 1)), 0),
        'pendientes', count(*) filter (where c.estado = 'pedida'))
      from public.clases c where c.teacher_id = t.user_id), 'resumen:' || t.user_id || ':' || lunes);
    n := n + 1;
  end loop;
  return n;
end $$;

-- 17:00 UTC = 18:00 en Madrid en invierno (19:00 en verano). Lunes 07:00 UTC = 8:00 en invierno.
select cron.schedule('clasuno-recordatorios', '0 17 * * *', 'select private.recordatorios()');
select cron.schedule('clasuno-resumen-semanal', '0 7 * * 1', 'select private.resumenes_semanales()');

-- Copia esta clave en Supabase → Edge Functions → Secrets como CORREOS_CLAVE (y no la compartas):
select decrypted_secret as "CORREOS_CLAVE (cópiala en los secretos de la función)" from vault.decrypted_secrets where name = 'correos_clave';
