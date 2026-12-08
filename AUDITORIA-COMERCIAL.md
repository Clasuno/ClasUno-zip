# Auditoría comercial y de conversión (8-dic-2026)

Segunda ronda de mejoras, centrada en que entren más familias y profes, se registren y pidan clases. Recorrido hecho como una familia y como un profe que llegan por primera vez, en el ordenador y en el móvil, con `?probar=1` (la web como estará abierta).

Se trabaja por fases y cada fase se comprueba antes de seguir. **Reglas de siempre:** no se quita ninguna página ni función, no se cambian el modelo de negocio ni las promesas comerciales por nuestra cuenta, no se toca la estructura de datos y la app nativa tiene que seguir funcionando.

---

## 1. Antes de nada: contradicciones entre lo que dice la web y lo que funciona

**Las tienes que decidir tú.** Hasta que digas algo, no he cambiado ninguna de estas promesas.

| # | Lo que dice la web | Lo que pasa de verdad | Propuesta |
|---|---|---|---|
| 1 | Todo lo hecho desde el 2-dic (diseño negro, km, auditoría…) | **clasuno.com sigue con la web del 2-dic**: Netlify no está conectado a GitHub | Bruno: conectar Netlify (lo primero de «Para Bruno») |
| 2 | «El corrector de deberes y el plan de estudio **ya funcionan**» (portada, preguntas, lanzamiento) | El plan sí. El corrector **no corrige fotos reales** hasta que Bruno ponga la clave de Claude: enseña hojas de ejemplo y lo avisa | Activar la IA cuanto antes: es la mejor puerta de entrada. Mientras tanto, la web ya avisa al usarlo |
| 3 | «El profe graba 30 s y ClasUno lo convierte en un resumen… en el idioma de la familia» | Sin la clave de Claude, el informe por voz se reparte por frases. La traducción solo está en la demo de la portada | Igual que el 2 |
| 4 | «**Comprobado en persona**» y «Conocemos a cada profe **en persona**» (portada, buscador, fichas) | Se le conoce por **videollamada** | Decidir: dejarlo («en persona» = una persona, no un robot) o cambiarlo a «Comprobado por el equipo» o «Comprobado por videollamada» |
| 5 | «Certificado de delitos sexuales, **obligatorio** para dar clase a menores» y «se revisa **cada año**» | En el alta sale como «opcional ahora» y el equipo puede publicar sin él. No se guarda la fecha | Decidir si se publica a alguien sin certificado (y entonces que solo dé clase a adultos) |
| 6 | «Si el que falta es el profe, te devolvemos todo **y le penalizamos**» (`como-se-paga.html`) | No hay ninguna penalización definida. `COMPETENCIA.md` propone justo lo contrario para fichar profes: «sin multas» | Decidir cuál de las dos |
| 7 | Grupos: «En cuanto seáis dos **os proponemos profe y hora**» | No hay ninguna herramienta para asignar profe a un grupo creado por familias: habría que hacerlo a mano en Supabase | Una pestaña «Grupos sin profe» en `admin.html` (necesita un SQL nuevo para Bruno) |
| 8 | Pagos: cobro a las 48 h, devoluciones, cancelaciones, bonos, cupones | **No se cobra nada todavía** (falta Stripe). Es normal antes de abrir, pero todo eso tiene que funcionar el 3-ene | Stripe, como ya dice `PENDIENTE.md`. La web no dice si las clases del bono caducan: decidirlo antes |
| 9 | «Primera clase a prueba, gratis o con descuento» | La web lo enseña, pero **no se guarda** hasta que Bruno ejecute `14-primera-clase.sql`: todos los profes salen «a prueba» | Bruno: SQL 14 |
| 10 | Ranking del barrio, cupones de 5 €, pizarras guardadas | Hechos en la web, sin el SQL 12 y 13 no funcionan (por eso sale un error 404 en la consola de algunas páginas) | Bruno: SQL 12 y 13 |
| 11 | «Ayuda entre clases» | Marcado como «Próximamente». **Está bien**: no promete nada | Nada |
| 12 | Precio de los grupos: la web dice que cada alumno paga el **70 %** con 2, el **58 %** con 3 y el **50 %** con 4 (`grupos.html`, portada, ficha) | La base de datos cobra **siempre el 58 %**, sea el grupo de 2, 3 o 4 (`precio … when 'grupo' then 0.58`). Con 2 alumnos cobraría menos de lo anunciado y con 4, más. Además, la ficha redondea a euros enteros (10 € en vez de 10,44 €) | Corregir la fórmula del SQL para que dependa del número de alumnos (un SQL nuevo para Bruno) y que la ficha enseñe los céntimos. La portada ya los enseña |

Detalle de cada función en el apartado 4.

---

## 2. Recorrido A · una familia

| Pregunta | Ahora | Dónde se puede perder |
|---|---|---|
| ¿Entiende qué es ClasUno? | **Sí.** Titular claro, buscador en la primera pantalla y presentación corta | — |
| ¿Encuentra profes? | **Sí**, en un clic desde la portada | Si en su zona no hay profes, solo ve «Avisarme». Antes de abrir habrá pocos |
| ¿Entiende cómo funciona? | **Sí**: 4 pasos en la portada | — |
| ¿Confía en los profes? | **En parte.** Se ve «Comprobado», pero en la ficha no se explica **qué** se ha comprobado de ese profe | Fase 3: la lista de comprobaciones de cada profe en su ficha |
| ¿Entiende los precios? | **En parte.** «Sin cuotas, solo pagas la clase» está claro, pero en la portada no hay ni un precio de ejemplo | Fase 3 |
| ¿Sabe cuánto va a pagar? | **Sí**, en la ficha: precio, gastos 0 €, total | — |
| ¿Entiende cómo reservar? | **En parte.** Elige tipo, hueco y pide. Pero **no se dice qué pasa después**: que el profe tiene que aceptar, cuándo se cobra, cómo se queda el sitio | Fase 2: «Qué pasa después» junto al botón de pedir |
| ¿El registro es sencillo? | **Bastante**: una pantalla. Son 9 campos (tipo, nombre, apellidos, correo, contraseña, ciudad, barrio, hijo y curso) | No dice para qué sirve la cuenta. Si se cierra la pestaña, se pierde todo. El enlace para profes es una línea pequeña |
| ¿Hay obstáculos? | Antes de abrir no se puede reservar (sale «Avisadme»). Es lo previsto | — |

## 3. Recorrido B · un profe

| Pregunta | Ahora | Dónde se puede perder |
|---|---|---|
| ¿Entiende las ventajas? | **Sí**: perfil gratis, alumnos del barrio, cobro a las 48 h | — |
| ¿Sabe cuánto cuesta? | **En parte.** La comisión está en la letra pequeña de la calculadora | Fase 1: las condiciones, juntas y en claro |
| ¿Entiende la comisión? | **En parte**, igual que arriba | Lo mismo |
| ¿Sabe lo de fundador? | **No en «Dar clases»**: solo en la portada y en el alta. Es su mejor argumento ahora mismo | Fase 1 |
| ¿Le resulta atractivo el perfil? | **Sí**: vista previa en directo mientras rellena | — |
| ¿El alta es sencilla? | **Sí**: 7 pasos con nombre, borrador que se guarda solo, «Seguir sin foto» | «Dar clases» dice 10 minutos y el alta 5 |
| ¿Sabe cómo conseguir alumnos? | **Solo dentro del panel** (enlace propio, cartel con QR) | Fase 1: contarlo antes de darse de alta |
| ¿Sabe cómo cobrará? | **Sí**: 48 h después de cada clase, en su cuenta | Depende de Stripe |
| ¿Percibe valor? | **Sí**: informes en 30 s, sala online, plan de estudio de sus alumnos | La calculadora no tiene en cuenta el 5 % de fundador ni compara con otras webs (fase 2) |

---

## 4. Estado real de cada función (8-dic-2026)

**Terminadas y funcionando** (con Supabase, ya en marcha):
- Buscador con filtros, plano, km, ciudades y «Con tus palabras».
- Fichas de profe, favoritos, chat, solicitudes (aceptar o proponer otra hora).
- Alta de profe con borrador, verificación por correo y `admin.html`.
- Cuentas de familia, alumno adulto y Kids.
- Grupos: tablón, crear, unirse, privado con enlace, chat, calendario.
- Mi panel de familia y de profe, reseñas, exámenes, notas, estadísticas, «Avísame cuando tenga hueco».
- Plan de estudio, juegos de Uno, sala de clase online.
- Lista de espera, cuenta atrás y enlace y cartel de cada profe.

**Hechas, pendientes de configuración (Bruno):**
- Corrector de deberes, informe por voz y lectura de notas: falta `ANTHROPIC_API_KEY`.
- Correos (Brevo): falta el SMTP, las plantillas, el SQL 11 y la función `correos`.
- Invitaciones y cupones: falta el SQL 12.
- Ranking del barrio y pizarras guardadas: falta el SQL 13.
- Primera clase que elige cada profe: falta el SQL 14.
- Toda España: falta el SQL 15; sin él, un profe de fuera de los barrios de Madrid de siempre no puede guardar su ficha.
- Grupos de una sola familia: falta el SQL 16.
- Netlify conectado a GitHub (y con él, los datos para Google de cada ficha).
- Admins y direcciones de Authentication.

**Parcialmente disponibles:**
- Grupos creados por familias: se crean y se llenan, pero no hay forma de ponerles profe desde la web.
- Certificado para menores: se pide, pero no es obligatorio en la práctica ni se renueva.
- Verificación de profes: por correo y a mano. El sistema tipo Uber está aparcado.

**Todavía no hechas:**
- **Pagos (Stripe Connect)**: cobros, devoluciones, bonos, comisión, cupones y la comisión de fundador.
- Ayuda entre clases (sale como «Próximamente»).
- Servidor TURN para la sala online en redes cerradas.
- Analítica (no hay ninguna; la política de cookies dice que, si se añade, se pedirá permiso).

---

## 5. Plan por fases

| Fase | Qué |
|---|---|
| **1 · Conversión y registros** | Crear cuenta: para qué sirve, alta de profe bien separada y lo escrito se guarda si se sale. «Dar clases»: condiciones claras con fundador y cómo se consiguen alumnos. Tiempos de alta iguales en toda la web. |
| 2 · Captación | Corrector, plan de estudio y juegos como puerta de entrada; buscador; ficha del profe con «qué pasa después» de pedir; calculadora del profe con fundador y comparativa |
| 3 · Confianza | Comprobaciones de cada profe en su ficha, precios de ejemplo, pagos, cancelaciones y contacto explicados sin letra pequeña |
| 4 · Retención | Mi panel (qué tengo pendiente), invitaciones, grupos explicados como alternativa a la academia |
| 5 · SEO y analítica | Páginas por ciudad y asignatura con datos reales, títulos, enlaces internos y medición de conversiones |
| 6 · Pruebas | Recorridos completos con las cuentas de prueba |

---

## Fase 1 · Hecho (8-dic-2026): conversión y registros
- **Crear cuenta dice para qué sirve:** pedir clases y escribir a profes, el informe de cada clase, el plan de estudio y, antes del 3 de enero, «reservas antes que nadie». Archivo: `entrar.html`.
- **Profe o familia, sin confusión:** en «Crear cuenta», una tarjeta «¿Das clases?» lleva al alta de profe. Antes era un enlace pequeño en una frase.
- **Crear cuenta no pierde lo escrito:** si la familia cierra la página a medias, al volver recupera nombre, correo, ciudad, barrio e hijos con su curso, durante 7 días. La contraseña nunca se guarda. Hay un botón «Empezar de cero», y al crear la cuenta o entrar se borra.
- **Dar clases, con todas las condiciones juntas:** «Lo que cuesta, sin letra pequeña»: perfil gratis, tu precio, la comisión que baja, el cobro a las 48 h, la primera clase como quieras y sin permanencia. Hasta la apertura sale además la banda de **profe fundador** (5 % hasta el 30-jun-2027), que antes no aparecía en esta página.
- **Dar clases explica cómo llegan los alumnos:** el buscador y el plano de su zona, los grupos, su enlace y su cartel, las solicitudes, el informe dictado y la clase online. Antes solo se veía dentro del panel.
- **El mismo tiempo de alta en toda la web:** «unos 5 minutos», igual que en el alta (antes, en unos sitios 5 y en otros 10).
- **Portada, «Busco profe»:** hasta el 3 de enero dice la ventaja real de la cuenta (reservar antes que nadie) y que buscar no necesita cuenta.
- **Comprobado:** en el ordenador y en el móvil, sin errores en la consola. El borrador de «Crear cuenta» se ha probado guardando, recargando y con «Empezar de cero».

**No se ha tocado:** ninguna promesa de la tabla del apartado 1, ni los campos obligatorios de crear cuenta (el curso de cada hijo y los apellidos siguen siendo obligatorios: es decisión vuestra).

## Fase 2 · Hecho (8-dic-2026): captación
- **Tarjetas del buscador, para comparar de un vistazo:** además de foto, precio, zona y km, modalidad, primera clase, reseñas y sello de comprobado, ahora dicen **qué asignaturas y cursos da** y **qué días tiene hueco** («Huecos: lun · mié · jue», sacado de su horario real). Archivo: `assets/comun.js` (`U.tarjetaProfe`), así que sale igual en el buscador, en la portada y en el panel.
- **Ficha del profe, «Qué pasa después de pedir»:** tres pasos junto al botón: el profe acepta o propone otra hora; dónde es la clase (el sitio por mensaje, o «Entrar a la clase» si es online); y el resumen al acabar. Enlaza a precios, pagos y cancelaciones. Se adapta a si el profe da clase en persona, online o las dos. Archivo: `profe.html`.
- **Corrector de deberes, «Y ahora»:** al terminar de corregir, además de «Ver profes» (ya estaba), salen el plan de estudio hasta el examen (gratis y sin cuenta), la cuenta de la familia (qué aporta, sin prometer que guarda las correcciones, porque no lo hace) y, si la hoja es de Primaria, los juegos de Uno de ese curso. Sin ventanas emergentes. Con sesión, lleva a su plan del panel. Archivo: `assets/deberes.js`.
- **Plan de estudio de la portada:** debajo, qué añade la cuenta (exámenes apuntados, el plan que se va marcando, «Hoy toca…» y las clases de su profe dentro del plan). Con sesión, lleva a su plan.
- **Calculadora de «Dar clases»:**
  - Hasta la apertura, un interruptor **«Soy profe fundador»** (5 % desde la primera clase).
  - **Lo que le llega de cada clase** a su precio: 15,30 / 16,20 / 17,10 € en una clase de 18 €.
  - **Lo que se queda ClasUno** al mes, en euros, de lo que pagan sus familias.
  - No se compara con otras webs por su nombre (lo pide `COMPETENCIA.md`: antes, que lo revise el gestor).
- **Comprobado:** buscador, ficha, corrector (con la hoja de ejemplo), plan y calculadora, sin errores en la consola.

**Queda para más adelante:** guardar las correcciones del corrector en la cuenta. Hoy las fotos y los resultados no se guardan (lo promete la web: «se corrigen y se borran»); guardarlos necesitaría una tabla nueva en Supabase y cambiar ese texto. Decisión vuestra.

## Fase 3 · Hecho (8-dic-2026): confianza
- **Ficha del profe, «Lo que ha comprobado ClasUno»:** videollamada con el equipo, DNI visto en la llamada, titulación revisada (la suya, con su nombre) y el certificado de delitos sexuales.
  - Cada punto sale solo si de verdad está hecho: sale si el equipo ha aprobado al profe (`verified`) o ha marcado «Certificado visto» (`certificado`).
  - Si el certificado falta, se dice: «todavía no lo hemos revisado».
  - Debajo: no guardamos su DNI ni copias, y un enlace a cómo comprobamos a cada profe.
  - Archivo: `profe.html`.
- **Reseñas, dicho con exactitud:** «solo pueden opinar familias que han terminado una clase con este profe, una vez cada una» (ficha y ayuda). Antes decía «clase pagada», pero todavía no se cobra nada y una primera clase gratis también se puede valorar; la base de datos pide que la clase esté terminada.
- **Ayuda, «Tu dinero y tus clases»:** seis puntos:
  - sin cuotas;
  - nada se cobra hasta que el profe acepta;
  - la primera clase, como la elige cada profe;
  - cancelaciones;
  - por qué el profe cobra aquí;
  - te contesta el equipo, no un robot.
  - Avisa de que los pagos se activan el día que abrimos. Archivo: `ayuda.html` (`#dinero`).
- **Precios de la portada con un ejemplo:** con un profe de 18 €/h, lo que paga la familia en clase individual y en grupos de 2, 3 y 4 (las mismas cuentas que la ficha), sin gastos de gestión ni cuota, con enlaces al recibo y a los grupos.
- **Comprobado:** ficha, ayuda y portada, sin errores en la consola.

**No se ha tocado (espera vuestra decisión, apartado 1):**
- «Comprobado en persona»;
- el «le penalizamos» de `como-se-paga.html` (en la ayuda nueva no se repite);
- que el certificado se revise cada año.

## Fase 4 · Hecho (8-dic-2026): retención y crecimiento
- **Mi panel:** revisado. El inicio de la familia y el del profe ya enseñan lo pendiente y el siguiente paso (clases de hoy, exámenes, informes, «Por responder», lista para completar el perfil, tarjeta para difundir). **No se ha cambiado.**
- **Grupos, «Como una academia, pero de 4 como mucho»:** comparación con lo habitual en una academia (sin nombres de nadie) y los cuatro pasos de la vida de un grupo: creas o te unes, lo pasas por WhatsApp, entra otra familia (el precio baja y os avisamos; hasta que seáis dos no se cobra) y clase cada semana. Solo cuenta lo que ya funciona. Archivo: `grupos.html` (`#academia`).
- **Recomendar al profe:** al valorar a un profe con 4 o 5 estrellas en Mi panel, sale «¿Conoces a otra familia a la que le vendría bien…?» con un botón para pasarle su ficha por WhatsApp (con el enlace de invitar de la familia). Archivo: `panel.html`.
- **«Pasar la ficha a otra familia»** en la ficha de cada profe: abre la hoja de compartir del móvil o copia el enlace. Si quien la pasa es una familia con cuenta, va con su código de invitar. Archivo: `profe.html`.
- **Precios de la portada con céntimos** (12,60 €, 10,44 €, 9 €), como la escalera de `grupos.html`. Al revisarlo apareció la contradicción 12 (apartado 1).
- **Comprobado:** grupos (ordenador y móvil), portada y ficha (el botón copia el enlace correcto), sin errores en la consola. El bloque de recomendar de Mi panel no se ha podido ver en pantalla porque hace falta entrar con una cuenta; el código se ha comprobado sin errores.

**No se ha tocado:** «os proponemos profe y hora» de los grupos (contradicción 7), ni los cupones, que dependen del SQL 12 y 13 (contradicción 10): el bloque de recomendar no promete ningún cupón.


## Fase 5 · Hecho (8-dic-2026): SEO y medición
**Medición propia, sin cookies.** Elegida en lugar de Google Analytics porque no necesita aviso de cookies ni manda datos a Google, y cuenta a todo el mundo (con GA4, solo a quien acepta). Se puede añadir GA4 más adelante, con su aviso de cookies.
- Qué guarda: el evento, la página, un dato corto y si es desde la app. **No guarda** quién: ni cuenta, ni correo, ni IP, ni cookies. Se borra a los 13 meses.
- No cuenta al equipo (`?probar=1` o cuenta @clasuno.com), ni a quien tiene activado «No rastrear», ni en `localhost` (salvo con `?medir=1`).
- **Falta que Bruno ejecute `supabase/17-medir.sql`.** Hasta entonces la web lo intenta una vez al día por navegador (un 404 en la consola) y no mide nada.
- Las cifras salen en `admin.html` → pestaña **Medición**: totales por periodo, desde la app, embudos (búsquedas sin resultados, ficha → «Pedir clase» → solicitud, altas empezadas → terminadas), páginas más vistas y lo que más se repite (de dónde llegan, qué se busca, qué fichas se ven).
- Eventos (código en `web/assets/supa.js` → `medir` y `web/assets/comun.js`):

| Evento | Cuándo | Dato |
|---|---|---|
| `visita` | cada página abierta | de dónde llega: `utm_source`, invitación, ficha pasada por el profe o la web de origen (solo su nombre) |
| `clic_buscar` | un enlace o el buscador de la portada que lleva al buscador | el texto del botón |
| `busqueda` / `sin_resultados` | cada búsqueda distinta, cuando se queda quieta 1,5 s | asignatura, barrio o ciudad, curso y modalidad (nunca lo escrito) |
| `ver_perfil` | se abre una ficha | el id del profe (en admin sale su nombre) |
| `pedir_clase` / `solicitud` | se pulsa «Pedir clase» / la solicitud llega a la base de datos | el tipo de clase |
| `registro_inicio` / `registro_fin` | se empieza a rellenar / se crea una cuenta de familia | familia, alumno o kids |
| `alta_profe_inicio` / `alta_profe_fin` | lo mismo en el alta de profe | si falta confirmar el correo |
| `corrector` | cada corrección | asignatura y si fue corrección de verdad o la hoja de ejemplo |
| `herramienta` | la primera vez que se toca el plan de estudio, los juegos o la calculadora del profe | cuál |
| `invitar` | WhatsApp, copiar o compartir: cupones, grupos, pasar una ficha, recomendar tras valorar, el profe difundiendo su ficha | por dónde |

**SEO:**
- **Buscador:** el título, la descripción y el enlace canónico cambian con la asignatura y el sitio («Profes de Matemáticas en Chamberí · ClasUno»). Si no hay ningún profe, se pide a Google que no la indexe (`noindex`), para no tener páginas vacías en Google. Archivo: `buscar.html`.
- **Ficha del profe:** a Google y a las vistas previas ya les pone el título, la descripción, el canónico y los datos estructurados la función de Netlify `netlify/edge-functions/ficha-profe.js` (cuando Netlify esté conectado). La página hace lo mismo en el navegador si no vienen puestos, y los perfiles de ejemplo y los que ya no están publicados llevan `noindex`. Archivo: `profe.html`.
- **Sitemap:** fechas al día. **No** se han añadido páginas por ciudad y asignatura: hoy casi no hay profes publicados y serían páginas vacías, que Google castiga. Cuando haya profes en una ciudad, se añaden al `sitemap.xml` las de `buscar.html?asig=…&ciudad=…` con resultados.
- **Aviso legal:** el apartado de cookies explica la medición (`legal.html#cookies`).

**Para que Google lo vea hace falta:** que Bruno conecte Netlify (la web publicada sigue siendo la del 2-dic) y dar de alta clasuno.com en **Google Search Console** (verificar el dominio con un registro TXT en el DNS y enviar `https://clasuno.com/sitemap.xml`).

**Comprobado:** con un interceptor en el navegador, cada evento sale con su dato (búsqueda, sin resultados, alta empezada, calculadora, plan de estudio, corrector, clic al buscador); con `?probar=1` no se manda nada; la llamada a Supabase llega bien y da 404 solo porque falta el SQL 17. Títulos, descripción, canónico y `noindex` del buscador y de la ficha, sin errores en la consola. La pestaña «Medición» de admin no se ha podido ver en pantalla (hace falta entrar como equipo y el SQL 17); el código se ha comprobado sin errores.


## Fase 6 · Hecho (8-dic-2026): pruebas
Hechas en local (`localhost:8130`), con la web como la ve una persona de fuera antes de abrir (sin `?probar=1`).

| Prueba | Resultado |
|---|---|
| Enlaces de las 20 páginas: que existan la página y el apartado (`#…`) al que apuntan | ✅ Todos bien (los de `panel.html#…` y `grupo.html#…` son vistas que abre la propia página) |
| Errores y archivos que faltan al cargar las 13 páginas públicas | ✅ Ninguno |
| Familia sin cuenta, en móvil: buscador → tarjeta → ficha → «Ver cuándo reservar» → «Avisadme» → «Crear mi cuenta» | ✅ Funciona. **Arreglado:** «Crear mi cuenta» de la ficha no volvía a la ficha después del alta; ahora sí (`volver=`) |
| Profe, en móvil: «Dar clases» → alta, los 7 pasos con datos de prueba (sin enviar) | ✅ Funciona y avisa de lo que falta en cada paso. **Arreglado:** el paso del precio no decía nada de profe fundador (5 %) antes de abrir, al contrario que «Dar clases»; y el grupo de 3 salía redondeado (10 € en vez de 10,44 €) |
| Herramientas gratis sin cuenta (corrector, plan de estudio, juegos) | ✅ Sin muro de registro |
| Móvil (375 px) en 12 páginas: que nada se salga de ancho | ✅ Ninguna página se sale de ancho |
| Tema claro: grupos (academia), ficha («Lo que ha comprobado ClasUno»), precios de la portada, condiciones de «Dar clases» | ✅ Se lee bien |
| Medición: cada evento con su dato; nada del equipo; la llamada a Supabase llega bien | ✅ (da 404 hasta que Bruno ejecute el SQL 17) |
| SEO: título, descripción, canónico y `noindex` del buscador y la ficha | ✅ |
| **Con la cuenta de familia de prueba:** valorar a un profe en Mi panel (simulando solo en el navegador el guardado de la reseña, porque la cuenta no tiene clases terminadas) | ✅ Con 5 estrellas sale «¿Conoces a otra familia…?» con el WhatsApp ya escrito y el enlace de invitar de la familia; con 3 no sale. Cupones abre bien |
| **Pestaña «Medición» de admin** | ⏳ Sin probar en pantalla: hace falta una cuenta con `is_admin` y el SQL 17. El código se ha comprobado sin errores |

No se puede probar en local: lo que depende de Netlify (la web publicada), de los SQL 11 a 17, de la clave de Anthropic (corrector de verdad), de Brevo (correos) y de Stripe (pagos).

---

## Resumen final del proyecto (8-dic-2026)

### Mejoras hechas
- **Conversión y registros (fase 1):** «Crear cuenta» dice para qué sirve, guarda lo escrito una semana (sin la contraseña) y lleva al alta de profe; «Dar clases» junta las condiciones (con profe fundador) y explica cómo llegan alumnos.
- **Captación (fase 2):** tarjetas del buscador comparables (asignaturas, cursos, días con hueco), «Qué pasa después de pedir» en la ficha, «Y ahora» al acabar el corrector, calculadora del profe con fundador y lo que llega de cada clase.
- **Confianza (fase 3):** «Lo que ha comprobado ClasUno» en cada ficha (solo lo comprobado), «Tu dinero y tus clases» en Ayuda, precios de ejemplo en la portada y reseñas explicadas con exactitud.
- **Retención y crecimiento (fase 4):** grupos frente a la academia, «Pasar la ficha a otra familia», recomendar al profe tras valorarlo con 4 o 5 estrellas.
- **SEO y medición (fase 5):** medición propia sin cookies con 14 eventos y su pestaña en admin; títulos y descripciones por asignatura y sitio; `noindex` en búsquedas vacías y fichas de ejemplo.
- **Pruebas (fase 6):** tres arreglos (volver a la ficha tras el alta, profe fundador y céntimos en el alta de profe).

### Problemas encontrados que necesitan vuestra decisión
Las **12 contradicciones** del apartado 1. Las más importantes:
1. **«Comprobado en persona»**, cuando la comprobación es una videollamada (4).
2. **Certificado para menores:** «obligatorio» y «se revisa cada año» frente a «opcional ahora» en el alta (5).
3. **«Le penalizamos»** al profe que falta, sin penalización definida (6).
4. **«Os proponemos profe y hora»** en los grupos que crean las familias, sin herramienta para hacerlo (7).
5. **Precio de los grupos:** la web anuncia 70 / 58 / 50 % y la base de datos cobra siempre el 58 % (12).

### Tareas que necesitan acción fuera del código (Bruno)
1. **Conectar Netlify** a GitHub. Es lo más urgente: clasuno.com sigue con la web del 2-dic y no tiene nada de esto.
2. Supabase, SQL Editor: `11-correos`, `12-invitaciones-cupones`, `13-ranking-pizarras`, `14-primera-clase`, `15-ciudades`, `16-grupo-minimo-dos` y **`17-medir`**.
3. `ANTHROPIC_API_KEY` en los *Secrets* (corrector de verdad, informe por voz).
4. Brevo (correos), URL de Authentication y acceso de admin.
5. **Google Search Console:** verificar clasuno.com y enviar el sitemap.
6. Antes del 3-ene: **Stripe** (pagos), sin el que no se puede abrir.
