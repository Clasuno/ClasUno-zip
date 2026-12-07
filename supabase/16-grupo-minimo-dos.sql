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
