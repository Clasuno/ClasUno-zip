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


-- #####################################################################
-- ##  11-correos.sql
-- #####################################################################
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



-- #####################################################################
-- ##  12-invitaciones-cupones.sql
-- #####################################################################
-- ClasUno · 12 · Invita a otra familia: cupón de descuento para quien invita (2-dic-2026)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada.
--
-- Cómo funciona:
--   1. Cada familia tiene su enlace para invitar: https://clasuno.com/?ref=XXXXXXXX (los 8 primeros caracteres de su cuenta).
--      La web guarda el código al entrar por el enlace y lo manda con el alta (metadatos «ref» de la cuenta nueva).
--   2. Al crearse la cuenta nueva de familia, se apunta quién la invitó (tabla «invitaciones»).
--   3. Cuando la familia invitada hace su PRIMERA clase (pasa a «hecha»), la familia que invitó recibe un cupón
--      de 5 € para su próxima clase (tabla «cupones»). La invitada no recibe nada.
--   4. Al reservar, la familia puede usar un cupón: la base de datos comprueba que es suyo y no está usado,
--      apunta el descuento en la clase (columnas «cupon_id» y «descuento») y lo marca como usado.
--      Si la clase se cancela o el profe la rechaza, el cupón vuelve a estar disponible.
--   El descuento lo pone ClasUno: al profe le llega lo mismo. Hasta que estén los pagos con Stripe, el descuento
--   queda apuntado en la clase (columna «descuento») para restarlo al cobrar.
--
-- Para cambiar el importe del cupón: la línea «importe_cupon» de private.cupon_por_invitar (abajo) y CUPON_INVITAR en web/assets/datos.js.

-- ---------- Tablas ----------
create table if not exists public.invitaciones (
  invitado uuid primary key references public.profiles (id) on delete cascade,  -- la familia nueva (solo puede tener una)
  invita uuid not null references public.profiles (id) on delete cascade,        -- la familia que pasó el enlace
  creada timestamptz not null default now(),
  primera_clase timestamptz,                                                     -- cuando la invitada hizo su primera clase
  cupon_id uuid                                                                  -- el cupón que se dio por ella
);
create index if not exists invitaciones_invita_idx on public.invitaciones (invita);
alter table public.invitaciones enable row level security;
drop policy if exists "invitaciones_ver" on public.invitaciones;
create policy "invitaciones_ver" on public.invitaciones for select to authenticated using (invita = (select auth.uid()));

create table if not exists public.cupones (
  id uuid primary key default gen_random_uuid(),
  familia_id uuid not null references public.profiles (id) on delete cascade,
  importe numeric(8, 2) not null check (importe > 0),
  motivo text not null default 'invitacion',
  detalle text check (char_length(detalle) <= 120),
  creado timestamptz not null default now(),
  caduca timestamptz not null default now() + interval '1 year',
  clase_id uuid,      -- la clase en la que se ha usado
  usado timestamptz
);
create index if not exists cupones_familia_idx on public.cupones (familia_id);
alter table public.cupones enable row level security;
-- Cada familia ve sus cupones. Nadie los crea ni los cambia desde la web: lo hacen las funciones de abajo.
drop policy if exists "cupones_ver" on public.cupones;
create policy "cupones_ver" on public.cupones for select to authenticated using (familia_id = (select auth.uid()));

alter table public.clases add column if not exists cupon_id uuid;
alter table public.clases add column if not exists descuento numeric(8, 2) not null default 0;

-- ---------- 1. Al crearse una cuenta de familia con enlace de invitación, se apunta quién invitó ----------
create or replace function private.registrar_invitacion() returns trigger language plpgsql security definer set search_path = '' as $$
declare r text := lower(trim(coalesce(new.raw_user_meta_data ->> 'ref', ''))); n int; quien uuid;
begin
  if r !~ '^[0-9a-f]{8}$' or coalesce(new.raw_user_meta_data ->> 'role', '') = 'teacher' then return new; end if;
  select count(*), min(p.id::text)::uuid into n, quien from public.profiles p where left(p.id::text, 8) = r and p.role = 'student';
  if n = 1 and quien <> new.id then
    insert into public.invitaciones (invitado, invita) values (new.id, quien) on conflict (invitado) do nothing;
  end if;
  return new;
exception when others then
  return new; -- una invitación rara nunca puede impedir crear la cuenta
end $$;
drop trigger if exists registrar_invitacion on auth.users;
create trigger registrar_invitacion after insert on auth.users for each row execute function private.registrar_invitacion();

-- Las cuentas que ya se crearon con un enlace (?ref=…) antes de este SQL
with con_ref as (
  select u.id, lower(u.raw_user_meta_data ->> 'ref') as r, u.created_at
  from auth.users u join public.profiles me on me.id = u.id and me.role = 'student'
  where lower(u.raw_user_meta_data ->> 'ref') ~ '^[0-9a-f]{8}$'
), candidatos as (
  select c.id, c.created_at, min(p.id::text)::uuid as quien, count(*) as n
  from con_ref c join public.profiles p on left(p.id::text, 8) = c.r and p.role = 'student'
  group by c.id, c.created_at
)
insert into public.invitaciones (invitado, invita, creada)
select id, quien, created_at from candidatos where n = 1 and quien <> id
on conflict (invitado) do nothing;

-- ---------- 2. Primera clase hecha de la invitada → cupón para quien invitó ----------
create or replace function private.cupon_por_invitar() returns trigger language plpgsql security definer set search_path = '' as $$
declare inv record; nuevo uuid; nombre text; importe_cupon numeric := 5;
begin
  if new.estado = 'hecha' and old.estado is distinct from 'hecha' then
    select * into inv from public.invitaciones where invitado = new.familia_id and cupon_id is null for update;
    if found then
      select nullif(first_name, '') into nombre from public.profiles where id = new.familia_id;
      insert into public.cupones (familia_id, importe, motivo, detalle)
        values (inv.invita, importe_cupon, 'invitacion', 'Por invitar a ' || coalesce(nombre, 'una familia'))
        returning id into nuevo;
      update public.invitaciones set cupon_id = nuevo, primera_clase = now() where invitado = new.familia_id;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists clases_cupon_invitar on public.clases;
create trigger clases_cupon_invitar after update of estado on public.clases for each row execute function private.cupon_por_invitar();

-- ---------- 3. Usar un cupón al reservar (y devolverlo si la clase no sigue adelante) ----------
-- Va después de clases_calcular (los disparadores van por orden alfabético), así que el precio ya está puesto.
create or replace function private.clases_cupon() returns trigger language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  if tg_op = 'INSERT' then
    new.descuento := 0;
    if new.cupon_id is not null then
      select * into c from public.cupones
        where id = new.cupon_id and familia_id = new.familia_id and usado is null and caduca > now() for update;
      if not found then raise exception 'Ese cupón ya no está disponible'; end if;
      new.descuento := least(c.importe, new.precio);
      update public.cupones set usado = now(), clase_id = new.id where id = c.id;
    end if;
    return new;
  end if;
  -- Al cambiar una clase no se puede tocar el cupón
  new.cupon_id := old.cupon_id; new.descuento := old.descuento;
  if new.estado in ('cancelada', 'rechazada') and old.estado not in ('cancelada', 'rechazada') and old.cupon_id is not null then
    update public.cupones set usado = null, clase_id = null where id = old.cupon_id and clase_id = old.id;
    new.cupon_id := null; new.descuento := 0;
  end if;
  return new;
end $$;
drop trigger if exists clases_cupon on public.clases;
create trigger clases_cupon before insert or update on public.clases for each row execute function private.clases_cupon();

-- ---------- 4. Para el panel: a quién he invitado (solo el nombre) y si ya ha hecho su primera clase ----------
create or replace function public.mis_invitaciones()
returns table (nombre text, creada timestamptz, primera_clase timestamptz)
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(p.first_name, ''), 'Una familia'), i.creada, i.primera_clase
  from public.invitaciones i join public.profiles p on p.id = i.invitado
  where i.invita = (select auth.uid())
  order by i.creada desc;
$$;
revoke all on function public.mis_invitaciones() from public, anon;
grant execute on function public.mis_invitaciones() to authenticated;


-- #####################################################################
-- ##  13-ranking-pizarras.sql
-- #####################################################################
-- ClasUno · 13 · Ranking del barrio y pizarras guardadas (2-dic-2026)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada.
--
-- 1. Ranking del barrio: «mejor valorados de Chamberí este mes». Los 3 profes de cada barrio con mejor nota en las
--    reseñas de los últimos 30 días (al menos 3 reseñas en ese tiempo y nota media de 4 o más). Sale en el buscador
--    (al elegir barrio) y como sello en la ficha del profe. Lo puede leer cualquiera, como las notas de profes_publicos().
-- 2. Pizarras guardadas: la pizarra de cada clase online se guarda sola mientras se usa. El profe puede retomar la de la
--    clase anterior con ese alumno, y la familia la ve en su panel (Informes → «Lo trabajado en la pizarra»).
--    Solo la ven el profe y la familia de esa clase.

-- ---------- 1. Ranking del barrio ----------
create or replace function public.ranking_barrios()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with notas as (
    select t.user_id as id, t.zone as zona, avg(r.estrellas)::numeric as nota, count(*) as n
    from public.resenas r
    join public.teacher_profiles t on t.user_id = r.teacher_id
    where coalesce(r.cambiada, r.creada) >= now() - interval '30 days'
      and t.zone is not null
      and lower(t.status::text) in ('approved', 'aprobado', 'publicado', 'active', 'activo')
    group by t.user_id, t.zone
    having count(*) >= 3 and avg(r.estrellas) >= 4
  ), puestos as (
    select *, row_number() over (partition by zona order by nota desc, n desc, id) as puesto from notas
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'zona', zona, 'puesto', puesto, 'nota', round(nota, 1), 'n', n) order by zona, puesto), '[]'::jsonb)
  from puestos where puesto <= 3;
$$;
revoke all on function public.ranking_barrios() from public;
grant execute on function public.ranking_barrios() to anon, authenticated;

-- ---------- 2. Pizarras guardadas ----------
create table if not exists public.pizarras (
  clase_id uuid primary key references public.clases (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  familia_id uuid not null references public.profiles (id) on delete cascade,
  alumno text,
  contenido jsonb not null,                    -- lo que hay en la pizarra (fondo y páginas), para retomarla
  imagenes jsonb not null default '[]'::jsonb, -- una imagen JPEG por página, para verla en el panel
  miniatura text,                              -- la primera página en pequeño, para la lista
  n_paginas smallint not null default 1,
  actualizada timestamptz not null default now()
);
create index if not exists pizarras_pareja_idx on public.pizarras (teacher_id, familia_id, actualizada desc);
alter table public.pizarras enable row level security;
-- Solo la ven el profe y la familia de la clase. Nadie escribe directamente: se guarda con guardar_pizarra().
drop policy if exists "pizarras_ver" on public.pizarras;
create policy "pizarras_ver" on public.pizarras for select to authenticated using ((select auth.uid()) in (teacher_id, familia_id));
grant select on public.pizarras to authenticated;

create or replace function public.guardar_pizarra(p_clase uuid, p_contenido jsonb, p_imagenes jsonb, p_miniatura text)
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare c record; ahora timestamptz := now();
begin
  select id, teacher_id, familia_id, alumno, estado into c from public.clases where id = p_clase;
  if not found or (select auth.uid()) is null or (select auth.uid()) not in (c.teacher_id, c.familia_id) then
    raise exception 'No puedes guardar esta pizarra';
  end if;
  if c.estado in ('cancelada', 'rechazada') then raise exception 'Esta clase está cancelada'; end if;
  if jsonb_typeof(p_contenido -> 'paginas') is distinct from 'array' or jsonb_typeof(coalesce(p_imagenes, '[]'::jsonb)) <> 'array' then
    raise exception 'Pizarra no válida';
  end if;
  if octet_length(p_contenido::text) + octet_length(coalesce(p_imagenes, '[]'::jsonb)::text) + octet_length(coalesce(p_miniatura, '')) > 9000000 then
    raise exception 'La pizarra es demasiado grande para guardarla';
  end if;
  insert into public.pizarras (clase_id, teacher_id, familia_id, alumno, contenido, imagenes, miniatura, n_paginas, actualizada)
  values (c.id, c.teacher_id, c.familia_id, c.alumno, p_contenido, coalesce(p_imagenes, '[]'::jsonb), left(p_miniatura, 200000),
          greatest(1, jsonb_array_length(p_contenido -> 'paginas')), ahora)
  on conflict (clase_id) do update set contenido = excluded.contenido, imagenes = excluded.imagenes, miniatura = excluded.miniatura,
    n_paginas = excluded.n_paginas, actualizada = ahora;
  return ahora;
end $$;
revoke all on function public.guardar_pizarra(uuid, jsonb, jsonb, text) from public, anon;
grant execute on function public.guardar_pizarra(uuid, jsonb, jsonb, text) to authenticated;


-- #####################################################################
-- ##  14-primera-clase.sql
-- #####################################################################
-- 14. Cada profe elige cómo es su primera clase con una familia nueva (3-dic-2026)
-- Pegar en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
--
--   prueba    → como hasta ahora: precio normal y, si no encaja y la familia avisa en 24 h, no la paga (ClasUno le paga al profe la mitad)
--   descuento → la primera clase sale un 10, 20, 25, 30 o 50 % más barata (lo pone el profe; se paga siempre)
--   gratis    → la primera clase no se cobra
--   normal    → sin clase de prueba: la primera clase es una clase suelta a su precio
--
-- La web ya manda y enseña esto; hasta que se ejecute este archivo, todos los profes siguen «a prueba».
-- La primera clase sigue siendo de 60 minutos (2-prueba-60-minutos.sql) y solo hay una por profe y familia.

-- ---------- 1. Lo que elige el profe ----------
alter table public.teacher_profiles add column if not exists primera_clase text not null default 'prueba';
alter table public.teacher_profiles add column if not exists primera_descuento smallint not null default 0;
alter table public.teacher_profiles drop constraint if exists primera_clase_valida;
alter table public.teacher_profiles add constraint primera_clase_valida check (
  primera_clase in ('prueba', 'descuento', 'gratis', 'normal')
  and (primera_clase <> 'descuento' or primera_descuento in (10, 20, 25, 30, 50)));

-- Cómo era la primera clase al pedirla (para saber luego si se puede devolver: solo las «prueba»)
alter table public.clases add column if not exists primera text check (primera in ('prueba', 'descuento', 'gratis'));

-- ---------- 2. Su perfil (lo de 5-mi-perfil-profe.sql y, además, la primera clase) ----------
create or replace function public.mi_perfil_profe()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', t.user_id, 'status', t.status,
    'nombre', trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')),
    'first_name', p.first_name, 'last_name', p.last_name, 'avatar', p.avatar_url,
    'degree', t.degree, 'center', t.center, 'headline', t.headline, 'description', t.description,
    'modality', t.modality, 'zone', t.zone, 'price', t.price_per_hour,
    'classes', t.classes_count, 'positive', t.positive_reviews, 'verified', t.verified,
    'certificado', t.certificado, 'grupos', t.acepta_grupos,
    'primera', t.primera_clase, 'primera_pct', t.primera_descuento,
    'languages', to_jsonb(t.languages), 'availability', to_jsonb(t.availability), 'experience', t.experience_years,
    'subjects', (select coalesce(jsonb_agg(s.name), '[]'::jsonb) from public.teacher_subjects ts join public.subjects s on s.id = ts.subject_id where ts.teacher_id = t.user_id),
    'levels',   (select coalesce(jsonb_agg(l.name), '[]'::jsonb) from public.teacher_levels tl join public.levels l on l.id = tl.level_id where tl.teacher_id = t.user_id)
  )
  from public.teacher_profiles t join public.profiles p on p.id = t.user_id
  where t.user_id = auth.uid()
$$;
revoke all on function public.mi_perfil_profe() from public, anon;
grant execute on function public.mi_perfil_profe() to authenticated;

create or replace function public.guardar_perfil_profe(datos jsonb, asignaturas text[], niveles text[])
returns void
language plpgsql security invoker set search_path = ''
as $$
declare r public.teacher_profiles;
begin
  if auth.uid() is null then raise exception 'Hace falta iniciar sesión'; end if;
  r := jsonb_populate_record(null::public.teacher_profiles, datos);
  -- Si no dice nada de la primera clase, se queda como estaba (o «a prueba» al crear el perfil)
  update public.teacher_profiles set
    degree = r.degree, center = r.center, headline = r.headline, description = r.description,
    modality = r.modality, zone = r.zone, price_per_hour = r.price_per_hour,
    availability = r.availability, languages = r.languages, acepta_grupos = coalesce(r.acepta_grupos, false),
    experience_years = coalesce(r.experience_years, experience_years),
    primera_clase = coalesce(r.primera_clase, primera_clase),
    primera_descuento = case when coalesce(r.primera_clase, primera_clase) = 'descuento' then coalesce(r.primera_descuento, primera_descuento) else 0 end
  where user_id = auth.uid();
  if not found then
    insert into public.teacher_profiles (user_id, degree, center, headline, description, modality, zone, price_per_hour, availability, languages, acepta_grupos, experience_years, primera_clase, primera_descuento)
    values (auth.uid(), r.degree, r.center, r.headline, r.description, r.modality, r.zone, r.price_per_hour, r.availability, r.languages, coalesce(r.acepta_grupos, false), r.experience_years,
      coalesce(r.primera_clase, 'prueba'), case when r.primera_clase = 'descuento' then coalesce(r.primera_descuento, 0) else 0 end);
  end if;
  delete from public.teacher_subjects where teacher_id = auth.uid();
  insert into public.teacher_subjects (teacher_id, subject_id) select auth.uid(), s.id from public.subjects s where s.name = any (asignaturas);
  delete from public.teacher_levels where teacher_id = auth.uid();
  insert into public.teacher_levels (teacher_id, level_id) select auth.uid(), l.id from public.levels l where l.name = any (niveles);
end $$;
revoke all on function public.guardar_perfil_profe(jsonb, text[], text[]) from public;
grant execute on function public.guardar_perfil_profe(jsonb, text[], text[]) to authenticated;

-- ---------- 3. El precio de la primera clase lo pone la base de datos ----------
-- Igual que en 8-clases-hechas-notas.sql y, además: la primera clase («prueba») sigue lo que ha elegido el profe
-- y solo hay una por profe y familia.
create or replace function public.clases_calcular()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare base numeric; hechas int; pc text; pd smallint; servidor boolean := auth.uid() is null or coalesce(current_setting('clasuno.cierre', true) = '1', false);
begin
  if tg_op = 'INSERT' then
    select price_per_hour, primera_clase, primera_descuento into base, pc, pd from public.teacher_profiles
      where user_id = new.teacher_id and lower(status::text) in ('approved', 'aprobado', 'publicado', 'active', 'activo');
    if base is null then raise exception 'Ese profe no está disponible'; end if;
    if new.teacher_id = new.familia_id then raise exception 'No puedes reservarte una clase a ti mismo'; end if;
    new.primera := null;
    if new.tipo = 'prueba' then
      if exists (select 1 from public.clases c where c.teacher_id = new.teacher_id and c.familia_id = new.familia_id and c.estado not in ('cancelada', 'rechazada')) then
        raise exception 'Ya tienes clases con este profe: la primera clase es solo para empezar. Pide una clase suelta.';
      end if;
      -- Sin clase de prueba: es una clase suelta normal
      if pc = 'normal' then new.tipo := 'suelta'; else new.primera := coalesce(pc, 'prueba'); new.minutos := 60; end if;
    end if;
    new.precio := round(base * new.minutos / 60.0 * case new.tipo when 'bono' then 9.5 when 'grupo' then 0.58 else 1 end
      * case new.primera when 'gratis' then 0 when 'descuento' then (100 - pd) / 100.0 else 1 end, 2);
    select count(*) into hechas from public.clases where teacher_id = new.teacher_id and familia_id = new.familia_id and estado = 'hecha';
    new.comision := case when hechas < 5 then 15 when hechas < 20 then 10 else 5 end;
    new.estado := 'pedida'; new.llegada := null; new.terminada := null; new.cerrada_sola := false;
    return new;
  end if;

  -- Al cambiar una clase solo se puede tocar el estado y la hora
  new.teacher_id := old.teacher_id; new.familia_id := old.familia_id; new.tipo := old.tipo; new.primera := old.primera;
  new.precio := old.precio; new.comision := old.comision; new.minutos := old.minutos; new.creada := old.creada;
  if auth.uid() = old.familia_id and new.estado not in (old.estado, 'cancelada') then raise exception 'La familia solo puede cancelar'; end if;

  -- Una clase hecha ya no cambia (es la que se cobra y la que baja la comisión)
  if old.estado = 'hecha' and new.estado <> 'hecha' and not servidor then raise exception 'Esa clase ya está hecha y no se puede cambiar'; end if;

  -- «He llegado»: solo el profe, con la clase aceptada y desde media hora antes. La hora la pone la base de datos.
  if new.llegada is not null and old.llegada is null then
    if not servidor and auth.uid() <> old.teacher_id then raise exception 'Solo el profe puede marcar que ha llegado'; end if;
    if old.estado <> 'aceptada' then raise exception 'Esa clase no está aceptada'; end if;
    if now() < old.empieza - interval '30 minutes' then raise exception 'Todavía es pronto: puedes marcarlo desde media hora antes'; end if;
    new.llegada := now();
  else
    new.llegada := old.llegada;
  end if;

  -- «Clase terminada»: solo el profe (o el cierre automático), con la clase aceptada y ya empezada
  if new.estado = 'hecha' and old.estado <> 'hecha' then
    if not servidor and auth.uid() <> old.teacher_id then raise exception 'Solo el profe puede marcar la clase como hecha'; end if;
    if old.estado <> 'aceptada' then raise exception 'Solo se puede dar por hecha una clase aceptada'; end if;
    if now() < old.empieza then raise exception 'La clase todavía no ha empezado'; end if;
    new.terminada := now();
    new.cerrada_sola := coalesce(current_setting('clasuno.cierre', true) = '1', false);
  else
    new.terminada := old.terminada; new.cerrada_sola := old.cerrada_sola;
  end if;
  return new;
end $$;
drop trigger if exists clases_calcular on public.clases;
create trigger clases_calcular before insert or update on public.clases for each row execute function public.clases_calcular();

-- ---------- 4. La lista pública de profes (la de 8-clases-hechas-notas.sql y, además, la primera clase) ----------
create or replace function public.profes_publicos()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', t.user_id,
    'nombre', trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')),
    'avatar', p.avatar_url,
    'degree', t.degree, 'center', t.center, 'headline', t.headline, 'description', t.description,
    'modality', t.modality, 'zone', t.zone, 'price', t.price_per_hour,
    'primera', t.primera_clase, 'primera_pct', t.primera_descuento,
    'classes', greatest(coalesce(t.classes_count, 0), (select count(*) from public.clases c where c.teacher_id = t.user_id and c.estado = 'hecha')),
    'positive', t.positive_reviews, 'verified', t.verified,
    'certificado', t.certificado, 'grupos', t.acepta_grupos, 'completo', t.completo,
    'languages', to_jsonb(t.languages), 'availability', to_jsonb(t.availability), 'experience', t.experience_years,
    'subjects', (select coalesce(jsonb_agg(s.name), '[]'::jsonb) from public.teacher_subjects ts join public.subjects s on s.id = ts.subject_id where ts.teacher_id = t.user_id),
    'levels',   (select coalesce(jsonb_agg(l.name), '[]'::jsonb) from public.teacher_levels tl join public.levels l on l.id = tl.level_id where tl.teacher_id = t.user_id),
    'nota',      (select round(avg(r.estrellas)::numeric, 1) from public.resenas r where r.teacher_id = t.user_id),
    'n_resenas', (select count(*) from public.resenas r where r.teacher_id = t.user_id),
    'reparto',   (select jsonb_build_array(
                    count(*) filter (where r.estrellas = 5), count(*) filter (where r.estrellas = 4), count(*) filter (where r.estrellas = 3),
                    count(*) filter (where r.estrellas = 2), count(*) filter (where r.estrellas = 1))
                  from public.resenas r where r.teacher_id = t.user_id),
    'resenas',   (select coalesce(jsonb_agg(jsonb_build_object('autor', x.autor, 'estrellas', x.estrellas, 'texto', x.texto, 'creada', x.creada) order by x.creada desc), '[]'::jsonb)
                  from (select r.autor, r.estrellas, r.texto, r.creada from public.resenas r where r.teacher_id = t.user_id order by r.creada desc limit 20) x),
    'responde_min', public.responde_minutos(t.user_id),
    'mejora', public.mejora_profe(t.user_id)
  )), '[]'::jsonb)
  from public.teacher_profiles t
  join public.profiles p on p.id = t.user_id
  where lower(t.status::text) in ('approved', 'aprobado', 'publicado', 'active', 'activo');
$$;
revoke all on function public.profes_publicos() from public;
grant execute on function public.profes_publicos() to anon, authenticated;


-- #####################################################################
-- ##  15-ciudades.sql
-- #####################################################################
-- =====================================================================
--  15 · Toda España: ciudades y zonas (6-dic-2026)
--  Para Bruno: ejecutar entero en Supabase → SQL Editor, después del 11 (correos). Se puede ejecutar más de una vez.
--
--  La web ya no es solo Madrid: primero se elige la ciudad y luego la zona (web/assets/datos.js).
--  1) Mete en public.zones todas las zonas nuevas, con su ciudad. Sin esto, un profe de Valencia
--     (o de un barrio nuevo de Madrid, como Tetuán) no podría guardar su ficha ni crear un grupo,
--     porque teacher_profiles.zone y los grupos apuntan a public.zones.
--     Las de Madrid se llaman como siempre («Chamberí»); las de otras ciudades, «Zona, Ciudad» («Centro, Valencia»).
--  2) Aviso de «grupo nuevo en tu zona»: ahora vale en cualquier ciudad. La web guarda en la cuenta
--     el nombre de la zona (zona_bd); las cuentas antiguas, sin ese dato, siguen funcionando como antes.
--
--  Si se añaden zonas en datos.js: abrir supabase/zonas-sql.html (o ejecutar supabase/zonas-sql.ps1)
--  y ejecutar el insert que sale.
-- =====================================================================

-- ---------- 1. Zonas de toda España ----------
alter table public.zones add column if not exists ciudad text;

-- 60 ciudades, 447 zonas (sacado de web/assets/datos.js con supabase/zonas-sql.html)
insert into public.zones (name, lat, lng, ciudad) values
  ('Centro', 40.4168, -3.7038, 'Madrid'), ('Chamberí', 40.4365, -3.7038, 'Madrid'), ('Salamanca', 40.4292, -3.6797, 'Madrid'),
  ('Chamartín', 40.4587, -3.6771, 'Madrid'), ('Retiro', 40.4097, -3.6768, 'Madrid'), ('Moncloa-Aravaca', 40.4392, -3.7385, 'Madrid'),
  ('Arganzuela', 40.3986, -3.6977, 'Madrid'), ('Carabanchel', 40.3833, -3.7310, 'Madrid'), ('Usera', 40.3836, -3.7067, 'Madrid'),
  ('Vallecas', 40.3889, -3.6585, 'Madrid'), ('Hortaleza', 40.4722, -3.6417, 'Madrid'), ('Alcobendas', 40.5373, -3.6372, 'Madrid'),
  ('Las Rozas de Madrid', 40.4929, -3.8737, 'Madrid'), ('Pozuelo de Alarcón', 40.4350, -3.8137, 'Madrid'), ('Majadahonda', 40.4731, -3.8722, 'Madrid'),
  ('Boadilla del Monte', 40.4052, -3.8781, 'Madrid'), ('Alcorcón', 40.3457, -3.8243, 'Madrid'), ('Leganés', 40.3281, -3.7645, 'Madrid'),
  ('Getafe', 40.3057, -3.7329, 'Madrid'), ('Alcalá de Henares', 40.4818, -3.3644, 'Madrid'), ('Tetuán', 40.4600, -3.6980, 'Madrid'),
  ('Latina', 40.4030, -3.7450, 'Madrid'), ('Ciudad Lineal', 40.4450, -3.6500, 'Madrid'), ('Fuencarral-El Pardo', 40.4980, -3.7100, 'Madrid'),
  ('Moratalaz', 40.4080, -3.6440, 'Madrid'), ('San Blas-Canillejas', 40.4300, -3.6100, 'Madrid'), ('Barajas', 40.4730, -3.5800, 'Madrid'),
  ('Villaverde', 40.3460, -3.7000, 'Madrid'), ('Vicálvaro', 40.3990, -3.6080, 'Madrid'), ('Móstoles', 40.3223, -3.8650, 'Madrid'),
  ('Fuenlabrada', 40.2842, -3.7942, 'Madrid'), ('Torrejón de Ardoz', 40.4590, -3.4800, 'Madrid'), ('Parla', 40.2360, -3.7670, 'Madrid'),
  ('Coslada', 40.4260, -3.5610, 'Madrid'), ('San Sebastián de los Reyes', 40.5560, -3.6250, 'Madrid'), ('Rivas-Vaciamadrid', 40.3580, -3.5250, 'Madrid'),
  ('Tres Cantos', 40.6000, -3.7080, 'Madrid'), ('Collado Villalba', 40.6350, -4.0050, 'Madrid'), ('Valdemoro', 40.1900, -3.6740, 'Madrid'),
  ('Torrelodones', 40.5770, -3.9290, 'Madrid'), ('Arganda del Rey', 40.3010, -3.4380, 'Madrid'), ('Pinto', 40.2410, -3.6990, 'Madrid'),
  ('Aranjuez', 40.0330, -3.6030, 'Madrid'), ('Colmenar Viejo', 40.6590, -3.7670, 'Madrid'), ('Villaviciosa de Odón', 40.3560, -3.9000, 'Madrid'),
  ('Ciutat Vella, Barcelona', 41.3820, 2.1770, 'Barcelona'), ('Eixample, Barcelona', 41.3910, 2.1630, 'Barcelona'), ('Sants-Montjuïc, Barcelona', 41.3750, 2.1450, 'Barcelona'),
  ('Les Corts, Barcelona', 41.3850, 2.1290, 'Barcelona'), ('Sarrià-Sant Gervasi, Barcelona', 41.4010, 2.1300, 'Barcelona'), ('Gràcia, Barcelona', 41.4030, 2.1560, 'Barcelona'),
  ('Horta-Guinardó, Barcelona', 41.4180, 2.1680, 'Barcelona'), ('Nou Barris, Barcelona', 41.4400, 2.1770, 'Barcelona'), ('Sant Andreu, Barcelona', 41.4350, 2.1900, 'Barcelona'),
  ('Sant Martí, Barcelona', 41.4100, 2.2000, 'Barcelona'), ('L''Hospitalet, Barcelona', 41.3596, 2.0997, 'Barcelona'), ('Badalona, Barcelona', 41.4500, 2.2474, 'Barcelona'),
  ('Santa Coloma de Gramenet, Barcelona', 41.4515, 2.2081, 'Barcelona'), ('Sant Cugat, Barcelona', 41.4720, 2.0860, 'Barcelona'), ('Cornellà, Barcelona', 41.3550, 2.0700, 'Barcelona'),
  ('Esplugues, Barcelona', 41.3770, 2.0880, 'Barcelona'), ('El Prat, Barcelona', 41.3260, 2.0950, 'Barcelona'), ('Castelldefels, Barcelona', 41.2800, 1.9770, 'Barcelona'),
  ('Sabadell, Barcelona', 41.5463, 2.1086, 'Barcelona'), ('Terrassa, Barcelona', 41.5632, 2.0089, 'Barcelona'), ('Mataró, Barcelona', 41.5381, 2.4447, 'Barcelona'),
  ('Ciutat Vella, Valencia', 39.4750, -0.3760, 'Valencia'), ('Eixample (Ruzafa), Valencia', 39.4640, -0.3700, 'Valencia'), ('Extramurs, Valencia', 39.4700, -0.3880, 'Valencia'),
  ('Campanar, Valencia', 39.4840, -0.3980, 'Valencia'), ('La Saïdia, Valencia', 39.4860, -0.3790, 'Valencia'), ('Pla del Real, Valencia', 39.4800, -0.3620, 'Valencia'),
  ('L''Olivereta, Valencia', 39.4700, -0.4000, 'Valencia'), ('Patraix, Valencia', 39.4590, -0.3960, 'Valencia'), ('Jesús, Valencia', 39.4530, -0.3850, 'Valencia'),
  ('Quatre Carreres, Valencia', 39.4500, -0.3650, 'Valencia'), ('Poblats Marítims, Valencia', 39.4650, -0.3300, 'Valencia'), ('Camins al Grau, Valencia', 39.4650, -0.3500, 'Valencia'),
  ('Algirós, Valencia', 39.4750, -0.3500, 'Valencia'), ('Benimaclet, Valencia', 39.4860, -0.3590, 'Valencia'), ('Rascanya, Valencia', 39.4960, -0.3710, 'Valencia'),
  ('Benicalap, Valencia', 39.4970, -0.3960, 'Valencia'), ('Paterna, Valencia', 39.5030, -0.4400, 'Valencia'), ('Torrent, Valencia', 39.4370, -0.4650, 'Valencia'),
  ('Burjassot, Valencia', 39.5090, -0.4130, 'Valencia'), ('Mislata, Valencia', 39.4750, -0.4180, 'Valencia'), ('Casco Antiguo, Sevilla', 37.3910, -5.9930, 'Sevilla'),
  ('Triana, Sevilla', 37.3830, -6.0050, 'Sevilla'), ('Los Remedios, Sevilla', 37.3740, -6.0000, 'Sevilla'), ('Nervión, Sevilla', 37.3830, -5.9700, 'Sevilla'),
  ('Macarena, Sevilla', 37.4040, -5.9860, 'Sevilla'), ('Bellavista-La Palmera, Sevilla', 37.3470, -5.9800, 'Sevilla'), ('Sur, Sevilla', 37.3700, -5.9800, 'Sevilla'),
  ('Este-Alcosa, Sevilla', 37.4060, -5.9200, 'Sevilla'), ('Cerro-Amate, Sevilla', 37.3780, -5.9500, 'Sevilla'), ('Norte, Sevilla', 37.4200, -5.9750, 'Sevilla'),
  ('San Pablo-Santa Justa, Sevilla', 37.3940, -5.9600, 'Sevilla'), ('Dos Hermanas, Sevilla', 37.2830, -5.9200, 'Sevilla'), ('Mairena del Aljarafe, Sevilla', 37.3450, -6.0640, 'Sevilla'),
  ('Tomares, Sevilla', 37.3730, -6.0450, 'Sevilla'), ('Casco Histórico, Zaragoza', 41.6560, -0.8790, 'Zaragoza'), ('Centro, Zaragoza', 41.6480, -0.8820, 'Zaragoza'),
  ('Delicias, Zaragoza', 41.6450, -0.9100, 'Zaragoza'), ('Universidad, Zaragoza', 41.6400, -0.9000, 'Zaragoza'), ('San José, Zaragoza', 41.6400, -0.8650, 'Zaragoza'),
  ('Las Fuentes, Zaragoza', 41.6460, -0.8550, 'Zaragoza'), ('Actur, Zaragoza', 41.6700, -0.8900, 'Zaragoza'), ('El Rabal, Zaragoza', 41.6650, -0.8700, 'Zaragoza'),
  ('Torrero, Zaragoza', 41.6250, -0.8800, 'Zaragoza'), ('Oliver-Valdefierro, Zaragoza', 41.6400, -0.9300, 'Zaragoza'), ('Casablanca, Zaragoza', 41.6250, -0.9050, 'Zaragoza'),
  ('Miralbueno, Zaragoza', 41.6500, -0.9350, 'Zaragoza'), ('Centro, Málaga', 36.7200, -4.4200, 'Málaga'), ('Este, Málaga', 36.7230, -4.3900, 'Málaga'),
  ('Ciudad Jardín, Málaga', 36.7400, -4.4300, 'Málaga'), ('Bailén-Miraflores, Málaga', 36.7330, -4.4380, 'Málaga'), ('Palma-Palmilla, Málaga', 36.7450, -4.4400, 'Málaga'),
  ('Cruz de Humilladero, Málaga', 36.7150, -4.4450, 'Málaga'), ('Carretera de Cádiz, Málaga', 36.7000, -4.4500, 'Málaga'), ('Churriana, Málaga', 36.6680, -4.5050, 'Málaga'),
  ('Campanillas, Málaga', 36.7270, -4.5300, 'Málaga'), ('Puerto de la Torre, Málaga', 36.7400, -4.4800, 'Málaga'), ('Teatinos, Málaga', 36.7200, -4.4750, 'Málaga'),
  ('Torremolinos, Málaga', 36.6200, -4.5000, 'Málaga'), ('Benalmádena, Málaga', 36.5990, -4.5160, 'Málaga'), ('Rincón de la Victoria, Málaga', 36.7170, -4.2770, 'Málaga'),
  ('Centro, Murcia', 37.9850, -1.1300, 'Murcia'), ('El Carmen, Murcia', 37.9780, -1.1300, 'Murcia'), ('Santa María de Gracia, Murcia', 37.9980, -1.1350, 'Murcia'),
  ('Vistalegre, Murcia', 37.9950, -1.1180, 'Murcia'), ('Juan Carlos I, Murcia', 38.0060, -1.1400, 'Murcia'), ('Espinardo, Murcia', 38.0100, -1.1530, 'Murcia'),
  ('El Palmar, Murcia', 37.9400, -1.1600, 'Murcia'), ('Molina de Segura, Murcia', 38.0540, -1.2070, 'Murcia'), ('Centre, Palma', 39.5710, 2.6500, 'Palma'),
  ('Santa Catalina, Palma', 39.5720, 2.6370, 'Palma'), ('Son Armadans, Palma', 39.5700, 2.6250, 'Palma'), ('Nord, Palma', 39.5900, 2.6550, 'Palma'),
  ('Portixol, Palma', 39.5600, 2.6750, 'Palma'), ('Son Ferriol, Palma', 39.5900, 2.7200, 'Palma'), ('Platja de Palma, Palma', 39.5200, 2.7400, 'Palma'),
  ('Marratxí, Palma', 39.6230, 2.7470, 'Palma'), ('Vegueta-Triana, Las Palmas de Gran Canaria', 28.1020, -15.4140, 'Las Palmas de Gran Canaria'), ('Ciudad Jardín, Las Palmas de Gran Canaria', 28.1150, -15.4220, 'Las Palmas de Gran Canaria'),
  ('Isleta-Guanarteme, Las Palmas de Gran Canaria', 28.1400, -15.4300, 'Las Palmas de Gran Canaria'), ('Ciudad Alta, Las Palmas de Gran Canaria', 28.1050, -15.4370, 'Las Palmas de Gran Canaria'), ('Tamaraceite, Las Palmas de Gran Canaria', 28.0900, -15.4600, 'Las Palmas de Gran Canaria'),
  ('Telde, Las Palmas de Gran Canaria', 27.9950, -15.4170, 'Las Palmas de Gran Canaria'), ('Abando, Bilbao', 43.2630, -2.9350, 'Bilbao'), ('Casco Viejo, Bilbao', 43.2590, -2.9230, 'Bilbao'),
  ('Indautxu, Bilbao', 43.2610, -2.9440, 'Bilbao'), ('Deusto, Bilbao', 43.2710, -2.9470, 'Bilbao'), ('Uribarri, Bilbao', 43.2690, -2.9230, 'Bilbao'),
  ('Begoña, Bilbao', 43.2620, -2.9100, 'Bilbao'), ('Basurto-Zorroza, Bilbao', 43.2590, -2.9600, 'Bilbao'), ('Rekalde, Bilbao', 43.2500, -2.9400, 'Bilbao'),
  ('Ibaiondo, Bilbao', 43.2550, -2.9250, 'Bilbao'), ('Otxarkoaga, Bilbao', 43.2650, -2.9000, 'Bilbao'), ('Getxo, Bilbao', 43.3560, -3.0110, 'Bilbao'),
  ('Barakaldo, Bilbao', 43.2960, -2.9890, 'Bilbao'), ('Leioa, Bilbao', 43.3280, -2.9870, 'Bilbao'), ('Basauri, Bilbao', 43.2370, -2.8850, 'Bilbao'),
  ('Centro, Alicante', 38.3450, -0.4840, 'Alicante'), ('Benalúa, Alicante', 38.3410, -0.4950, 'Alicante'), ('Carolinas, Alicante', 38.3550, -0.4800, 'Alicante'),
  ('San Blas, Alicante', 38.3480, -0.5000, 'Alicante'), ('Florida-Babel, Alicante', 38.3340, -0.5050, 'Alicante'), ('Albufereta, Alicante', 38.3620, -0.4450, 'Alicante'),
  ('Playa de San Juan, Alicante', 38.3700, -0.4100, 'Alicante'), ('San Vicente del Raspeig, Alicante', 38.3960, -0.5260, 'Alicante'), ('Centro, Elche', 38.2670, -0.6980, 'Elche'),
  ('Altabix, Elche', 38.2710, -0.6880, 'Elche'), ('Carrús, Elche', 38.2780, -0.7050, 'Elche'), ('El Pla, Elche', 38.2600, -0.6880, 'Elche'),
  ('Sur, Elche', 38.2550, -0.7000, 'Elche'), ('Centro, Córdoba', 37.8850, -4.7790, 'Córdoba'), ('Judería, Córdoba', 37.8790, -4.7800, 'Córdoba'),
  ('Ciudad Jardín, Córdoba', 37.8840, -4.7950, 'Córdoba'), ('El Brillante, Córdoba', 37.9030, -4.7850, 'Córdoba'), ('Levante, Córdoba', 37.8920, -4.7650, 'Córdoba'),
  ('Fuensanta, Córdoba', 37.8810, -4.7650, 'Córdoba'), ('Poniente, Córdoba', 37.8800, -4.8050, 'Córdoba'), ('Campo de la Verdad, Córdoba', 37.8710, -4.7800, 'Córdoba'),
  ('Centro, Valladolid', 41.6520, -4.7250, 'Valladolid'), ('Delicias, Valladolid', 41.6390, -4.7090, 'Valladolid'), ('Parquesol, Valladolid', 41.6480, -4.7600, 'Valladolid'),
  ('La Rondilla, Valladolid', 41.6640, -4.7200, 'Valladolid'), ('Huerta del Rey, Valladolid', 41.6620, -4.7400, 'Valladolid'), ('Pajarillos, Valladolid', 41.6470, -4.7050, 'Valladolid'),
  ('Covaresa, Valladolid', 41.6100, -4.7350, 'Valladolid'), ('Arroyo de la Encomienda, Valladolid', 41.6230, -4.7930, 'Valladolid'), ('Centro, Vigo', 42.2370, -8.7200, 'Vigo'),
  ('Casco Vello, Vigo', 42.2390, -8.7270, 'Vigo'), ('Bouzas, Vigo', 42.2400, -8.7500, 'Vigo'), ('Teis, Vigo', 42.2550, -8.6950, 'Vigo'),
  ('Coia, Vigo', 42.2250, -8.7400, 'Vigo'), ('Navia, Vigo', 42.2200, -8.7600, 'Vigo'), ('Calvario, Vigo', 42.2250, -8.7100, 'Vigo'),
  ('Centro, Gijón', 43.5400, -5.6600, 'Gijón'), ('Cimadevilla, Gijón', 43.5450, -5.6650, 'Gijón'), ('La Arena, Gijón', 43.5370, -5.6500, 'Gijón'),
  ('El Llano, Gijón', 43.5300, -5.6650, 'Gijón'), ('Pumarín, Gijón', 43.5260, -5.6720, 'Gijón'), ('La Calzada, Gijón', 43.5450, -5.6950, 'Gijón'),
  ('Somió, Gijón', 43.5380, -5.6250, 'Gijón'), ('Ensanche, A Coruña', 43.3660, -8.4060, 'A Coruña'), ('Ciudad Vieja, A Coruña', 43.3700, -8.3960, 'A Coruña'),
  ('Monte Alto, A Coruña', 43.3770, -8.4050, 'A Coruña'), ('Riazor, A Coruña', 43.3640, -8.4170, 'A Coruña'), ('Os Mallos, A Coruña', 43.3540, -8.4150, 'A Coruña'),
  ('Matogrande, A Coruña', 43.3430, -8.4050, 'A Coruña'), ('Elviña, A Coruña', 43.3360, -8.4130, 'A Coruña'), ('Oleiros, A Coruña', 43.3330, -8.3150, 'A Coruña'),
  ('Centro, Granada', 37.1760, -3.5990, 'Granada'), ('Albaicín, Granada', 37.1810, -3.5930, 'Granada'), ('Realejo, Granada', 37.1720, -3.5930, 'Granada'),
  ('Zaidín, Granada', 37.1600, -3.5950, 'Granada'), ('Ronda, Granada', 37.1730, -3.6100, 'Granada'), ('Beiro, Granada', 37.1900, -3.6050, 'Granada'),
  ('Chana, Granada', 37.1880, -3.6250, 'Granada'), ('Norte, Granada', 37.2000, -3.6100, 'Granada'), ('Armilla, Granada', 37.1440, -3.6250, 'Granada'),
  ('Centro, Vitoria-Gasteiz', 42.8470, -2.6720, 'Vitoria-Gasteiz'), ('Casco Viejo, Vitoria-Gasteiz', 42.8500, -2.6720, 'Vitoria-Gasteiz'), ('Lakua, Vitoria-Gasteiz', 42.8650, -2.6850, 'Vitoria-Gasteiz'),
  ('Salburua, Vitoria-Gasteiz', 42.8550, -2.6350, 'Vitoria-Gasteiz'), ('Zabalgana, Vitoria-Gasteiz', 42.8450, -2.7100, 'Vitoria-Gasteiz'), ('Judimendi, Vitoria-Gasteiz', 42.8460, -2.6600, 'Vitoria-Gasteiz'),
  ('Mendizorrotza, Vitoria-Gasteiz', 42.8350, -2.6850, 'Vitoria-Gasteiz'), ('Centro, Oviedo', 43.3610, -5.8490, 'Oviedo'), ('Casco Antiguo, Oviedo', 43.3620, -5.8430, 'Oviedo'),
  ('La Florida, Oviedo', 43.3610, -5.8750, 'Oviedo'), ('Ventanielles, Oviedo', 43.3700, -5.8300, 'Oviedo'), ('Montecerrao, Oviedo', 43.3500, -5.8550, 'Oviedo'),
  ('La Corredoria, Oviedo', 43.3820, -5.8250, 'Oviedo'), ('Centro, Santa Cruz de Tenerife', 28.4680, -16.2500, 'Santa Cruz de Tenerife'), ('El Toscal, Santa Cruz de Tenerife', 28.4720, -16.2470, 'Santa Cruz de Tenerife'),
  ('La Salle, Santa Cruz de Tenerife', 28.4600, -16.2620, 'Santa Cruz de Tenerife'), ('Ofra, Santa Cruz de Tenerife', 28.4570, -16.2800, 'Santa Cruz de Tenerife'), ('La Laguna, Santa Cruz de Tenerife', 28.4874, -16.3159, 'Santa Cruz de Tenerife'),
  ('Casco Antiguo, Pamplona', 42.8180, -1.6430, 'Pamplona'), ('Ensanche, Pamplona', 42.8130, -1.6450, 'Pamplona'), ('San Juan, Pamplona', 42.8130, -1.6600, 'Pamplona'),
  ('Iturrama, Pamplona', 42.8050, -1.6550, 'Pamplona'), ('Milagrosa, Pamplona', 42.8030, -1.6400, 'Pamplona'), ('Rochapea, Pamplona', 42.8270, -1.6500, 'Pamplona'),
  ('Txantrea, Pamplona', 42.8260, -1.6300, 'Pamplona'), ('Mendillorri, Pamplona', 42.8130, -1.6100, 'Pamplona'), ('Barañáin, Pamplona', 42.8060, -1.6780, 'Pamplona'),
  ('Centro, Almería', 36.8400, -2.4650, 'Almería'), ('Zapillo, Almería', 36.8300, -2.4450, 'Almería'), ('Vega de Acá, Almería', 36.8350, -2.4400, 'Almería'),
  ('Los Ángeles, Almería', 36.8500, -2.4500, 'Almería'), ('Nueva Andalucía, Almería', 36.8420, -2.4300, 'Almería'), ('Centro, San Sebastián', 43.3180, -1.9840, 'San Sebastián'),
  ('Parte Vieja, San Sebastián', 43.3230, -1.9850, 'San Sebastián'), ('Gros, San Sebastián', 43.3230, -1.9730, 'San Sebastián'), ('Amara, San Sebastián', 43.3080, -1.9780, 'San Sebastián'),
  ('Antiguo, San Sebastián', 43.3110, -2.0050, 'San Sebastián'), ('Egia, San Sebastián', 43.3170, -1.9700, 'San Sebastián'), ('Altza, San Sebastián', 43.3170, -1.9300, 'San Sebastián'),
  ('Ibaeta, San Sebastián', 43.3030, -2.0130, 'San Sebastián'), ('Centro, Santander', 43.4620, -3.8090, 'Santander'), ('El Sardinero, Santander', 43.4740, -3.7900, 'Santander'),
  ('Cuatro Caminos, Santander', 43.4560, -3.8250, 'Santander'), ('Castilla-Hermida, Santander', 43.4530, -3.8150, 'Santander'), ('General Dávila, Santander', 43.4650, -3.8250, 'Santander'),
  ('Monte, Santander', 43.4800, -3.8150, 'Santander'), ('Peñacastillo, Santander', 43.4500, -3.8500, 'Santander'), ('Centro, Burgos', 42.3410, -3.7000, 'Burgos'),
  ('Gamonal, Burgos', 42.3510, -3.6700, 'Burgos'), ('San Pedro y San Felices, Burgos', 42.3440, -3.7150, 'Burgos'), ('Fuentecillas, Burgos', 42.3440, -3.7250, 'Burgos'),
  ('G-3, Burgos', 42.3580, -3.6830, 'Burgos'), ('Villímar, Burgos', 42.3600, -3.6650, 'Burgos'), ('San Agustín, Burgos', 42.3350, -3.6950, 'Burgos'),
  ('Centro, Salamanca', 40.9650, -5.6640, 'Salamanca'), ('Garrido, Salamanca', 40.9750, -5.6500, 'Salamanca'), ('El Rollo, Salamanca', 40.9560, -5.6670, 'Salamanca'),
  ('Pizarrales, Salamanca', 40.9700, -5.6800, 'Salamanca'), ('San José, Salamanca', 40.9800, -5.6750, 'Salamanca'), ('Prosperidad, Salamanca', 40.9750, -5.6620, 'Salamanca'),
  ('Santa Marta de Tormes, Salamanca', 40.9520, -5.6280, 'Salamanca'), ('Centro, Logroño', 42.4650, -2.4450, 'Logroño'), ('Casco Antiguo, Logroño', 42.4680, -2.4450, 'Logroño'),
  ('Yagüe, Logroño', 42.4580, -2.4650, 'Logroño'), ('Cascajos, Logroño', 42.4520, -2.4500, 'Logroño'), ('Lobete, Logroño', 42.4550, -2.4300, 'Logroño'),
  ('Valdegastea, Logroño', 42.4720, -2.4750, 'Logroño'), ('Casco Antiguo, Cádiz', 36.5310, -6.2960, 'Cádiz'), ('Extramuros, Cádiz', 36.5150, -6.2780, 'Cádiz'),
  ('San Fernando, Cádiz', 36.4660, -6.1980, 'Cádiz'), ('El Puerto de Santa María, Cádiz', 36.5940, -6.2330, 'Cádiz'), ('Chiclana, Cádiz', 36.4190, -6.1490, 'Cádiz'),
  ('Centro, Jerez de la Frontera', 36.6866, -6.1361, 'Jerez de la Frontera'), ('Norte, Jerez de la Frontera', 36.6986, -6.1361, 'Jerez de la Frontera'), ('Sur, Jerez de la Frontera', 36.6746, -6.1361, 'Jerez de la Frontera'),
  ('Este, Jerez de la Frontera', 36.6866, -6.1201, 'Jerez de la Frontera'), ('Oeste, Jerez de la Frontera', 36.6866, -6.1521, 'Jerez de la Frontera'), ('Centro, Huelva', 37.2580, -6.9500, 'Huelva'),
  ('Pescadería, Huelva', 37.2550, -6.9550, 'Huelva'), ('Isla Chica, Huelva', 37.2650, -6.9400, 'Huelva'), ('Los Rosales, Huelva', 37.2700, -6.9300, 'Huelva'),
  ('El Molino de la Vega, Huelva', 37.2730, -6.9350, 'Huelva'), ('La Orden, Huelva', 37.2770, -6.9300, 'Huelva'), ('Centro, Jaén', 37.7796, -3.7849, 'Jaén'),
  ('Norte, Jaén', 37.7916, -3.7849, 'Jaén'), ('Sur, Jaén', 37.7676, -3.7849, 'Jaén'), ('Este, Jaén', 37.7796, -3.7689, 'Jaén'),
  ('Oeste, Jaén', 37.7796, -3.8009, 'Jaén'), ('Centro, León', 42.5990, -5.5700, 'León'), ('Casco Antiguo, León', 42.6000, -5.5680, 'León'),
  ('Eras de Renueva, León', 42.6100, -5.5800, 'León'), ('El Ejido, León', 42.6020, -5.5550, 'León'), ('La Chantría, León', 42.6070, -5.5630, 'León'),
  ('San Andrés del Rabanedo, León', 42.6100, -5.6100, 'León'), ('Trobajo del Camino, León', 42.5950, -5.6000, 'León'), ('Centro, Badajoz', 38.8790, -6.9710, 'Badajoz'),
  ('Valdepasillas, Badajoz', 38.8650, -6.9750, 'Badajoz'), ('San Roque, Badajoz', 38.8760, -6.9500, 'Badajoz'), ('Margen derecha, Badajoz', 38.8930, -6.9800, 'Badajoz'),
  ('Centro, Cáceres', 39.4740, -6.3710, 'Cáceres'), ('Cánovas, Cáceres', 39.4700, -6.3770, 'Cáceres'), ('Nuevo Cáceres, Cáceres', 39.4610, -6.3750, 'Cáceres'),
  ('R-66, Cáceres', 39.4800, -6.3900, 'Cáceres'), ('Mejostilla, Cáceres', 39.4870, -6.3720, 'Cáceres'), ('Casco Histórico, Toledo', 39.8580, -4.0240, 'Toledo'),
  ('Santa Teresa, Toledo', 39.8670, -4.0300, 'Toledo'), ('Palomarejos, Toledo', 39.8650, -4.0400, 'Toledo'), ('Buenavista, Toledo', 39.8730, -4.0400, 'Toledo'),
  ('Santa María de Benquerencia, Toledo', 39.8640, -3.9750, 'Toledo'), ('Centro, Castellón de la Plana', 39.9860, -0.0510, 'Castellón de la Plana'), ('Norte, Castellón de la Plana', 39.9980, -0.0450, 'Castellón de la Plana'),
  ('Sur, Castellón de la Plana', 39.9750, -0.0450, 'Castellón de la Plana'), ('Oeste, Castellón de la Plana', 39.9850, -0.0650, 'Castellón de la Plana'), ('El Grao, Castellón de la Plana', 39.9720, 0.0130, 'Castellón de la Plana'),
  ('Part Alta, Tarragona', 41.1180, 1.2580, 'Tarragona'), ('Eixample, Tarragona', 41.1150, 1.2500, 'Tarragona'), ('El Serrallo, Tarragona', 41.1080, 1.2390, 'Tarragona'),
  ('Sant Pere i Sant Pau, Tarragona', 41.1330, 1.2550, 'Tarragona'), ('Bonavista, Tarragona', 41.1300, 1.2050, 'Tarragona'), ('Reus, Tarragona', 41.1561, 1.1069, 'Tarragona'),
  ('Salou, Tarragona', 41.0760, 1.1400, 'Tarragona'), ('Centre Històric, Lleida', 41.6170, 0.6260, 'Lleida'), ('Cappont, Lleida', 41.6080, 0.6230, 'Lleida'),
  ('Pardinyes, Lleida', 41.6250, 0.6350, 'Lleida'), ('Balàfia, Lleida', 41.6280, 0.6150, 'Lleida'), ('Universitat, Lleida', 41.6180, 0.6150, 'Lleida'),
  ('Barri Vell, Girona', 41.9870, 2.8250, 'Girona'), ('Eixample, Girona', 41.9790, 2.8170, 'Girona'), ('Sant Narcís, Girona', 41.9740, 2.8130, 'Girona'),
  ('Santa Eugènia, Girona', 41.9800, 2.8000, 'Girona'), ('Montilivi, Girona', 41.9700, 2.8250, 'Girona'), ('Pont Major, Girona', 42.0000, 2.8300, 'Girona'),
  ('Centro, Albacete', 38.9943, -1.8585, 'Albacete'), ('Norte, Albacete', 39.0063, -1.8585, 'Albacete'), ('Sur, Albacete', 38.9823, -1.8585, 'Albacete'),
  ('Este, Albacete', 38.9943, -1.8425, 'Albacete'), ('Oeste, Albacete', 38.9943, -1.8745, 'Albacete'), ('Centro, Ciudad Real', 38.9848, -3.9274, 'Ciudad Real'),
  ('Norte, Ciudad Real', 38.9968, -3.9274, 'Ciudad Real'), ('Sur, Ciudad Real', 38.9728, -3.9274, 'Ciudad Real'), ('Este, Ciudad Real', 38.9848, -3.9114, 'Ciudad Real'),
  ('Oeste, Ciudad Real', 38.9848, -3.9434, 'Ciudad Real'), ('Centro, Guadalajara', 40.6326, -3.1666, 'Guadalajara'), ('Norte, Guadalajara', 40.6446, -3.1666, 'Guadalajara'),
  ('Sur, Guadalajara', 40.6206, -3.1666, 'Guadalajara'), ('Este, Guadalajara', 40.6326, -3.1506, 'Guadalajara'), ('Oeste, Guadalajara', 40.6326, -3.1826, 'Guadalajara'),
  ('Centro, Cuenca', 40.0704, -2.1374, 'Cuenca'), ('Norte, Cuenca', 40.0824, -2.1374, 'Cuenca'), ('Sur, Cuenca', 40.0584, -2.1374, 'Cuenca'),
  ('Este, Cuenca', 40.0704, -2.1214, 'Cuenca'), ('Oeste, Cuenca', 40.0704, -2.1534, 'Cuenca'), ('Centro, Segovia', 40.9429, -4.1088, 'Segovia'),
  ('Norte, Segovia', 40.9549, -4.1088, 'Segovia'), ('Sur, Segovia', 40.9309, -4.1088, 'Segovia'), ('Este, Segovia', 40.9429, -4.0928, 'Segovia'),
  ('Oeste, Segovia', 40.9429, -4.1248, 'Segovia'), ('Centro, Ávila', 40.6566, -4.6818, 'Ávila'), ('Norte, Ávila', 40.6686, -4.6818, 'Ávila'),
  ('Sur, Ávila', 40.6446, -4.6818, 'Ávila'), ('Este, Ávila', 40.6566, -4.6658, 'Ávila'), ('Oeste, Ávila', 40.6566, -4.6978, 'Ávila'),
  ('Centro, Soria', 41.7636, -2.4649, 'Soria'), ('Norte, Soria', 41.7756, -2.4649, 'Soria'), ('Sur, Soria', 41.7516, -2.4649, 'Soria'),
  ('Este, Soria', 41.7636, -2.4489, 'Soria'), ('Oeste, Soria', 41.7636, -2.4809, 'Soria'), ('Centro, Zamora', 41.5035, -5.7446, 'Zamora'),
  ('Norte, Zamora', 41.5155, -5.7446, 'Zamora'), ('Sur, Zamora', 41.4915, -5.7446, 'Zamora'), ('Este, Zamora', 41.5035, -5.7286, 'Zamora'),
  ('Oeste, Zamora', 41.5035, -5.7606, 'Zamora'), ('Centro, Palencia', 42.0095, -4.5288, 'Palencia'), ('Norte, Palencia', 42.0215, -4.5288, 'Palencia'),
  ('Sur, Palencia', 41.9975, -4.5288, 'Palencia'), ('Este, Palencia', 42.0095, -4.5128, 'Palencia'), ('Oeste, Palencia', 42.0095, -4.5448, 'Palencia'),
  ('Centro, Lugo', 43.0097, -7.5568, 'Lugo'), ('Norte, Lugo', 43.0217, -7.5568, 'Lugo'), ('Sur, Lugo', 42.9977, -7.5568, 'Lugo'),
  ('Este, Lugo', 43.0097, -7.5408, 'Lugo'), ('Oeste, Lugo', 43.0097, -7.5728, 'Lugo'), ('Centro, Ourense', 42.3358, -7.8639, 'Ourense'),
  ('Norte, Ourense', 42.3478, -7.8639, 'Ourense'), ('Sur, Ourense', 42.3238, -7.8639, 'Ourense'), ('Este, Ourense', 42.3358, -7.8479, 'Ourense'),
  ('Oeste, Ourense', 42.3358, -7.8799, 'Ourense'), ('Centro, Pontevedra', 42.4310, -8.6444, 'Pontevedra'), ('Norte, Pontevedra', 42.4430, -8.6444, 'Pontevedra'),
  ('Sur, Pontevedra', 42.4190, -8.6444, 'Pontevedra'), ('Este, Pontevedra', 42.4310, -8.6284, 'Pontevedra'), ('Oeste, Pontevedra', 42.4310, -8.6604, 'Pontevedra'),
  ('Casco Histórico, Santiago de Compostela', 42.8800, -8.5440, 'Santiago de Compostela'), ('Ensanche, Santiago de Compostela', 42.8730, -8.5500, 'Santiago de Compostela'), ('Conxo, Santiago de Compostela', 42.8650, -8.5600, 'Santiago de Compostela'),
  ('Vite, Santiago de Compostela', 42.8850, -8.5300, 'Santiago de Compostela'), ('Sar, Santiago de Compostela', 42.8720, -8.5370, 'Santiago de Compostela'), ('Centro, Huesca', 42.1401, -0.4089, 'Huesca'),
  ('Norte, Huesca', 42.1521, -0.4089, 'Huesca'), ('Sur, Huesca', 42.1281, -0.4089, 'Huesca'), ('Este, Huesca', 42.1401, -0.3929, 'Huesca'),
  ('Oeste, Huesca', 42.1401, -0.4249, 'Huesca'), ('Centro, Teruel', 40.3456, -1.1065, 'Teruel'), ('Norte, Teruel', 40.3576, -1.1065, 'Teruel'),
  ('Sur, Teruel', 40.3336, -1.1065, 'Teruel'), ('Este, Teruel', 40.3456, -1.0905, 'Teruel'), ('Oeste, Teruel', 40.3456, -1.1225, 'Teruel'),
  ('Centro, Cartagena', 37.6010, -0.9840, 'Cartagena'), ('Ensanche, Cartagena', 37.6090, -0.9770, 'Cartagena'), ('Barrio Peral, Cartagena', 37.6170, -0.9930, 'Cartagena'),
  ('Los Dolores, Cartagena', 37.6250, -0.9750, 'Cartagena'), ('Centro, Marbella', 36.5100, -4.8850, 'Marbella'), ('Nueva Andalucía, Marbella', 36.4950, -4.9550, 'Marbella'),
  ('San Pedro Alcántara, Marbella', 36.4880, -4.9910, 'Marbella'), ('Las Chapas, Marbella', 36.5000, -4.7950, 'Marbella'), ('Centro, Algeciras', 36.1408, -5.4562, 'Algeciras'),
  ('Norte, Algeciras', 36.1528, -5.4562, 'Algeciras'), ('Sur, Algeciras', 36.1288, -5.4562, 'Algeciras'), ('Oeste, Algeciras', 36.1408, -5.4722, 'Algeciras'),
  ('Centro, Ceuta', 35.8890, -5.3160, 'Ceuta'), ('Hadú, Ceuta', 35.8850, -5.3300, 'Ceuta'), ('Príncipe, Ceuta', 35.8800, -5.3450, 'Ceuta'),
  ('Centro, Melilla', 35.2930, -2.9390, 'Melilla'), ('Real, Melilla', 35.2820, -2.9450, 'Melilla'), ('Cabrerizas, Melilla', 35.2970, -2.9550, 'Melilla')
on conflict (name) do update set lat = excluded.lat, lng = excluded.lng, ciudad = excluded.ciudad;

-- Las 20 de siempre son de Madrid
update public.zones set ciudad = 'Madrid' where ciudad is null;

-- ---------- 2. Aviso de grupo nuevo: familias de esa zona, en cualquier ciudad ----------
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
      select u.id from auth.users u left join zonas z on z.id = u.raw_user_meta_data->>'zona'
      where coalesce(u.raw_user_meta_data->>'zona_bd', z.nombre) = new.zona and coalesce(u.raw_user_meta_data->>'role', 'student') <> 'teacher' and u.id is distinct from new.creado_por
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



-- #####################################################################
-- ##  16-grupo-minimo-dos.sql
-- #####################################################################
-- 16 · Un grupo con una sola familia no tiene clases (7-dic-2026)
-- Ejecutar en Supabase → SQL Editor (lo hace Bruno). Se puede ejecutar más de una vez.
--
-- Se puede crear un grupo y estar dentro aunque seas el único alumno (chat, ajustes, invitar),
-- pero mientras no entre otra familia no se puede poner ninguna clase de grupo: para empezar ya,
-- se reserva una clase individual de la forma habitual.
-- La web ya no enseña ni deja añadir clases en esos grupos (grupo.html y panel.html);
-- esto lo comprueba también la base de datos, para que no se pueda saltar desde fuera de la web.

create or replace function public.grupo_con_dos()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.estado = 'extra'
     and (select count(*) from public.grupo_miembros m where m.grupo_id = new.grupo_id) < 2 then
    raise exception 'Hasta que no entre otra familia en el grupo no se pueden poner clases de grupo. Mientras, reserva una clase individual.';
  end if;
  return new;
end $$;

drop trigger if exists grupo_con_dos on public.grupo_sesiones;
create trigger grupo_con_dos before insert or update on public.grupo_sesiones
  for each row execute function public.grupo_con_dos();


-- #####################################################################
-- ##  17-medir.sql
-- #####################################################################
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


-- #####################################################################
-- ##  18-profes-no-se-escriben.sql
-- #####################################################################
-- ClasUno · 18 · Un profe no puede escribir a otro profe (también en la base de datos)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada. No borra nada.
--
-- Los chats de ClasUno son entre una familia (o un alumno) y un profe. Hasta ahora cualquier cuenta podía abrir un chat
-- con un profe aprobado, también otra cuenta de profe. Con esto:
--   · Una cuenta de profe ya no puede empezar un chat con otro profe.
--   · Si ya hubiera algún chat entre dos profes, se queda guardado (no se borra), pero ya no se pueden mandar mensajes en él.
-- Los chats que abre el profe con una familia que le ha pedido clase (función abrir_chat_familia) siguen igual.

-- ¿Es una cuenta de profe? (por su perfil o porque tiene ficha de profe, aunque esté pendiente)
create or replace function private.es_profe(uid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = uid and role = 'teacher')
      or exists (select 1 from public.teacher_profiles where user_id = uid);
$$;
revoke all on function private.es_profe(uuid) from public, anon;
grant execute on function private.es_profe(uuid) to authenticated; -- la necesitan las reglas de abajo (como private.es_admin)

-- Empezar un chat: tú eres quien escribe (student_id), el otro es un profe aprobado y tú no eres profe
drop policy if exists "conv_abrir" on public.conversations;
create policy "conv_abrir" on public.conversations for insert to authenticated with check (
  student_id = (select auth.uid())
  and exists (select 1 from public.teacher_profiles t where t.user_id = teacher_id and t.status = 'approved')
  and not private.es_profe((select auth.uid())));

-- Mandar un mensaje: además de estar en el chat, el lado de la familia no puede ser un profe
drop policy if exists "msj_enviar" on public.messages;
create policy "msj_enviar" on public.messages for insert to authenticated with check (
  sender_id = (select auth.uid())
  and exists (select 1 from public.conversations c
              where c.id = conversation_id
                and (select auth.uid()) in (c.student_id, c.teacher_id)
                and not private.es_profe(c.student_id)));

-- Para comprobarlo: cuántos chats hay ahora entre dos profes (se quedan guardados, pero sin poder escribir)
-- select count(*) from public.conversations c where private.es_profe(c.student_id);


-- #####################################################################
-- ##  19-profes-no-se-piden-clases.sql
-- #####################################################################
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


-- #####################################################################
-- ##  20-profes-sin-grupos-de-alumno.sql
-- #####################################################################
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


-- #####################################################################
-- ##  21-donde-es-la-clase.sql
-- #####################################################################
-- ClasUno · 21 · Dónde sería la clase (se guarda con cada solicitud)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada. No borra nada.
--
-- Al pedir clase, la familia elige el día, la hora, si es en persona u online y dónde sería
-- («En casa del alumno: calle…», «En casa del profe», «Otro sitio: …» u «Online…»). Esto añade la columna para guardarlo.
-- Solo lo ven la familia y el profe de esa clase (las reglas RLS de public.clases no cambian).
-- Mientras no se ejecute, la web pide la clase igual sin este dato (el sitio va de todas formas en el mensaje del chat).

alter table public.clases add column if not exists lugar text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'clases_lugar_largo') then
    alter table public.clases add constraint clases_lugar_largo check (lugar is null or char_length(lugar) <= 200);
  end if;
end $$;

-- Para comprobarlo: las últimas solicitudes con su sitio
-- select empieza, modalidad, lugar, estado from public.clases order by creada desc limit 10;


-- #####################################################################
-- ##  22-cambio-de-clase-propuesto.sql
-- #####################################################################
-- ClasUno · 22 · El profe propone otro día, hora o sitio para una solicitud, y la familia lo acepta o no
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada. No borra nada.
--
-- Cuando a un profe no le viene bien la clase que le piden, en Solicitudes pulsa «Proponer otra hora»:
-- elige el día, la hora, si es en persona u online y dónde, y le llega a la familia (en su Inicio y en el chat).
--   · Si la familia acepta, la clase queda aceptada con lo que propuso el profe.
--   · Si no le viene bien, la solicitud se cancela (y, si usó un cupón, se le devuelve como siempre).
-- La propuesta se guarda en la misma clase (columnas propuesta_*), que solo ven la familia y el profe (RLS de public.clases).
-- Solo se puede proponer y responder con las dos funciones de abajo; nadie puede escribir esas columnas a mano.
-- Necesita 21-donde-es-la-clase.sql (la columna «lugar»); por si acaso, aquí también se crea si falta.

-- ---------- 1. Columnas de la propuesta ----------
alter table public.clases add column if not exists lugar text;
alter table public.clases add column if not exists propuesta_empieza timestamptz;
alter table public.clases add column if not exists propuesta_modalidad text;
alter table public.clases add column if not exists propuesta_lugar text;
alter table public.clases add column if not exists propuesta_nota text;
alter table public.clases add column if not exists propuesta_en timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'clases_propuesta_ok') then
    alter table public.clases add constraint clases_propuesta_ok check (
      (propuesta_modalidad is null or propuesta_modalidad in ('presencial', 'online'))
      and (propuesta_lugar is null or char_length(propuesta_lugar) <= 200)
      and (propuesta_nota is null or char_length(propuesta_nota) <= 500));
  end if;
end $$;

-- ---------- 2. Las columnas de la propuesta solo las tocan las funciones de abajo ----------
create or replace function private.clases_propuesta_guarda() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('clasuno.propuesta', true) = '1', false) then return new; end if;
  if tg_op = 'INSERT' then
    new.propuesta_empieza := null; new.propuesta_modalidad := null; new.propuesta_lugar := null; new.propuesta_nota := null; new.propuesta_en := null;
  else
    new.propuesta_empieza := old.propuesta_empieza; new.propuesta_modalidad := old.propuesta_modalidad; new.propuesta_lugar := old.propuesta_lugar;
    new.propuesta_nota := old.propuesta_nota; new.propuesta_en := old.propuesta_en;
  end if;
  return new;
end $$;
drop trigger if exists clases_propuesta_guarda on public.clases;
create trigger clases_propuesta_guarda before insert or update on public.clases for each row execute function private.clases_propuesta_guarda();

-- ---------- 3. Al aceptar el cambio, la modalidad puede cambiar (antes no se podía tocar nunca) ----------
-- Igual que en 6-solicitudes.sql, salvo que dentro de responder_propuesta_clase sí cambia.
create or replace function public.clases_modalidad()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare m text;
begin
  if tg_op = 'UPDATE' and not coalesce(current_setting('clasuno.propuesta', true) = '1', false) then new.modalidad := old.modalidad; return new; end if;
  select modality into m from public.teacher_profiles where user_id = new.teacher_id;
  if new.modalidad is null and m in ('presencial', 'online') then new.modalidad := m; end if;
  if new.modalidad is not null and m in ('presencial', 'online') and new.modalidad <> m then
    raise exception 'Este profe solo da clases %', case m when 'online' then 'online' else 'en persona' end;
  end if;
  return new;
end $$;
drop trigger if exists clases_modalidad on public.clases;
create trigger clases_modalidad before insert or update on public.clases for each row execute function public.clases_modalidad();

-- ---------- 4. clases_calcular: la de 14-primera-clase.sql, y además la familia puede dejarla «aceptada» al aceptar el cambio del profe ----------
create or replace function public.clases_calcular()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare base numeric; hechas int; pc text; pd smallint; servidor boolean := auth.uid() is null or coalesce(current_setting('clasuno.cierre', true) = '1', false);
  propuesta boolean := coalesce(current_setting('clasuno.propuesta', true) = '1', false);
begin
  if tg_op = 'INSERT' then
    select price_per_hour, primera_clase, primera_descuento into base, pc, pd from public.teacher_profiles
      where user_id = new.teacher_id and lower(status::text) in ('approved', 'aprobado', 'publicado', 'active', 'activo');
    if base is null then raise exception 'Ese profe no está disponible'; end if;
    if new.teacher_id = new.familia_id then raise exception 'No puedes reservarte una clase a ti mismo'; end if;
    new.primera := null;
    if new.tipo = 'prueba' then
      if exists (select 1 from public.clases c where c.teacher_id = new.teacher_id and c.familia_id = new.familia_id and c.estado not in ('cancelada', 'rechazada')) then
        raise exception 'Ya tienes clases con este profe: la primera clase es solo para empezar. Pide una clase suelta.';
      end if;
      -- Sin clase de prueba: es una clase suelta normal
      if pc = 'normal' then new.tipo := 'suelta'; else new.primera := coalesce(pc, 'prueba'); new.minutos := 60; end if;
    end if;
    new.precio := round(base * new.minutos / 60.0 * case new.tipo when 'bono' then 9.5 when 'grupo' then 0.58 else 1 end
      * case new.primera when 'gratis' then 0 when 'descuento' then (100 - pd) / 100.0 else 1 end, 2);
    select count(*) into hechas from public.clases where teacher_id = new.teacher_id and familia_id = new.familia_id and estado = 'hecha';
    new.comision := case when hechas < 5 then 15 when hechas < 20 then 10 else 5 end;
    new.estado := 'pedida'; new.llegada := null; new.terminada := null; new.cerrada_sola := false;
    return new;
  end if;

  -- Al cambiar una clase solo se puede tocar el estado y la hora
  new.teacher_id := old.teacher_id; new.familia_id := old.familia_id; new.tipo := old.tipo; new.primera := old.primera;
  new.precio := old.precio; new.comision := old.comision; new.minutos := old.minutos; new.creada := old.creada;
  if auth.uid() = old.familia_id and new.estado not in (old.estado, 'cancelada') and not propuesta then raise exception 'La familia solo puede cancelar'; end if;

  -- Una clase hecha ya no cambia (es la que se cobra y la que baja la comisión)
  if old.estado = 'hecha' and new.estado <> 'hecha' and not servidor then raise exception 'Esa clase ya está hecha y no se puede cambiar'; end if;

  -- «He llegado»: solo el profe, con la clase aceptada y desde media hora antes. La hora la pone la base de datos.
  if new.llegada is not null and old.llegada is null then
    if not servidor and auth.uid() <> old.teacher_id then raise exception 'Solo el profe puede marcar que ha llegado'; end if;
    if old.estado <> 'aceptada' then raise exception 'Esa clase no está aceptada'; end if;
    if now() < old.empieza - interval '30 minutes' then raise exception 'Todavía es pronto: puedes marcarlo desde media hora antes'; end if;
    new.llegada := now();
  else
    new.llegada := old.llegada;
  end if;

  -- «Clase terminada»: solo el profe (o el cierre automático), con la clase aceptada y ya empezada
  if new.estado = 'hecha' and old.estado <> 'hecha' then
    if not servidor and auth.uid() <> old.teacher_id then raise exception 'Solo el profe puede marcar la clase como hecha'; end if;
    if old.estado <> 'aceptada' then raise exception 'Solo se puede dar por hecha una clase aceptada'; end if;
    if now() < old.empieza then raise exception 'La clase todavía no ha empezado'; end if;
    new.terminada := now();
    new.cerrada_sola := coalesce(current_setting('clasuno.cierre', true) = '1', false);
  else
    new.terminada := old.terminada; new.cerrada_sola := old.cerrada_sola;
  end if;
  return new;
end $$;
drop trigger if exists clases_calcular on public.clases;
create trigger clases_calcular before insert or update on public.clases for each row execute function public.clases_calcular();

-- ---------- 5. El profe propone el cambio ----------
create or replace function public.proponer_cambio_clase(p_clase uuid, p_empieza timestamptz, p_modalidad text default null, p_lugar text default null, p_nota text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare c record; m text;
begin
  if auth.uid() is null then raise exception 'Hace falta iniciar sesión'; end if;
  select * into c from public.clases where id = p_clase for update;
  if not found or c.teacher_id <> auth.uid() then raise exception 'Esa solicitud no es tuya'; end if;
  if c.estado <> 'pedida' then raise exception 'Esa solicitud ya está respondida'; end if;
  if p_empieza is null or p_empieza < now() + interval '1 hour' then raise exception 'Elige un día y una hora que aún no hayan pasado'; end if;
  if p_empieza > now() + interval '90 days' then raise exception 'Propón una fecha de los próximos tres meses'; end if;
  if p_modalidad is not null and p_modalidad not in ('presencial', 'online') then raise exception 'La clase es en persona u online'; end if;
  select modality into m from public.teacher_profiles where user_id = c.teacher_id;
  if p_modalidad is not null and m in ('presencial', 'online') and p_modalidad <> m then
    raise exception 'Solo das clases %', case m when 'online' then 'online' else 'en persona' end;
  end if;
  perform set_config('clasuno.propuesta', '1', true);
  update public.clases set
    propuesta_empieza = p_empieza,
    propuesta_modalidad = coalesce(p_modalidad, c.modalidad),
    propuesta_lugar = nullif(left(btrim(coalesce(p_lugar, '')), 200), ''),
    propuesta_nota = nullif(left(btrim(coalesce(p_nota, '')), 500), ''),
    propuesta_en = now()
  where id = p_clase;
  perform set_config('clasuno.propuesta', '', true);
end $$;
revoke all on function public.proponer_cambio_clase(uuid, timestamptz, text, text, text) from public, anon;
grant execute on function public.proponer_cambio_clase(uuid, timestamptz, text, text, text) to authenticated;

-- ---------- 6. La familia lo acepta (queda aceptada con lo nuevo) o no (se cancela) ----------
create or replace function public.responder_propuesta_clase(p_clase uuid, p_acepta boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare c record;
begin
  if auth.uid() is null then raise exception 'Hace falta iniciar sesión'; end if;
  select * into c from public.clases where id = p_clase for update;
  if not found or c.familia_id <> auth.uid() then raise exception 'Esa clase no es tuya'; end if;
  if c.estado <> 'pedida' or c.propuesta_en is null then raise exception 'Ese cambio ya no está pendiente'; end if;
  if p_acepta then
    if c.propuesta_empieza < now() then raise exception 'Esa hora ya ha pasado: pídele otra al profe por el chat'; end if;
    perform set_config('clasuno.propuesta', '1', true);
    update public.clases set
      empieza = c.propuesta_empieza,
      modalidad = coalesce(c.propuesta_modalidad, c.modalidad),
      lugar = case when coalesce(c.propuesta_modalidad, c.modalidad) = 'online' then 'Online, por videollamada en ClasUno' else coalesce(c.propuesta_lugar, c.lugar) end,
      estado = 'aceptada',
      propuesta_empieza = null, propuesta_modalidad = null, propuesta_lugar = null, propuesta_nota = null, propuesta_en = null
    where id = p_clase;
    perform set_config('clasuno.propuesta', '', true);
  else
    update public.clases set estado = 'cancelada' where id = p_clase;
  end if;
end $$;
revoke all on function public.responder_propuesta_clase(uuid, boolean) from public, anon;
grant execute on function public.responder_propuesta_clase(uuid, boolean) to authenticated;

-- Comprobar (opcional): deben salir las 5 columnas nuevas
-- select column_name from information_schema.columns where table_schema = 'public' and table_name = 'clases' and column_name like 'propuesta%';


-- #####################################################################
-- ##  23-marcadores-calendario.sql
-- #####################################################################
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


-- #####################################################################
-- ##  24-asignatura-de-cada-clase.sql
-- #####################################################################
-- ClasUno · 24 · La asignatura de cada clase (para pedir al mismo profe clases de varias asignaturas)
-- Se pega entero en Supabase → SQL Editor → Run. Se puede volver a ejecutar sin romper nada. No borra nada.
--
-- Si el profe da más de una asignatura, la familia elige de cuál es cada clase al pedirla
-- (por ejemplo, Matemáticas el martes y, aparte, Inglés el jueves). Esto añade la columna para guardarlo.
-- Las clases que ya existen se quedan sin asignatura (la web las enseña como siempre).
-- Solo lo ven la familia y el profe de esa clase (las reglas RLS de public.clases no cambian).
-- Mientras no se ejecute, la web pide la clase igual sin este dato (la asignatura va de todas formas en el mensaje del chat).

alter table public.clases add column if not exists asignatura text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'clases_asignatura_largo') then
    alter table public.clases add constraint clases_asignatura_largo check (asignatura is null or char_length(asignatura) <= 60);
  end if;
end $$;

-- Para comprobarlo: las últimas solicitudes con su asignatura
-- select empieza, asignatura, modalidad, estado from public.clases order by creada desc limit 10;


-- #####################################################################
-- ##  25-grupos-cuando-os-viene-bien.sql
-- #####################################################################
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


-- #####################################################################
-- ##  26-arreglos-revision.sql
-- #####################################################################
-- ClasUno · 26 · Arreglos de la revisión del 22-dic-2026 (seguridad y fallos que la web no puede arreglar sola)
-- Se pega entero en Supabase → SQL Editor → Run, DESPUÉS de los SQL 11 a 25. Se puede volver a ejecutar sin romper nada. No borra nada.
--
--   1. Una clase cancelada o rechazada no puede volver a «aceptada», ni aceptarse una hora que ya ha pasado, y nadie cambia
--      por su cuenta la hora, el sitio, el alumno o la asignatura de una clase ya pedida (para eso está «Proponer otra hora»).
--   2. Permisos de lectura y escritura que les faltaban a las tablas de cupones, marcadores y correos enviados.
--   3. Tus profes en pausa: la familia sigue viendo su nombre y su foto en sus clases y mensajes.
--   4. Un profe en pausa que cambia sus estudios también vuelve a revisión.
--   5. Grupos: dos familias a la vez no pueden pasarse de plazas, quien ya está dentro puede volver a abrir la invitación,
--      el código de invitación no se puede leer desde fuera y solo un profe con ficha revisada publica grupos.

do $$ begin
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'clases' and column_name in ('lugar', 'asignatura', 'propuesta_en')) < 3 then
    raise exception 'Antes hay que ejecutar los SQL 21, 22 y 24';
  end if;
end $$;

-- ---------- 1. Cambios de estado de una clase ----------
create or replace function private.clases_cambio_valido() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- El cierre automático, el equipo desde Supabase y las funciones de «Proponer otra hora» llevan sus propias comprobaciones
  if auth.uid() is null or coalesce(current_setting('clasuno.cierre', true) = '1', false) or coalesce(current_setting('clasuno.propuesta', true) = '1', false) then return new; end if;
  if new.estado is distinct from old.estado then
    if old.estado in ('cancelada', 'rechazada') then raise exception 'Esa clase ya no está pendiente'; end if;
    if new.estado in ('aceptada', 'rechazada') and old.estado <> 'pedida' then raise exception 'Esa solicitud ya está respondida'; end if;
    if new.estado = 'aceptada' and old.empieza < now() then raise exception 'Esa hora ya ha pasado: propón otra a la familia'; end if;
  end if;
  new.empieza := old.empieza; new.lugar := old.lugar; new.alumno := old.alumno; new.asignatura := old.asignatura;
  return new;
end $$;
-- El nombre va delante de «clases_calcular»: los disparadores se ejecutan por orden alfabético
drop trigger if exists clases_a_cambio_valido on public.clases;
create trigger clases_a_cambio_valido before update on public.clases for each row execute function private.clases_cambio_valido();

-- ---------- 2. Permisos (las reglas RLS de cada tabla siguen mandando: cada uno solo ve lo suyo) ----------
do $$ begin
  if to_regclass('public.cupones') is not null then grant select on public.cupones to authenticated; end if;
  if to_regclass('public.invitaciones') is not null then grant select on public.invitaciones to authenticated; end if;
  if to_regclass('public.marcadores') is not null then grant select, insert, update, delete on public.marcadores to authenticated; end if;
  if to_regclass('public.correos_enviados') is not null then grant select on public.correos_enviados to authenticated; end if;
end $$;

-- ---------- 3. Los profes con los que tienes clases, chat o grupo, aunque no estén publicados ----------
create or replace function public.mis_profes()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'nombre', trim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), 'avatar', p.avatar_url)), '[]'::jsonb)
  from public.profiles p
  where auth.uid() is not null and p.id in (
    select c.teacher_id from public.clases c where c.familia_id = auth.uid()
    union select v.teacher_id from public.conversations v where v.student_id = auth.uid()
    union select g.teacher_id from public.grupos g join public.grupo_miembros m on m.grupo_id = g.id where m.familia_id = auth.uid() and g.teacher_id is not null);
$$;
revoke all on function public.mis_profes() from public, anon;
grant execute on function public.mis_profes() to authenticated;

-- ---------- 4. Cambiar los estudios con la ficha en pausa también la manda a revisión ----------
create or replace function private.proteger_profe() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if private.es_admin() or coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' or session_user = 'postgres' then
    new.updated_at := now(); return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.verified := false; new.certificado := false; new.classes_count := 0; new.positive_reviews := 0;
  else
    new.verified := old.verified; new.certificado := old.certificado; new.classes_count := old.classes_count; new.positive_reviews := old.positive_reviews;
    new.status := case when old.status in ('approved', 'paused') and (new.degree is distinct from old.degree or new.center is distinct from old.center) then 'pending'
                       when new.status = 'paused' and old.status = 'approved' then 'paused'
                       when new.status = 'approved' and old.status = 'paused' then 'approved'
                       else old.status end;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- ---------- 5. Grupos ----------
create or replace function public.grupo_con_sitio()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare n int;
begin
  -- Quien ya está dentro no ocupa otra plaza (vuelve a abrir la invitación)
  if exists (select 1 from public.grupo_miembros where grupo_id = new.grupo_id and familia_id = new.familia_id) then return new; end if;
  -- «for update»: si dos familias entran a la vez en la última plaza, la segunda espera y ve el grupo ya completo
  select plazas into n from public.grupos where id = new.grupo_id for update;
  if (select count(*) from public.grupo_miembros where grupo_id = new.grupo_id) >= n then raise exception 'El grupo está completo'; end if;
  return new;
end $$;

-- En una base montada con 0-base-clasuno.sql el disparador llamaba a otra función con el mismo nombre (private): que use esta
drop trigger if exists grupo_con_sitio on public.grupo_miembros;
create trigger grupo_con_sitio before insert on public.grupo_miembros for each row execute function public.grupo_con_sitio();

-- El código de invitación no se puede leer de la tabla: solo lo dan las funciones, a quien ya está dentro o tiene el enlace.
do $$ declare cols text; begin
  select string_agg(quote_ident(column_name), ', ') into cols from information_schema.columns where table_schema = 'public' and table_name = 'grupos' and column_name <> 'codigo';
  revoke select on public.grupos from anon, authenticated;
  execute format('grant select (%s) on public.grupos to anon, authenticated', cols);
end $$;

-- Solo un profe con la ficha revisada publica grupos (la web ya lo hace así; esto lo comprueba también la base de datos)
drop policy if exists "grupos_profe" on public.grupos;
create policy "grupos_profe" on public.grupos for all to authenticated using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()) and exists (select 1 from public.teacher_profiles t where t.user_id = (select auth.uid()) and t.status::text in ('approved', 'paused')));

-- Comprobar (opcional):
-- select public.mis_profes();   → [] desde el editor
-- select tgname from pg_trigger where tgrelid = 'public.clases'::regclass and not tgisinternal order by 1;   → sale clases_a_cambio_valido


-- #####################################################################
-- ##  27-borrar-mi-cuenta.sql
-- #####################################################################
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
