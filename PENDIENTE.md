# ClasUno · Qué está hecho y qué falta

Actualizado el 26-dic-2026. Fechas clave: **altas de profes el miércoles 2 de diciembre a las 12:00** · **familias con cuenta reservan desde el domingo 3 de enero** · **abrimos a todos el miércoles 6 de enero de 2027**.

Supabase: los SQL del 1 al 27 están ejecutados (el 9 y el 10, el 1 de diciembre; del 11 al 27, el 26 de diciembre). Comprobado: la lista de espera y las cifras funcionan, y las funciones del equipo solo las puede usar un admin. La función `corregir-deberes` está desplegada, pero sin clave de Claude.

---

## Para Bruno
Bruno hace Supabase (SQL, funciones, *Secrets*, Authentication), Netlify y los demás deploys (ver `CLAUDE.md` → «Reparto»). Lo suyo pendiente, con el detalle más abajo:
- [x] ✅ 26-dic-2026. **SQL del 11 al 27, todos de una vez** (26-dic-2026): `supabase/todo-junto-11-a-27.sql` → SQL Editor → pegar entero → Run. Lo ejecutó el otro socio: los sueltos ya no hay que pegarlos. Los 17 pasos salieron «Hecho» y se comprobó desde fuera (447 zonas, tablas y columnas nuevas, y nada privado a la vista). Al terminar sale una tabla con los 17 pasos: todos «Hecho». Ensayado en una base de datos de prueba montada con los SQL 0 a 10 (dos veces seguidas, con cuentas ya creadas, ficha en Valencia, clase, chat y borrar cuenta). Comprobado ese día en la base de verdad: de los que se pueden ver desde fuera, no estaba ninguno. Si se cambia algún SQL suelto, volver a generarlo con `bash supabase/juntar.sh`.
- [ ] **Lo primero: Netlify no se actualiza solo** (comprobado el 5-dic-2026 y otra vez el 13-dic-2026). clasuno.com sigue con una versión vieja: sale en negro (ahora la web es clara por defecto), la barra de abajo del móvil aún lleva «Grupos» en vez de «Mensajes» y no tiene nada de lo hecho desde entonces (buscador con iconos, Uno ululando, el icono de la cabecera arreglado…). En app.netlify.com → sitio **clasuno** → *Site configuration* → *Build & deploy* → *Link repository*: el repositorio de GitHub, rama `main`, **Publish directory** `web`, sin comando. Después, *Deploys* → **Trigger deploy**. Así cada push se publica solo (también la función `netlify/edge-functions/ficha-profe.js`).
- [ ] Supabase → SQL Editor: daros acceso de admin (`is_admin`) a los dos (apartado 1).
- [ ] Supabase → Authentication → URL Configuration: Site URL y Redirect URLs de clasuno.com (apartado 1).
- [ ] Corrector de deberes: `ANTHROPIC_API_KEY` en *Secrets* y volver a desplegar `corregir-deberes` (apartado 2). Ojo: desde el 14-dic-2026 la función tiene un modo nuevo, `practica` («Dame otro parecido»): hay que pegar otra vez `supabase/functions/corregir-deberes/index.ts` entero y desplegar.
- [ ] Correos con Brevo: SMTP en Supabase, plantillas, `supabase/11-correos.sql` (este ya está, 26-dic-2026) y función `correos` (apartado 2).
- [x] ✅ 26-dic-2026. Invitar familias y cupones: SQL Editor → pegar `supabase/12-invitaciones-cupones.sql` → Run (apartado 2).
- [x] ✅ 26-dic-2026. Ranking del barrio y pizarras guardadas: SQL Editor → pegar `supabase/13-ranking-pizarras.sql` → Run (apartado 2).
- [x] ✅ 26-dic-2026. Primera clase que elige cada profe: SQL Editor → pegar `supabase/14-primera-clase.sql` → Run (apartado 2).
- [x] ✅ 26-dic-2026. **Toda España (ciudades y zonas):** SQL Editor → pegar `supabase/15-ciudades.sql` → Run, después del 11. Mete las ~450 zonas nuevas en `public.zones`: **sin esto, un profe de fuera de los 20 barrios de Madrid de siempre no puede guardar su ficha** (ni crear un grupo). También hace que el aviso de «grupo nuevo en tu zona» funcione en cualquier ciudad.
- [x] ✅ 26-dic-2026. **Grupos de una sola familia:** SQL Editor → pegar `supabase/16-grupo-minimo-dos.sql` → Run. Así nadie puede poner clases en un grupo donde solo hay una familia.
- [x] ✅ 26-dic-2026. **Medición (visitas, búsquedas, altas, solicitudes…):** SQL Editor → pegar `supabase/17-medir.sql` → Run. Sin cookies ni datos personales. Las cifras salen en `admin.html` → «Medición».
- [x] ✅ 26-dic-2026. **Profes que no se escriben entre sí** (15-dic-2026): SQL Editor → pegar `supabase/18-profes-no-se-escriben.sql` → Run. La web ya quita el botón «Escribir» a las cuentas de profe; con esto la base de datos tampoco lo deja, aunque alguien se salte la web.
- [x] ✅ 26-dic-2026. **Profes que no se piden clases entre sí** (16-dic-2026): SQL Editor → pegar `supabase/19-profes-no-se-piden-clases.sql` → Run. La web ya quita «Pedir clase» a las cuentas de profe; con esto la base de datos tampoco lo deja.
- [x] ✅ 26-dic-2026. **Profes sin grupos de alumno** (16-dic-2026): SQL Editor → pegar `supabase/20-profes-sin-grupos-de-alumno.sql` → Run. La web ya no deja a las cuentas de profe unirse ni crear grupos; con esto la base de datos tampoco.
- [x] ✅ 26-dic-2026. **Dónde es la clase** (17-dic-2026): SQL Editor → pegar `supabase/21-donde-es-la-clase.sql` → Run. Guarda con cada solicitud el sitio de la clase para que el profe lo vea en Solicitudes (hasta entonces solo le llega en el chat).
- [x] ✅ 26-dic-2026. **El profe propone otra hora** (17-dic-2026): SQL Editor → pegar `supabase/22-cambio-de-clase-propuesto.sql` → Run (mejor después del 21). Permite que el profe, en Solicitudes, proponga otro día, hora, modalidad o sitio y que la familia lo acepte o no. Hasta entonces, al pulsar «Enviar a la familia» sale «Falta preparar la base de datos…» y no se envía nada.
- [x] ✅ 26-dic-2026. **Marcadores del calendario** (18-dic-2026): SQL Editor → pegar `supabase/23-marcadores-calendario.sql` → Run. Crea la tabla `marcadores` para que familias y profes apunten en su calendario entregas, deberes y otras cosas (y los profes, exámenes). Hasta entonces, con una cuenta real, al guardar sale «Falta preparar la base de datos…» y no se guarda (los exámenes de las familias sí, que van a su tabla de siempre).
- [x] ✅ 26-dic-2026. **Asignatura de cada clase** (19-dic-2026): SQL Editor → pegar `supabase/24-asignatura-de-cada-clase.sql` → Run. Guarda de qué asignatura es cada clase, para pedir al mismo profe Matemáticas un día e Inglés otro, cada una marcada con la suya. Sin esto la web funciona igual (la asignatura va en el mensaje del chat), pero no se guarda en la base de datos.
- [x] ✅ 26-dic-2026. **Grupos: cuándo os viene bien** (19-dic-2026): SQL Editor → pegar `supabase/25-grupos-cuando-os-viene-bien.sql` → Run. Al crear un grupo ya no se fija día y hora: se marcan los días y franjas que vienen bien y el día fijo se pone cuando hay profe. Sin esto la web funciona (lo que marcan va como mensaje en el chat del grupo), pero no sale en el tablón.
- [x] ✅ 26-dic-2026. **Arreglos de seguridad de la revisión** (22-dic-2026): SQL Editor → pegar `supabase/26-arreglos-revision.sql` → Run, **después de los SQL 11 a 25** (si falta alguno, avisa y no hace nada). Una clase cancelada no puede volver a «aceptada», nadie cambia por su cuenta una clase ya pedida, dos familias a la vez no se pasan de plazas en un grupo y el código de invitación no se lee desde fuera.
- [x] ✅ 26-dic-2026. **Borrar la cuenta de verdad** (22-dic-2026): SQL Editor → pegar `supabase/27-borrar-mi-cuenta.sql` → Run, después del 26. Lo exigen Apple y Google para publicar la app. Sin esto, el botón «Borrar cuenta» de Ajustes manda la petición al equipo, como hasta ahora. Probarlo antes con una cuenta creada para eso: no se puede deshacer.
- [ ] **SQL 28, 29 y 30 (seguridad, avisos en el móvil y mensajes), de una vez** (26-dic-2026): SQL Editor → pegar entero `supabase/todo-junto-28-a-30.sql` → Run. Tienen que salir 14 filas con «Hecho». El 30 da a los mensajes las fotos y documentos (carpeta privada `chat`), el «entregado» y «leído», «está escribiendo», «en línea» y que ninguno salga dos veces; sin él, el chat manda solo texto y esas cosas no salen. Lo puede ejecutar el otro socio, como los anteriores. **Está sin probar en una base de datos de verdad**; si falla algo, no se guarda nada a medias: pasarle el error a Claude.
- [ ] **Volver a desplegar `corregir-deberes`** (26-dic-2026), después del SQL 28: el límite de uso ya se cuenta en la base de datos y el informe por voz pide sesión. Secret opcional `CORRECTOR_MAX_DIA` (600 correcciones al día para quien no tiene cuenta, si no se pone).
- [ ] **Avisos en el móvil (push)** (26-dic-2026), después del SQL 29: desplegar la función `push` y poner sus claves. Paso a paso en `supabase/functions/push/LEEME.md`. Con los pasos 1 a 3 (gratis) ya van en la web; Android pide Firebase, y iPhone, la cuenta de Apple Developer. Hasta entonces el interruptor no sale.
- [ ] **Apple Developer: marcar *Push Notifications* y *Associated Domains*** en el identificador `com.clasuno.app` antes de compilar para iPhone (26-dic-2026). El proyecto ya las pide: sin eso no se firma.
- [ ] **Enlaces que se abren en la app** (26-dic-2026): cuando haya Team ID de Apple y huella de Google Play, seguir `app/enlaces/LEEME.md` (dos archivos en `web/.well-known/`).
- [ ] **Volver a desplegar la función `correos`** (10-dic-2026): el texto del mensaje en el correo de aviso podía acabar en un símbolo roto («&am…»). Arreglado en `supabase/functions/correos/index.ts`; solo hay que desplegarla otra vez. También el 22-dic-2026 se ha vuelto a tocar: vale con desplegar la versión de ahora.
- [ ] **App: compilar una versión nueva** en Codemagic (22-dic-2026, y otra vez el 26-dic-2026): lleva cuatro plugins nuevos (archivos, recordatorios, cámara y avisos), así que no basta con actualizar la web.
- [ ] **Google Search Console:** dar de alta clasuno.com (registro TXT en el DNS del dominio) y enviar `https://clasuno.com/sitemap.xml`. Mejor después de conectar Netlify.

---

## Lo que falta, por orden

### Revisión de errores (10-dic-2026): lo que no se arregla solo con la web
- [x] Corrector de deberes: el límite de uso se cuenta en la base de datos (26-dic-2026, SQL 28 y `corregir-deberes`). Falta ejecutarlo y desplegarlo: «Para Bruno».
- [ ] **Pizarras guardadas: comprobar también en la base de datos** que `miniatura` e `imagenes` son imágenes (`data:image/…`) en `guardar_pizarra` (`supabase/13-ranking-pizarras.sql`). La web ya no pinta nada que no lo sea; esto sería una segunda barrera (SQL nuevo, para Bruno).
- [x] App: abrir los enlaces de clasuno.com dentro de la app (26-dic-2026): los proyectos de Android y iPhone ya están preparados. Faltan los dos archivos con los datos de las cuentas: `app/enlaces/LEEME.md`.
- [x] App: imprimir el cartel y «Descargar QR» (22-dic-2026): dentro de la app se guardan o se comparten con la hoja del sistema. Falta verlo en un móvil de verdad.
- [ ] Probar en un iPhone antiguo (iOS 15 o 16) el panel, los deberes y el chat de grupo: se han quitado las expresiones que esos iPhone no entendían, pero no se ha podido probar en un aparato de verdad.

### Buscador nuevo y ficha nueva (25-dic-2026)
- [x] App a fondo (v32, 26-dic-2026): recortar y girar la foto de los deberes, cancelar, borrador que no se pierde, cámara nativa, avisos push preparados, botón atrás de Android, chat que no salta, corrector arriba en Inicio y repaso de seguridad (SQL 28). Probado en el navegador a 320, 390 y 1280 px, claro y oscuro, y con una app simulada. **Falta** compilarla y verla en un iPhone y un Android de verdad.
- [ ] **Avisar a los profes que se dieron de alta antes del 26-dic-2026:** un fallo del alta no guardaba el centro de estudios ni los textos de presentación (corta y larga). Ya está arreglado, pero tienen que volver a escribirlos en Mi perfil.
- [x] Decidido el 26-dic-2026: si un profe verificado se cambia el nombre, pierde el «verificado» hasta que lo reviséis (la ficha sigue publicada). En `admin.html` → filtro «Nombre por revisar» → «Verificar el nombre». Funciona al ejecutar el SQL 28.
- [ ] **Decidir:** al borrar una cuenta, su contacto en Brevo (listas de publicidad) hay que quitarlo a mano. Se puede automatizar con la clave de Brevo.
- [x] Con cuenta, en el móvil ya no sale la barra de arriba con el logo (v31, 26-dic-2026).
- [x] Quien llega nuevo ve la presentación (portada; en la app, antes, tres pantallas) y al registrarse pasa a la app. Arreglada la pantalla en blanco que tapaba el panel justo después de crear la cuenta (v30, 26-dic-2026).
- [x] Con la sesión iniciada, «Inicio» es siempre el panel y la portada de presentación ya no se ve (v29, 26-dic-2026).
- [x] Como una app de las grandes (v28, 26-dic-2026): abre al instante y sin conexión, «Deshacer», deberes y plan por hijo, orden «Antes libre», avisos al grupo y videoclase más segura (atrás, cortes, girar cámara). Detalle en `DISENO.md`.
- [ ] Probar la v28 con dos móviles de verdad: videoclase con un corte de red, girar la cámara y los permisos en iPhone y Android. Solo se ha probado en el ordenador.
- [x] El móvil, segunda fase (v36, 26-dic-2026): sobrio y en verde, Mensajes en el centro de la barra, Inicio nuevo y chat rehecho.
- [ ] **Probar el chat con dos cuentas de verdad** después del SQL 30: texto, foto, documento, leído, «está escribiendo», sin conexión y dos móviles con la misma cuenta. Aquí solo se ha probado con datos de ejemplo y con un servidor simulado.
- [ ] En las fotos y documentos del chat no se puede detectar un teléfono o un correo escrito dentro (en el texto y en el nombre del archivo, sí): decidir si se revisan a mano cuando alguien avise.
- [x] El móvil, rediseñado entero (v35, 26-dic-2026): color por sección y por asignatura, cabeceras con dibujo, barra nueva con la cámara en el centro, Inicio, buscador, ficha, paneles, corrector, plan, grupos, Kids, mensajes, ajustes y acceso. El ordenador no cambia. Visto en el navegador de 320 a 760 px, en claro y en negro.
- [ ] Ver el rediseño (v35) en un iPhone y un Android de verdad: la franja de la hora, el teclado y el gesto de atrás. La app lo coge al compilar en Codemagic (copia la web y sincroniza sola); en local, `cd app && npm run sync`, que esta vez no se ha ejecutado (sin Node).
- [x] La app por dentro, más fácil (v27, 26-dic-2026): lo pendiente arriba, repetir clase, cambiar la hora, respuestas rápidas, más semanas para reservar, «Mis huecos», cancelar desde el lado del profe y avisos de clases que se pisan. Arreglados, entre otros: el informe escrito a mano no se podía enviar, «Dar clases Kids» rompía el alta y se podía responder a la solicitud equivocada. Probado en local con datos de ejemplo y con una cuenta simulada. **Falta** probarlo con cuentas de verdad y en un teléfono.
- [x] «Bono de 10» retirado (26-dic-2026): cobraba 10 clases y solo creaba una. Ya no sale en la ficha, en Pagos ni en los textos; las clases antiguas de ese tipo se siguen viendo bien.
- [ ] Más adelante, si se quiere recuperar el bono: guardar el saldo de clases en la base de datos (SQL) y volver a poner la opción en `profe.html`. La base de datos todavía acepta el tipo «bono».
- [x] Primera pantalla del móvil nueva (v26, 26-dic-2026): foto, titular en dos tonos, el buscador de siempre y dos botones (Crear cuenta y Dar clases) en vez de texto. Probado en local a 320, 375, 390 y 430 px, claro y oscuro; en el ordenador no cambia. **Falta** verla en un teléfono de verdad.
- [x] Móvil más a mano (v24, 26-dic-2026): filtros juntos en una hoja, búsqueda por voz, pasar de profe con el dedo, «Sigue donde lo dejaste», barra de abajo que no pierde la búsqueda, cabecera que se aparta y botones más grandes. Probado en local a 320, 360, 375, 390 y 768 px, claro y oscuro. **Falta** probarlo en un iPhone y un Android de verdad (sobre todo la voz y el gesto de atrás) y con una cuenta real.
- [x] Paneles de profe y de familia: cada columna se desliza por su cuenta con el ratón encima (menú de la izquierda, lista de alumnos, Mi perfil, plan, hoja corregida), y con una ventana abierta no se mueve la página de detrás (26-dic-2026). Falta probarlo con una cuenta real.
- [x] Fotos en la portada, Dar clases, Grupos y Kids (v23), en el sitio de los dibujos y sin cambiar la estructura; en el móvil solo sale la de Grupos. Cuando haya fotos de profes de verdad, con su permiso, cambiarlas.
- [x] Diseño más vestido (v22): se quita el encuadre a pantalla completa de la v21 y se mejoran recuadros, titulares y dibujos en las páginas de presentación, sin cambiar el orden ni los textos (solo se añade el nombre del apartado encima de los títulos). Probado en local de 320 a 1440 px, en claro y oscuro. No probado en un móvil de verdad.
- [x] Buscador v9, como una aplicación: cuatro desplegables (asignatura, curso, dónde y cuándo), filtros a un toque, vista rápida del profe sin salir de la lista y mapa que busca donde se mueve. Probado en local de 320 a 1440 px, en claro y oscuro. Detalle en `DISENO.md`. No necesita SQL.
- [x] Buscador v10: búsqueda paso a paso en el móvil, ✕ en cada campo, búsquedas recientes, profes que casi encajan, precio más bajo y mejor nota, y mapa del móvil con tarjetas que se pasan. Probado en local de 320 a 1440 px con datos de ejemplo. No necesita SQL.
- [x] La portada lleva el mismo buscador que `buscar.html` (v11, pieza común `assets/buscador.js` y `buscador.css`). Arreglado de paso el asistente «con tus palabras», que contestaba en blanco sobre blanco. Probado en local de 320 a 1440 px. No necesita SQL.
- [x] Portada sin sitio ni números de entrada, profes al momento al filtrar, «Toda España» en el buscador, ciudad y luego barrio, asistente sin barrios de Madrid por defecto y precios que se mueven (v12). Probado en local de 320 a 1440 px. No necesita SQL.
- [x] Scroll de los desplegables, del mapa y de la vista rápida (la rueda y el dedo valen en cualquier parte), filas que se arrastran con el ratón y textos de la portada repasados (v13). Probado en local de 320 a 1440 px; falta un móvil de verdad. No necesita SQL.
- [x] Textos del resto de páginas, errores y carga (v14): una línea concreta debajo de los títulos, precio de grupo con céntimos igual en toda la web, videollamadas sin festivos, «comprobado en persona» corregido, páginas que no saltan al cargar, fundido en todas y página siguiente preparada de antemano. 21 páginas probadas en local, de 320 a 1366 px y sin errores. No necesita SQL.
- [x] Toda la web con el diseño de la portada (v15): cabecera verde, mismas medidas, pasos, preguntas y cierre comunes, y Grupos con el mismo buscador de cuatro campos, sin sitio ni números de entrada. 19 páginas probadas en local, de 320 a 1366 px, sin errores ni desbordes; en oscuro, las cabeceras nuevas. Falta un móvil de verdad. No necesita SQL.
- [x] Buscar empieza en «Toda España» y textos con más contenido en portada, Grupos, Cómo se paga, Dar clases, Ayuda y Lanzamiento, con cinco dudas al final de la portada (v16). Probado en local de 320 a 1366 px. No necesita SQL.
- [x] **Cursos según el tipo de cuenta (26-dic-2026):** en ClasUno Kids solo se puede elegir Primaria, también en «Avísame» y en Ajustes (donde ahora se puede pasar de Kids a familia). El alumno adulto confirma que tiene 18 años. No se entra ni se crea un grupo de un nivel que no es el de tus hijos, ni se pide clase a un profe que no da ese nivel. Sin cambios en Supabase.
- [x] Buscar: «En persona» y «Online» se pueden marcar a la vez para ver los profes que dan las dos (v19). Probado en local en ordenador y a 390 px. No necesita SQL.
- [x] Crear un grupo desde arriba, en una ventana, sin bajar por toda la lista (v18). Probado en local de 320 a 1366 px. No necesita SQL.
- [x] Textos con más contenido también en panel (familia y profe), Mi perfil, ficha, alta de profe, Kids, Lanzamiento y grupo (v17). Panel probado en local a 320, 390 y 1366 px. No necesita SQL.
- [x] Ficha del profe v9: reservar en dos pasos (hora y clase), pestañas pegadas y barra con el siguiente paso en el móvil. Probada en local de 320 a 1440 px, en claro y oscuro, hasta enviar la solicitud con datos de ejemplo. No necesita SQL.
- [ ] Pedir una clase de principio a fin con las cuentas de prueba (familia y profe), con la ficha nueva.
- [ ] Verlo en un iPhone y un Android de verdad y en clasuno.com cuando se publique en Netlify.

### Estética nueva v7 (22-dic-2026)
- [x] Toda la web y la app con el estilo nuevo (reglas en `DISENO.md`). Probado en local a 375, 390 y 1440 px, en claro y en oscuro, con datos de ejemplo.
- [x] Recuadros rehechos (22-dic-2026, segunda vuelta): sin raya ni tinte verde, iconos sueltos, pantallas de trabajo en gris con tarjetas blancas. Reglas en `DISENO.md`, «Recuadros sin raya».
- [x] Otra vuelta al diseño de la web y la app (23-dic-2026): panel de familia y de profe con objetos dibujados y las cifras primero, buscador y ficha con la cara del profe más grande, «Dar clases» y «Cómo se paga» con barras y recibo, Lanzamiento, Grupos, Ayuda y acceso repasados, y página 404 propia. Detalle en `DISENO.md`.
- [x] Los iPhone de la portada y de «Dar clases» rehechos por dentro (barrio en relieve y acciones completas), cierre de la portada con el barrio, Inicio de la app con anillo del plan y días hasta el examen, ingresos del profe en grande y recuadro de cámara en deberes (23-dic-2026). Detalle en `DISENO.md`.
- [x] Mucho menos texto en toda la web y la app: título, dibujo o cifra y una línea como mucho; las explicaciones largas, en Ayuda, en «Cómo se paga» o al pulsar (23-dic-2026). Regla en `DISENO.md` → «Poco texto».
- [x] iPhone de la portada nuevo, con cinco pantallas que se pueden pulsar, y repaso de portada, Kids, grupos, buscador, deberes y panel (23-dic-2026).
- [ ] Después de publicar en Netlify, abrir una dirección que no exista (por ejemplo `https://clasuno.com/hola`) y ver que sale la página «Esta calle no existe» (`web/404.html`).
- [ ] Verlo en un iPhone y un Android de verdad y en clasuno.com cuando Bruno publique en Netlify.
- [x] Correos y página `soon/` con el estilo nuevo (22-dic-2026). Falta que Bruno los ponga: pegar las plantillas de `supabase/correos/` en Supabase y desplegar la función `correos` (ya estaba en su lista).

### Revisión a fondo y app (22-dic-2026): lo que falta por comprobar
- [ ] Probar la app en un iPhone y un Android de verdad: recordatorios (1 h antes de la clase, la víspera a las 19:00 y el plan de estudio a las 17:00), guardar e imprimir, volver deslizando en iPhone y los márgenes en Android 15. Aquí solo se ha probado en Chrome, imitando el móvil.
- [ ] Probar con las cuentas de prueba (sesión real) la reserva, los grupos y los mensajes. En local se han probado con datos de ejemplo, adelantando el reloj al 12 de enero.
- [ ] Notificaciones push (mensajes y solicitudes nuevas): hacen falta Firebase y la clave de Apple. Los recordatorios de ahora los pone el propio móvil y no avisan de mensajes nuevos.

### Rediseño v6 (8-dic-2026)
- [ ] Probar con sesión real (cuentas de prueba) el buscador con «Comparar» y los estados vacíos nuevos del panel (cupones, informes, pagos, mensajes, solicitudes): en local se han probado con los datos de ejemplo.
- [x] Interruptores, selector en píldora, avisos `.baja`/`.borrador-aviso`, `.vis-opcion` y `.ok-dibujo` en una sola pieza cada uno (8-dic-2026).
- [x] Pestañas de entrar, grupo, admin, portada y panel en `.selector` / `.conmutador` (8-dic-2026). En grupo, la píldora se vuelve a medir al cargar la letra o cambiar el ancho, y en móviles estrechos caben las cuatro pestañas.
- [x] Opciones para elegir en una sola pieza `.eleccion` y avisos sueltos en `.caja-aviso` (8-dic-2026).
- [x] Tablas (`.tabla`), cifras (`.cifra`) y los estados vacíos que quedaban (`.vacio-caja`) en una sola pieza cada uno (8-dic-2026).
- [x] Colores sueltos de la portada: paleta de acentos y verdes de pizarra en variables (8-dic-2026).
- [ ] Pasar poco a poco los tamaños de letra sueltos a `--txt-*`.

### Rediseño v5 (8-dic-2026)
- [ ] Probar «Mi panel» con las cuentas de prueba de verdad (familia y profe): el menú lateral nuevo por grupos se ha probado en el panel de ejemplo (`panel.html?probar=0` en local), no con sesión real.

### 1. Antes de mañana, miércoles 2 de diciembre, a las 12:00
- [x] **Netlify** (comprobado el 2-dic-2026: clasuno.com ya enseña la web completa, no la página «soon»). Antes: clasuno.com enseñaba todavía la página «soon». En app.netlify.com → sitio **clasuno** → *Site configuration* → *Build & deploy* → *Build settings*, poner **Base directory** vacío y **Publish directory** `web`. Guardar y, en *Deploys*, pulsar **Trigger deploy**. Sin esto los profes no pueden darse de alta.
  - Si lo subís a mano con el zip (en *Deploys*, arrastrando `clasuno-web.zip`), funciona, pero los cambios siguientes no se publican solos: habría que subir otro zip cada vez. Por eso conviene dejar puesta la carpeta `web`.
- [x] Supabase: `supabase/9-lanzamiento.sql` (hecho el 1 de diciembre).
- [x] Supabase: `supabase/10-reservas-tras-apertura.sql` (hecho el 1 de diciembre).
- [ ] **Supabase → SQL Editor (lo hacéis más tarde):** daros acceso a la página del equipo, cambiando los dos correos por los vuestros:
  ```sql
  update public.profiles set is_admin = true
  where id in (select id from auth.users where email in ('CORREO_SOCIO_1', 'CORREO_SOCIO_2'));
  ```
- [ ] **Supabase → Authentication → URL Configuration:** *Site URL* `https://clasuno.com` y, en *Redirect URLs*, `https://clasuno.com/**`. Sin esto, los enlaces de los correos (alta y «He olvidado la contraseña») no vuelven a la web.
- [ ] **Correo gestion@clasuno.com:** que exista y que lo leáis. Ahí mandan los profes el certificado y el título.

### 2. Esta semana
- [ ] **Activar el corrector de deberes con la IA** (pasos en `supabase/functions/corregir-deberes/LEEME.md`):
  - En Supabase → *Edge Functions* → *Secrets*, añadir `ANTHROPIC_API_KEY`.
  - Volver a desplegar `corregir-deberes`: la versión nueva está en el repositorio.
  - Opcional: el secreto `CLAVE_PRUEBAS` para pasar la batería de 45 pruebas, que cuesta unos 3–5 $ la pasada.
  - Mientras no se active, la web enseña hojas de ejemplo y lo dice.
- [ ] **Primeros profes:** cada mañana, mirar `clasuno.com/admin.html`. Por cada profe:
  - videollamada (ver su DNI, sin guardarlo);
  - revisar en gestion@clasuno.com su certificado y su título;
  - marcar «Certificado visto» y pulsar «Aprobar y publicar»;
  - **borrar el correo con los documentos** (lo promete la política de privacidad).
- [ ] **Correos con Brevo (todo explicado paso a paso en `supabase/correos/LEEME.md`, ~1 hora la primera vez):**
  - Cuenta de Brevo y dominio clasuno.com autenticado (registros DNS), para que los correos no vayan a spam.
  - SMTP de Brevo en Supabase y límite de envío en **100 por hora**: así llegan todos los correos de verificación (el de serie manda unos 2 por hora).
  - Pegar las 6 plantillas de correo de cuenta (`supabase/correos/*.html`) y activar **«Confirm email»**.
  - SQL **`supabase/11-correos.sql`** (avisos automáticos y recordatorios). Al final enseña la clave CORREOS_CLAVE.
  - Desplegar la función **`correos`** con sus secretos y probarlo todo desde admin.html → Correos.

- [x] ✅ 26-dic-2026. **Invitar familias y cupones:** Supabase → SQL Editor → pegar **`supabase/12-invitaciones-cupones.sql`** → Run (Bruno). Hasta entonces el apartado «Cupones» del panel sale vacío y la reserva no ofrece cupón. Se puede volver a ejecutar sin romper nada.
- [x] ✅ 26-dic-2026. **Ranking del barrio y pizarras guardadas:** Supabase → SQL Editor → pegar **`supabase/13-ranking-pizarras.sql`** → Run (Bruno). Hasta entonces el buscador no enseña ranking con los profes de verdad y las pizarras de las clases online no se guardan (la sala funciona igual). Se puede volver a ejecutar sin romper nada.
- [x] ✅ 26-dic-2026. **Primera clase que elige cada profe:** Supabase → SQL Editor → pegar **`supabase/14-primera-clase.sql`** → Run (Bruno). Hasta entonces la web ya enseña la opción, pero no se guarda y todos los profes siguen «a prueba». Se puede volver a ejecutar sin romper nada.

### 3. Antes del 3 de enero (sin esto no se puede abrir)
- [ ] **Pagos con Stripe Connect.** Ahora no se cobra nada. Hay que montarlo con la comisión que baja (15 → 10 → 5 %) y la **comisión de fundador: 5 % hasta el 30 de junio de 2027** para los profes publicados el 6 de enero. Al cobrar, restar a la familia el cupón de cada clase (columna `descuento` de `clases`): ese descuento lo pone ClasUno, al profe le llega lo mismo.
- [ ] **Datos de la empresa en `web/legal.html`:** razón social, NIF, domicilio y correos (están en gris), y que lo revise un gestor o abogado.
- [ ] **Profes en todos los barrios:** mirar en `admin.html` la pestaña **Barrios**, que enseña dónde hay familias esperando y no hay profes.
- [ ] **El 2 de enero**, escribir a la lista de espera: en `admin.html` → *Lista de espera* → «Copiar correos», mandarlo en CCO y luego «Marcar como avisados».

### 4. Cuando queráis
- [ ] **Clases online: servidor TURN.** La sala (`web/clase.html`) conecta el vídeo directo entre los dos con servidores STUN gratuitos. En algunas redes muy cerradas (colegios, empresas) eso no basta y el vídeo no conecta (la pizarra y el chat sí). Se arregla con un servidor TURN (por ejemplo Cloudflare Calls o Twilio, unos céntimos por hora de vídeo) y añadiéndolo en `ICE`, al principio de `web/assets/clase.js`. Para Bruno cuando haya clases online de verdad.
- [ ] **Clases online: canal privado.** El canal de Supabase de la sala lleva el identificador de la clase, imposible de adivinar. Para cerrarlo del todo, usar los canales privados de Realtime con reglas en `realtime.messages` (Bruno, con un SQL nuevo en `supabase/`).
- [ ] **App en App Store y Google Play:** cuentas de Apple Developer (99 $/año) y Google Play (25 $), y conectar Codemagic. Pasos en `app/LEEME.md`.
- [ ] **Verificación de profes más profesional**, tipo Uber, con un proveedor de identidad. Aparcada a propósito: de momento va por correo.
- [ ] **Decidir qué hacer con el análisis de la competencia** (`COMPETENCIA.md`, 7-dic-2026). Su top 5: pagos «cero sorpresas» al montar Stripe (nada se renueva solo, clases del bono que no caducan); certificado para menores obligatorio, con fecha y renovación anual (hoy el alta lo pone como «opcional ahora» y `ayuda.html` promete revisarlo cada año sin que haya nada que lo haga); campaña para fichar profes de otras plataformas; activar la IA y enseñar el informe de cada clase en la publicidad; atención con personas y grupos como alternativa a la academia.
- [ ] **Si cambiáis la fecha de apertura:** cambiarla en `LANZA` (`web/assets/supa.js`) y en `supabase/10-reservas-tras-apertura.sql`, y volver a ejecutar ese SQL.

---

## Lo que está hecho (todo en `main`)

**Mejora comercial (8-dic-2026)** · detalle en `AUDITORIA-COMERCIAL.md`
- Fase 1 hecha: «Crear cuenta» dice para qué sirve y guarda lo escrito si se cierra la página, tarjeta para ir al alta de profe, y en «Dar clases» las condiciones juntas (con profe fundador) y cómo llegan los alumnos.
- Fase 2 hecha: tarjetas del buscador con asignaturas, cursos y días con hueco; «Qué pasa después de pedir» en la ficha; «Y ahora» al acabar el corrector (plan, cuenta, juegos de Uno); calculadora del profe con fundador y lo que llega de cada clase.
- Fase 3 hecha: «Lo que ha comprobado ClasUno» en cada ficha (solo lo comprobado de verdad), «Tu dinero y tus clases» en Ayuda, ejemplo de precios en la portada y reseñas explicadas con exactitud.
- Fase 6 hecha: pruebas de enlaces, errores, recorridos de familia y profe en móvil, tema claro y medición; 3 arreglos (volver a la ficha tras el alta, profe fundador y céntimos en el alta de profe). Resumen final en `AUDITORIA-COMERCIAL.md`.
- Fase 5 hecha: medición propia sin cookies (falta el SQL 17; cifras en admin → «Medición»), títulos y descripciones del buscador por asignatura y sitio, `noindex` en búsquedas vacías y fichas de ejemplo, y la medición explicada en el aviso legal.
- Fase 4 hecha: comparación con la academia en Grupos, «Pasar la ficha a otra familia» en cada ficha, recomendar al profe tras valorarlo con 4 o 5 estrellas y precios de ejemplo con céntimos.
- [ ] **Decidir** las 12 contradicciones entre lo que dice la web y lo que funciona (apartado 1 de `AUDITORIA-COMERCIAL.md`): «comprobado en persona», certificado obligatorio, «le penalizamos», profe para los grupos de familias…
- [ ] **Precio de los grupos (contradicción 12):** la base de datos cobra siempre el 58 % y la web anuncia 70 / 58 / 50 % según los alumnos. Hace falta un SQL nuevo para Bruno.
- [ ] Probar la pestaña «Medición» de admin con una cuenta del equipo, tras el SQL 17. (El bloque de recomendar de Mi panel ya está probado.)

**Auditoría de toda la plataforma (7-dic-2026)** · detalle en `AUDITORIA.md`
- Fase 1 hecha: volver al profe o al grupo tras confirmar el correo, errores claros y con enlace (sin conexión, correo sin confirmar, cuenta que ya existe), barra «Pedir clase» en la ficha del profe en el móvil, «Atrás» dentro de Mi panel, filtros del buscador en la dirección, estrellas y sombras legibles en el tema claro, «Saltar al contenido», `robots.txt`, `sitemap.xml` y direcciones canónicas.
- Fase 2 hecha: una escala de redondeos y de títulos para toda la web, deslizador, botón rojo y botón de WhatsApp comunes, iconos de línea en vez de emojis (buscador, profe, grupos), destello solo en el botón principal.
- Fases 3 y 4 hechas: el alta de profe guarda un borrador, pedir clase sin cuenta recuerda la clase elegida, Grupos enseña primero los grupos abiertos (y vuelve a cargar: tenía un error), botón para ver la contraseña, barrio opcional y corrector de deberes más arriba en el móvil.
- Fase 5 hecha: el plano se carga solo cuando se ve, fotos más ligeras en el móvil, huella de seguridad en las librerías de fuera, datos para Google en cada ficha de profe y textos animados legibles con lector de pantalla.
- Fase 6 hecha: todas las páginas sin errores, Mi panel revisado con las cuentas de familia y de profe; arreglados el salto al cambiar de sección, «Cupones» en el móvil y la etiqueta del barrio.
- [ ] Lo que queda: pruebas que hacéis vosotros (alta de familia nueva con confirmación de correo, alta de profe con correo ya registrado, la app en iPhone y Android) y el aviso de correo ya registrado en el paso 1 del alta. Detalle en `AUDITORIA.md`.

**Buscador de la portada, más fácil de ver (7-dic-2026)**
- Cada campo (Asignatura, Curso, Ciudad, Barrio o zona) es una casilla con su icono, que se pone en verde al elegir algo. En el móvil estrecho, cada campo es una fila entera para que se lea todo.
- «A un toque»: las 6 primeras asignaturas de `D.ASIG` con su color; un toque la elige y otro la quita.
- Botón grande «Buscar profe» debajo, a todo lo ancho. El título de la portada es algo más pequeño para que el buscador quepa entero en la primera pantalla del ordenador.
- «Lo más buscado» va ahora dentro de la pestaña «Con tus palabras» (busca con el asistente). La búsqueda lleva a `buscar.html` con los mismos parámetros que antes.

**Inicio en dos ritmos: presentación con el scroll y luego web normal (7-dic-2026)**
- **Orden:** portada (buscador) → «Así funciona ClasUno» (5 pasos; 4 en el móvil) → hoja «Todo ClasUno, a un clic» (`#explora`) → franja de garantías → lanzamiento → los 9 apartados de siempre. No se ha quitado nada: solo se ha movido la franja de garantías detrás de la presentación.
- **Entrada:** al bajar, la portada se aleja y se apaga poco a poco mientras entra la pantalla inclinada.
- **Sin saltos:** el scroll ya no se recoloca solo. Cada paso tiene un tramo en el que la escena se queda quieta y la transición va entre uno y otro. «Saltar presentación» lleva directo a `#explora`; las rayas llevan a cada paso.
- **Salida:** la hoja `#explora` sube por encima mientras la pantalla se aleja y se apaga. Tiene «Buscar profe», «Probar el corrector gratis» y una tarjeta por apartado (las pone el script del índice). Desde ahí, web normal con el índice de arriba.
- **Móvil y equipos con poca potencia** (`.ligero`): sin desenfoques ni cristal. **Menos movimiento** (`.quieto`): solo fundidos, sin desplazamientos.
- **Más corta (7-dic-2026):** de 8 pasos a 5 — Busca (con la primera clase a prueba), Comprobados, En casa u online (con el resumen en una tarjeta flotante), Grupos y «Corrector y plan de estudio. Gratis.». En el móvil no sale Grupos (está en la barra de abajo). Cada paso ocupa 38svh de scroll (40svh en el móvil): la presentación acaba hacia el 20 % de la página (16 % en el móvil). Los números «01 / 05» los pone el JS; un paso se quita del móvil con `data-movil="no"` en su texto y su escena; las tarjetas flotantes van con la escena de su mismo `data-i`.
- **Acciones:** durante la presentación, botón «Buscar profe» y «Saltar presentación»; en la primera pantalla (ordenador), «Ir directo a todos los apartados» abajo a la derecha, que se va al bajar. Al entrar con `index.html#apartado`, la página se recoloca al terminar de cargar.
**Portada: «Así funciona ClasUno» (7-dic-2026) — quitada el 14-dic-2026** al limpiar la portada (repetía los apartados de debajo). Está en el historial de git si se quiere recuperar.

**Análisis de la competencia (7-dic-2026)**
- `COMPETENCIA.md`: Superprof, Tusclasesparticulares, Classgap, Apprentus (Apprendo no existe en España), Preply, GoStudent, Smartick, Cronoshare (Habitissimo ya no tiene clases), Wallapop y Milanuncios, y las academias. Recoge sus 11 puntos débiles con fuentes (OCU, Trustpilot, App Store, GoWork, Glassdoor), qué hace ya ClasUno para cada uno y un top 5 de acciones.

**Grupos: sin clases mientras solo haya una familia (7-dic-2026)**
- Se puede crear un grupo y estar dentro siendo el único alumno (chat, ajustes, invitar), pero no hay clases de grupo ni se pueden añadir clases extra hasta que entra otra familia. El grupo, el calendario y el panel lo explican y ofrecen «Reservar clase individual».
- En `grupo.html` (`solo()`), `panel.html` (`sesionesGrupo`) y `grupos.html`. En la base de datos lo asegura `supabase/16-grupo-minimo-dos.sql` (ejecutado el 26-dic-2026).

**Portada ordenada como lo vive una familia (7-dic-2026)**
- Se probó un estilo «cuaderno» (letra a mano, notas de papel) y no gustó: se ha vuelto al diseño de antes.
- Los apartados siguen ahora el camino de una familia: 01 Cómo funciona, 02 Asignaturas, 03 Profes comprobados, 04 Clase online, 05 Resumen de cada clase, 06 Precios; después un separador «Gratis para todas las familias» y 07 Corrector, 08 Plan de estudio, 09 Ayuda entre clases.
- «Cómo funciona» tiene 4 pasos (Busca, Elige, Primera clase, Después) y cada uno lleva a su apartado. El paso 4 enseña un resumen de clase de muestra.
- Índice fijo debajo de la cabecera (aparece al llegar a «Cómo funciona», marca el apartado en el que estás y lleva a cada uno). Lo crea el script del final de `index.html` a partir de los `<section data-indice="…">`.
- Cada apartado tiene su propio color (verde, azul, turquesa, morado, amarillo, naranja, celeste, rosa) y empieza con una cabecera grande: número («03»), una línea que se dibuja al bajar y «Comprobados · 3 de 9». Al pasar de un apartado a otro cambia la luz de fondo, sin rayas duras. El índice se pinta del color del apartado en el que estás.
- Los colores están en el bloque «Apartados con color propio» de `index.html` (`#seguridad{--ac:…}`, también para el tema claro). Las cabeceras y el total las pone solo el script del final, así que añadir o quitar un apartado no obliga a tocar números.

**Toda España: primero la ciudad y luego la zona, con los km aproximados (6-dic-2026)**
- 60 ciudades (todas las capitales de provincia, Ceuta, Melilla y Vigo, Gijón, Elche, Cartagena, Jerez, Marbella, Algeciras y Santiago) con unas 450 zonas: distritos y barrios en las grandes, y Centro, Norte, Sur, Este y Oeste en las pequeñas. Madrid tiene ahora sus 21 distritos y los municipios de alrededor. Lista y coordenadas en `web/assets/datos.js` (`D.CIUDADES`, `D.ZONAS`).
- En todos los sitios donde se elige zona (buscador, portada, alta de profe, crear cuenta, Mi perfil, Ajustes, grupos y lista de espera) primero se elige la ciudad y luego salen sus zonas (`U.enlazarCiudad`, en `comun.js`). El plano se va a la ciudad elegida.
- **Kilómetros aproximados** (en línea recta) en las tarjetas del buscador, en la ficha del profe («a ~2,4 km de ti») y en los grupos. Se cuentan desde la zona elegida en el buscador, desde la ubicación (botón «📍 Usar mi ubicación» del buscador; la ubicación se queda en el navegador) o desde la zona de la cuenta; si no hay ninguna, desde el centro de la ciudad.
- «Con tus palabras» entiende ciudades y barrios de toda España («Ruzafa, Valencia», «Delicias, Zaragoza», «el centro de Bilbao»).
- Textos e imagen al compartir: «Clases particulares en toda España».
- `supabase/15-ciudades.sql`, ejecutado el 26-dic-2026. Si se añaden zonas, `supabase/zonas-sql.ps1` saca el SQL para la base de datos.

**La sala de clase online se abre en su propia pestaña (6-dic-2026)**
- «Entrar a la clase» (panel) y «Probar la sala ahora» (portada) abren la sala en una pestaña aparte; la web sigue abierta en la suya. Si se vuelve a pulsar, se va a la misma pestaña de la sala, sin abrir otra.
- Al salir, «Volver a ClasUno» cierra la pestaña de la sala y vuelve a la de la web. Si el navegador bloquea la pestaña nueva, o en la app del móvil, la sala se abre en la misma ventana, como antes.

**Cada profe elige su primera clase (3-dic-2026)**
- En el alta (paso «Precio») y en Mi perfil, el profe elige cómo es su primera clase con cada familia nueva: **a prueba** (como hasta ahora, si no encaja no se paga), **con descuento** (10, 20, 25, 30 o 50 %), **gratis** o **a precio normal** (sin clase de prueba). Por defecto, a prueba.
- Se ve en su ficha (junto al precio y al reservar, con el precio ya rebajado), en su tarjeta del buscador («1ª clase gratis», «1ª clase −25 %»), en su mensaje de WhatsApp, en su cartel y en la vista previa al compartir su enlace.
- La primera clase es siempre de 60 minutos y solo una por profe y familia: si la familia ya tiene clases con ese profe, desaparece de la reserva. El precio lo pone la base de datos (`supabase/14-primera-clase.sql`, para Bruno).
- Todos los textos de la web lo dejan claro (decidido el 4-dic-2026): ya no prometen «la primera clase a prueba» para todos, sino «a prueba, gratis o con descuento, según el profe» (portada, pie, lanzamiento, «Cómo se paga», aviso legal, preguntas frecuentes, panel, corrector de deberes, mensajes para compartir y la imagen al compartir). Los profes que eligen «precio normal» no salen con ninguna promesa de primera clase.

**Vista previa al compartir un enlace (3-dic-2026)**
- Las 15 páginas públicas tienen título y descripción propios, y al pegarlas en WhatsApp, Instagram o Telegram sale una tarjeta con imagen (general, Kids, juegos, profes y grupos). Imágenes en `web/assets/marca/compartir-*.jpg`, hechas con `marca/vista-previa/hacer-imagenes.ps1`.
- La ficha de cada profe sale con su nombre, sus asignaturas y su barrio («Laura · Clases de Matemáticas en Chamberí»), su precio y su foto: función de Netlify `netlify/edge-functions/ficha-profe.js`, que se publica sola con el push (nada que hacer en paneles).
- Comprobar en clasuno.com cuando esté publicado: pegar el enlace de una ficha en WhatsApp, o en el Sharing Debugger de Facebook (developers.facebook.com/tools/debug). WhatsApp guarda la vista previa un tiempo: si sale la vieja, probar con `&de=enlace` al final.

**Juegos de Uno a pantalla completa (3-dic-2026)**
- `juegos.html` va sin cabecera, pie, barra de abajo ni franja de lanzamiento: solo Uno y el juego. En la web, al primer toque se pone el navegador a pantalla completa (sin un toque los navegadores no lo permiten; en el iPhone, Safari no lo permite y se queda sin menús). En la app se esconde la barra de estado (`assets/nativo.js` la vuelve a enseñar en las demás páginas).
- Botón ✕ «Salir» arriba a la derecha: sale de la pantalla completa y vuelve a la página anterior (o a ClasUno Kids). En mitad de una partida pregunta antes («¿Seguro que quieres salir?»).
- Para la app: hace falta `cd app && npm run sync` y una versión nueva para que lleve este cambio.

**Enlace propio y cartel con QR para cada profe (3-dic-2026)**
- En el panel del profe (Inicio y Mi perfil), con la ficha publicada: tarjeta «Consigue tus propias familias» con su QR, su enlace, botón de WhatsApp (mensaje ya escrito), copiar, compartir y descargar el QR en PNG. En su lista sale «Pasar tu enlace o colgar tu cartel».
- `cartel.html?id=…`: cartel A4 con tiras recortables con QR, o 10 tarjetas de visita por hoja. Cinco colores, textos que se cambian tocándolos y botón de imprimir. Código en `assets/difundir.js`; el QR se hace en el navegador (librería qrcode-generator), sin mandar el enlace a ningún servicio.
- Las familias que llegan por el enlace, el cartel o la tarjeta ven «Laura te ha pasado su ficha», y si se apuntan a la lista de espera queda anotado de dónde vienen (origen «profe · reservar · cartel»).
- Pendiente de decidir: si las familias que trae un profe tienen alguna ventaja para él (por ejemplo, menos comisión). Para eso habría que guardar en la base de datos qué profe trajo a cada familia (SQL nuevo para Bruno).

**Juegos de Uno: críticos, Súper golpe, niveles, racha y álbum (2-dic-2026)**
- En la pelea: golpes críticos al azar (doble daño, salen más si se acierta muy rápido), barra del Súper golpe ☄️ que se carga con los aciertos y se lanza tocándola (quita el 40 % de la vida del monstruo), y si se falla el monstruo se cura un poquito.
- Nivel del jugador: todos los puntos suman experiencia (Aprendiz, Explorador, Aventurero… hasta Leyenda), con barra y fiesta al subir de nivel en la pantalla final.
- Racha 🔥 de días seguidos jugando y **Álbum de monstruos** (12 monstruos; los vencidos salen con un truco de estudio para vencerlos «de verdad», y corona si se ha vencido a su jefe). Todo en la pantalla de asignaturas. Se guarda en el dispositivo, sin cuenta.

**Juegos de Uno: combate contra monstruos (2-dic-2026)**
- Cada juego es una pelea contra los «monstruos del estudio» (Despiste, Pereza, Borrón…). Cada acierto lanza una estrella y le quita vida; al llegar a cero, ¡K.O.! y sale otro con más vida (el tercero es el jefe, con corona). Si se falla, el monstruo se ríe y ataca, pero nunca se pierde la partida.
- Puntos por rapidez (barra del rayo ⚡ que se va vaciando; los pequeños tienen más tiempo) y combo por aciertos seguidos (x1,5 · x2 · x3 🔥). Cuenta atrás 3, 2, 1, ¡ya!, reloj, sonidos que suben con el combo y vibración en el móvil.
- Al final: puntos, tiempo, mejor racha, monstruos vencidos o escapados («¡Revancha!») y récord de cada juego, que también sale en el camino. Código en `assets/juegos-combate.js`.

**Juegos de Uno para ClasUno Kids (2-dic-2026)**
- `juegos.html`: el niño elige curso (1º a 6º de Primaria) y asignatura (Mates, Lengua, Inglés, Ciencias). Cada asignatura tiene un camino de 5 juegos que se van abriendo: preguntas, burbujas, ordenar, parejas y cestas. Uno explica cada juego, ulula como un búho (no habla; en los juegos de Inglés se oyen las palabras con acento inglés), anima y, si se falla, explica la respuesta. Cada juego da de 1 a 3 estrellas.
- El contenido va por curso (Mates se genera según el curso; Lengua, Inglés y Ciencias por tramos 1º-2º, 3º-4º y 5º-6º) y cambia cada vez que se juega. Está en `assets/juegos-datos.js`.
- Gratis y sin cuenta: el progreso se guarda solo en el dispositivo. No hace falta nada en Supabase.
- Enlaces: sección «Los juegos de Uno» en `kids.html`, pie de todas las páginas y una tarjeta en «Hoy» del panel de familia si hay un hijo en Primaria (abre ya con su curso).

**Ranking del barrio y pizarras guardadas (2-dic-2026)**
- **Ranking del barrio:** los 3 profes mejor valorados de cada barrio en los últimos 30 días (mínimo 3 reseñas y nota de 4 o más). Sale arriba en el buscador al elegir barrio, como sello «Nº 1 de Chamberí · diciembre» en la ficha y en la tarjeta, y en Estadísticas del profe (si no está, le explica cómo entrar).
- **Pizarras guardadas:** la pizarra de cada clase online se guarda sola cada 15 segundos y al salir. Si se vuelve a entrar a la misma clase, sigue igual. En la clase siguiente con el mismo alumno, al profe le sale «Retomar donde lo dejamos». La familia las ve en Informes → «Lo trabajado en la pizarra» (en grande y para descargar); el profe, en el perfil del alumno.
- Todo con `supabase/13-ranking-pizarras.sql` (ejecutado el 26-dic-2026).

**Invita a otra familia: cupones (2-dic-2026)**
- Cada familia tiene su enlace (`clasuno.com/?ref=…`) en el panel → **Cupones**, con botones de copiar, WhatsApp y compartir. Quien entra por el enlace ve un aviso de bienvenida.
- Cuando la familia invitada hace su **primera clase**, a la que invitó le llega un cupón de **5 €** para su próxima clase (la invitada no recibe nada). Se usa al reservar una clase suelta o de prueba; si esa clase se cancela, el cupón vuelve. Caduca al año.
- Todo lo controla la base de datos (`supabase/12-invitaciones-cupones.sql`, ejecutado el 26-dic-2026). El importe se cambia allí y en `CUPON_INVITAR` (`web/assets/datos.js`).

**Clases online (2-dic-2026)**
- Sala de videollamada con pizarra compartida en `web/clase.html` (detalle en `LEEME.md`). Botón «Entrar a la clase» en el panel de profe y de familia para las clases online. Apartado «06 Clases online» en la portada con la maqueta de la sala y ejemplos. Sala de prueba sin cuenta: `clase.html?demo=1`.
- No hace falta nada en Supabase: usa Realtime, que ya está activo.

**Lanzamiento**
- Fechas en un solo sitio (`LANZA`, en `web/assets/supa.js`).
- Franja arriba con la cuenta atrás, página `lanzamiento.html` (calendario, qué hace cada uno, preguntas) y bloque en la portada.
- Lista de espera con barrio, curso y asignaturas. Mientras no esté el SQL 9, los apuntados llegan al buzón de soporte.
- Hasta el miércoles 2 de diciembre a las 12:00, «Crear perfil de profe» enseña una cuenta atrás, qué tener preparado y «Avisadme cuando abran».
- Profes fundadores: pantalla final del alta, lista en su Inicio e invitar a otros profes con su enlace.
- Familias: tarjeta en su panel («tu cuenta está lista; reservas desde el 3 de enero»). Corrector y plan de estudio disponibles ya.
- Antes de abrir no se reserva, ni se escribe a profes, ni se entra en grupos: sale «Avisadme». Con el SQL 10, también en la base de datos.
- Página del equipo `admin.html`: profes pendientes, lista de espera (copiar correos, CSV) y barrios.
- El equipo ve la web abierta con `?probar=1` o entrando con una cuenta @clasuno.com. Las cuentas «Prueba» no salen al público.

**Verificación de profes (provisional)**
- El alta y el panel del profe le piden mandar el certificado y el título a gestion@clasuno.com, con un botón que abre el correo ya escrito. El DNI se enseña en la videollamada.

**Corrector de deberes (rehecho entero)**
- La hoja se ve como una libreta escrita a mano y se corrige con boli: ticks, el paso que falla subrayado en rojo, notas al margen y la nota en un círculo.
- Ejemplos de Mates 3º ESO, Física 4º ESO, Inglés 2º ESO, Lengua 1º ESO y Mates 4º Primaria.
- Cada ejercicio: pista, «Inténtalo otra vez» (te dice si tu nueva respuesta está bien), paso a paso y un chat de dudas al lado.
- Práctica que se comprueba al momento y resumen para la familia.
- Instrucciones de la IA mucho más precisas (resuelve antes de juzgar, guía por asignatura, «Solo pistas» sin dar la solución) y batería de 45 pruebas.

**Corrector de deberes: para usarlo cada día (14-dic-2026)**
- **Tu progreso:** cada corrección se guarda en el propio móvil (nunca las fotos): ejercicios corregidos, % bien a la primera y si mejora, días seguidos, el fallo que más se repite y la lista de correcciones para volver a abrirlas. Botón para borrarlo todo.
- **Repaso de fallos:** lo que falla (y la práctica que falla) vuelve al día siguiente; si sale bien a la primera, a los 3 días, luego a los 7, y después queda dominado. Aviso arriba del corrector: «Tienes N para repasar hoy».
- **Dame otro parecido / Dame 3 más:** ejercicios nuevos del mismo tipo, con pista y pasos (modo `practica` de la función: falta desplegarlo). En los ejemplos avisa de que solo funciona con tus deberes.
- **Fotos:** avisa si sale oscura, movida o muy lejos (se puede corregir igual), botón para girarla, y se mandan a 1568 px (lo que lee Claude sin reducirla otra vez). Si la conexión se cuelga, a los 150 s avisa y las fotos se quedan puestas.
- **Escúchalo** (lee la explicación en voz alta), **preguntar hablando** en el chat, **imprimir la hoja de práctica** (con huecos y las soluciones en otra página), **guardar la corrección en PDF** y **Compartir**.
- «Inténtalo otra vez» acepta también el resultado cuando la solución trae la cuenta delante («a = (0 − 10) / 2 = −5 m/s²» → vale «−5 m/s²»).

**Asistente de la portada**
- Responde como en una conversación: enseña lo que ha entendido en etiquetas que se quitan y pregunta lo que falta (asignatura, curso, barrio).
- «Entrenado» con 264 frases reales de familias, más 68 de control: acierta todos los datos en el 93 % de frases nuevas (antes, el 28 %). Entiende faltas, edades, «EBAU», más de 150 barrios y negaciones. Para pasar las pruebas: `node pruebas/ia/probar.mjs`.

**Arreglos antes de abrir**
- Seguridad: los textos de profes y familias se limpian antes de enseñarlos, y la foto solo puede venir de vuestro almacén.
- Buscador: sin tope de precio y «Avisarme» funcionando.
- Solicitudes del profe: «Aceptar» y «Proponer otra hora» funcionan de verdad, y el chat ya no mete frases de ejemplo.
- Recuperar la contraseña, volver a donde estabas tras crear la cuenta, contacto urgente con teléfono, privacidad completa y textos que prometían cosas que no existían.

**App (preparada, sin publicar)**
- Web instalable en el móvil (PWA) y proyecto nativo para iPhone y Android con Capacitor, que se compila en Codemagic.
- Iconos con el punto rojo del logo nuevo.
