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
