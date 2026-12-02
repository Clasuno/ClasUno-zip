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
