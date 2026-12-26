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
