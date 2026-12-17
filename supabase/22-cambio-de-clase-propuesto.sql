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
