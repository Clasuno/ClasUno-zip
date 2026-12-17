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
