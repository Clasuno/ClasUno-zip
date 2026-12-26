# Product

<!-- impeccable:product-schema 1 -->

Documento de producto para el diseño (lo usa `/impeccable`). El detalle completo está en `LEEME.md`, el diseño y las piezas comunes en `DISENO.md`, y lo pendiente en `PENDIENTE.md`.

## Platform

web

(La app de iPhone y Android es la misma web dentro de Capacitor: `app/`, con lo propio del móvil en `web/assets/nativo.js`.)

## Users

Dos usuarios con el mismo peso (confirmado el 19-dic-2026); cada página piensa primero en quien la usa:

- **Familias de Madrid** con hijos en el colegio o el instituto (también ClasUno Kids para los pequeños). Buscan profe cerca de casa o online, reservan y siguen cómo va su hijo. Muchas veces desde el móvil y con poco tiempo. No son técnicas.
- **Profes particulares** que dan clase en Madrid (en persona, online o las dos). Se dan de alta, ponen su precio y sus horarios, aceptan solicitudes, preparan clases y escriben informes. Muchos vienen de otras plataformas o de anuncios (Wallapop, carteles) y desconfían de cuotas y comisiones altas.
- **Alumnos**: usan el corrector de deberes, el plan de estudio, los juegos y los grupos de estudio.
- **El equipo** (cuentas `@clasuno.com`): aprueba profes y gestiona la lista de espera en `admin.html`.

## Product Purpose

Juntar a familias y profes particulares de Madrid, cobrar solo cuando hay clase y que la familia sepa en todo momento cómo va su hijo. Éxito: profes comprobados en cada barrio, familias que repiten con el mismo profe dentro de ClasUno y profes que ganan más que en otras plataformas.

## Positioning

Lo que debe verse primero (elegido el 19-dic-2026):

1. **Sin cuotas.** Buscar, escribir y tener perfil es gratis para todos. Solo hay comisión cuando hay clase, y baja con cada pareja profe–familia: 15 % (clases 1–5), 10 % (6–20), 5 % (21+). Sin permanencias ni cobros por sorpresa, al contrario que la competencia (`COMPETENCIA.md`).
2. **Sabes cómo va tu hijo.** Informe después de cada clase (bien / cuesta / siguiente), plan de estudio día a día hasta el examen, exámenes que ve el profe y avisos a la familia.
3. **Herramientas gratis para todas las familias.** Corrector de deberes con IA (Claude), plan de estudio y juegos, aunque no reserven clase.

## Operating Context

- Lanzamiento: altas de profes abiertas desde el 2-dic-2026; acceso anticipado para familias con cuenta el 3-ene-2027; apertura al público el 6-ene-2027. Las fechas están solo en `LANZA` (`web/assets/supa.js`). Hasta entonces, reservar, escribir y entrar en grupos sale como «Avisadme» y lista de espera.
- **Profe fundador**: publicado el día de la apertura → comisión del 5 % hasta el 30-jun-2027, sello «Fundador» y primero en su barrio.
- Recorrido de la familia: buscar (filtros, plano, por barrio) → ficha del profe → solicitud con día, hora, en persona u online y dónde → chat → clase → informe. El profe puede proponer otra hora.
- Recorrido del profe: alta → videollamada con el equipo → aprobado y publicado → solicitudes, calendario, alumnos, informes e ingresos en `panel.html`.
- Se usa mucho desde el móvil (barra de abajo y hoja «Más») y también en el ordenador.

## Capabilities and Constraints

- Web estática en `web/` (HTML, CSS y JS sin framework ni paso de compilación) + Supabase (datos, cuentas, RLS, funciones). Se publica en Netlify (`https://clasuno.com/`).
- Funciones: buscador con filtros, plano y comparar hasta 3 profes; ficha del profe con reserva y huecos; chat con aviso para no compartir contactos antes de la primera clase; grupos de estudio de 2–4 alumnos del mismo barrio y curso (con chat); panel de familia y de profe (inicio, calendario con marcadores, mensajes, solicitudes, informes, ingresos, cupones); corrector de deberes; plan de estudio; juegos; ClasUno Kids; tema claro (por defecto) y oscuro.
- Confianza: videollamada con cada profe y certificado negativo de delitos sexuales para dar clase a menores. No se guarda el DNI.
- Primera clase como la elige el profe (a prueba, con descuento, gratis o sin prueba). (El bono de 10 está retirado de momento.) Cancelación gratis hasta 24 h antes.
- **Sin decidir o sin hacer:** pagos (Stripe Connect, aún no montado); datos de la empresa en `legal.html`; parte del asistente con IA es todavía reglas en el navegador (`assets/ia.js`).
- Los datos de ejemplo solo valen en `localhost` o con `?demo=1`; en la web publicada salen marcados como ejemplo.

## Brand Commitments

- Nombre: **ClasUno**. Iconos del logo en `marca/` y `web/assets/marca/`. Verde de marca (`--butano`) y rojo tomate solo para avisos y el punto del logo.
- Tono (confirmado el 19-dic-2026): **cercano y corto**. De tú, frases cortas, español sencillo, sin tecnicismos. Poco texto: el usuario pidió quitar texto en toda la web.
- Futurista en lo que hace, no en la decoración: que no parezca «hecho con IA» (nada de chispas ✨, brillos ni degradados de relleno).

## Evidence on Hand

- Comparativa con la competencia y sus quejas: `COMPETENCIA.md`. Auditoría comercial: `AUDITORIA-COMERCIAL.md`.
- Datos de ejemplo (profes, familias, clases): `web/assets/datos.js`. Ejemplos del corrector: `web/assets/ejemplos/`.
- Cuentas de prueba reales (profe, profe 2 y familia), en `CLAUDE.md`.
- **No hay** todavía reseñas, testimonios, cifras de uso ni prensa reales: no inventarlos. Tampoco redes sociales enlazadas.

## Product Principles

1. **Cero sorpresas con el dinero.** Cada precio, comisión y condición se ve antes de pagar; nada se renueva solo.
2. **La familia nunca está a ciegas.** Después de cada clase sabe qué se ha hecho y qué sigue.
3. **Lo gratis es de verdad gratis.** Las herramientas para familias funcionan sin reservar ni pagar.
4. **Dos usuarios, mismo cuidado.** Lo que se mejora para la familia no puede empeorar la vida del profe, y al revés.
5. **Menos texto.** Si se puede decir con menos palabras o con un icono claro, se hace.
