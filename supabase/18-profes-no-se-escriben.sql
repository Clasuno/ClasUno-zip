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
