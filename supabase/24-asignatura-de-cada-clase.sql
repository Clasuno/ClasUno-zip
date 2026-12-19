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
