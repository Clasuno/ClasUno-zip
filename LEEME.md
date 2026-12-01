# Plataforma de clases particulares — web nueva (maqueta navegable)

Hecha desde cero el 26-nov-2026. No reutiliza nada visual del boceto morado. Nombre y logo **en blanco** (hueco discontinuo en la cabecera y el pie).

## Concepto vigente (versión 3, 26-nov noche): asistente con IA
Pedido: «futurista, con funciones de IA increíbles, moderno, pero que no parezca hecho con IA; para familias y alumnos».
Lo futurista está en lo que hace, no en la decoración: nada de brillos, degradados, cristal, chispas ✨ ni fondos oscuros con luces.
- Estilo moderno y profesional: titulares en serif (Newsreader) y textos e interfaz en Geist. Fondo casi blanco, tinta casi negra y verde de marca (`--butano`); rojo tomate solo para avisos y el punto del logo. Esquinas redondeadas (20 px en tarjetas, 12 px en botones), sombras suaves, etiquetas de apartado tipo píldora y animaciones discretas. Sin garabatos ni efectos llamativos. En los textos se habla de ClasUno, del corrector o del plan, no de «la IA» ni de «el asistente». Todo se define en las variables del principio de `web/assets/estilo.css`. Mapa real (Leaflet + Esri) y fotos reales de Unsplash.
- Portada (`index.html`), todo se puede probar:
  1. **Escríbelo con tus palabras** (o dictado por voz): el asistente enseña lo que ha entendido (curso, asignatura, barrio, días, presupuesto…) y propone 3 profes con el % de encaje y el porqué, en el mapa.
  2. **Foto del examen**: marca los fallos, los agrupa por tipo y dice por dónde empezar.
  3. **Plan hasta el examen**: el mismo calendario día a día del panel (ver «Plan de estudio» más abajo), con un profe de ejemplo.
  4. **Nota de voz → resumen**: el profe habla 30 s y la familia recibe el resumen en su idioma (es, en, ro, fr, zh).
  5. **Ayuda entre clases**: un tutor que da pistas sin hacer los deberes; la familia y el profe ven en qué se ha atascado.
- `buscar.html`: barra para escribir con tus palabras, que rellena los filtros (también con `?q=`).
- `panel.html`, familia: pestaña **Asistente** (preguntas sobre cómo va, qué le cuesta, próxima clase, gasto del mes, plan para un examen), aviso cuando un fallo se repite y **resumen del mes** en Informes. Profe: **Preparar clase** (lo que ha practicado el alumno, propuesta de 60 min y ejercicios generados al momento con soluciones), **informe dictado por voz** y **respuestas sugeridas** en solicitudes y chat.
- Todo está simulado en el navegador (`assets/ia.js`, reglas). En la versión real lo haría la API de Claude con los mismos datos.

## Modelo de negocio
1. **Sin cuotas** para nadie: buscar, escribir y tener perfil es gratis.
2. **Comisión que baja** por cada pareja profe–familia: 15 % (clases 1–5), 10 % (6–20), 5 % (21+). Quedarse dentro sale más barato que irse por fuera.
3. **Grupos de estudio**: 2–4 alumnos del mismo barrio y curso. Precio por alumno: 70 % (2), 58 % (3), 50 % (4) del individual → la familia paga menos y el profe gana más por hora.
4. **Primera clase a prueba**: si no encaja (aviso en 24 h) se devuelve el dinero; el profe cobra el 50 %, que pone la plataforma.
5. Bonos de 10 clases con un 5 % menos. Cancelación gratis hasta 24 h antes.
6. Confianza: videollamada con cada profe + certificado negativo de delitos sexuales (obligatorio con menores). No se guarda DNI ni copias.
7. Informe para la familia después de cada clase (bien / cuesta / siguiente).

## Lanzamiento (decidido el 1-dic-2026)
**Las altas de profes abren el martes 1 de diciembre de 2026 a las 17:00** y **la web abre a todo el mundo el miércoles 6 de enero de 2027**. Las familias con cuenta pueden reservar desde el **domingo 3 de enero** (acceso anticipado). Lo decidió el usuario el 1-dic-2026. Las tres fechas (`ALTA_PROFES`, `APERTURA`, `ANTICIPADO`) están solo en `LANZA` al principio de `web/assets/supa.js`: si se cambian ahí, cambia toda la web. Antes de las 17:00 del 1-dic, `alta-profe.html` enseña una cuenta atrás, qué tener preparado y «Avisadme cuando abran».
- **Hasta entonces (prelanzamiento):**
  - Los profes se dan de alta, eligen hueco para la videollamada y ven en su Inicio la «Lista para el 6 de enero»: foto, «Sobre ti», 4 huecos, videollamada, certificado, ficha publicada e invitar a otro profe.
  - Las familias crean cuenta o se apuntan a la **lista de espera** (correo, barrio, curso, asignaturas) y usan ya el corrector y el plan de estudio.
  - Reservar, escribir a un profe y entrar o crear grupos está cerrado: en su lugar sale «Avisadme», que abre la hoja de la lista de espera.
- **Profe fundador:** el que esté publicado el día de la apertura. Tiene comisión mínima (5 %) hasta el 30 de junio de 2027, el sello «Fundador» y sale primero en su barrio. Es la promesa de la web. **Hay que aplicarlo en los cobros cuando se monte Stripe**: fundador = `teacher_profiles.created_at` anterior a la apertura y publicado ese día.
- **Qué lo hace:**
  - `assets/lanzamiento.js`: franja de arriba con la fecha (en el móvil, corta), hoja «Apúntate», cuenta atrás, cifras e invitaciones con `?ref=`.
  - `lanzamiento.html`: calendario, qué tiene que hacer cada uno, preguntas.
  - Bloque en la portada.
  - Avisos en el buscador, la ficha del profe, grupos y el panel.
- **El equipo** ve la web abierta con `?probar=1` (se quita con `?probar=0`) o entrando con una cuenta `@clasuno.com`. Las cuentas «… Prueba …» solo salen en el buscador en ese modo.
- **`admin.html`** (página del equipo, no sale en buscadores):
  - Profes pendientes con su correo, titulación, la videollamada que eligieron y cómo traerán el certificado: «Certificado visto», «Aprobar y publicar», «Pausar» y «Rechazar».
  - Lista de espera con filtros, «Copiar correos», CSV y «Marcar como avisados».
  - Barrios: dónde hay familias esperando y faltan profes.
  - Hace falta el SQL 9 y la cuenta marcada como admin.
- **Datos de ejemplo:** solo se usan como tales en `localhost` o con `?demo=1`. En la web publicada, si todavía no hay profes de verdad, los de ejemplo salen marcados como «Perfil de ejemplo» y no se puede reservar con ellos. Sin sesión, el panel manda a «Entrar».

## Páginas (`web/`)
| Página | Qué hace |
|---|---|
| `index.html` | Portada con plano interactivo, sellos, ruta, calculadora de grupos y de comisión, carrusel |
| `deberes.html` | **Corrector de deberes con IA** (Claude). Fotos (cámara, galería, arrastrar o pegar; hasta 3) o el ejercicio escrito, curso y modo «solo pistas». Devuelve cada ejercicio bien/mal con el paso exacto del fallo subrayado, por qué, una pista, la explicación paso a paso, chat de dudas por ejercicio, fallos agrupados por tipo, por dónde empezar, ejercicios de práctica y resumen para la familia; recuadros sobre la foto. La portada tiene una versión corta que enlaza aquí. Código común: `assets/deberes.js` (corrección) y `assets/corrector.js` (la pantalla entera, reutilizable: la usan esta página y la pestaña **Asistente IA** del panel del alumno, que además sale en la cabecera con la sesión iniciada). La IA vive en la función de Supabase `corregir-deberes` (ver `supabase/functions/corregir-deberes/LEEME.md`); sin ella, la web enseña la hoja de ejemplo `assets/ejemplos/deberes-ejemplo.jpg` ya corregida y lo avisa |
| `buscar.html` | Filtros + lista + plano sincronizados, orden por cercanía. Cada tarjeta de profe se pulsa entera para ir a su ficha y lleva «Ver perfil», «Escribir a…» y «♡ Guardar». Los guardados solo se ven en Mi panel → Mis profes (ya no hay pestaña «Guardados» en la cabecera) |
| `profe.html?id=…` | Ficha del profe, zona aproximada, reseñas y reserva (prueba, suelta, bono, grupo) con horario |
| `grupos.html` | Tablón de grupos abiertos, unirse y **crear un grupo** (público: sale en el tablón y entra cualquiera; privado: no sale y solo se entra con el enlace `grupos.html?invitacion=<código>`). Los grupos que crea una familia empiezan sin profe («Profe por asignar», precio orientativo con la mediana de los profes de esa asignatura). Bloque «Invita a otra familia» con la tarjeta y el mensaje de WhatsApp. Cada grupo enseña la escalera de precios (1–4 alumnos) y «Estás pagando X €. Si se apunta 1 más, pagas Y €», con botón **Invitar por WhatsApp** (mensaje con el precio y enlace `grupos.html?grupo=…`, que abre la página con ese grupo resaltado). Tarjeta para la vista previa del enlace: `assets/marca/compartir-grupos.jpg` (falta poner la dirección completa en `og:image` cuando haya dominio) |
| `grupo.html?id=…` | **Panel de cada grupo** (solo para sus familias y su profe): **Resumen** (quién está, profe, próxima clase, lo que pagáis), **Calendario** (una clase cada semana el día y la hora del grupo; quien lo creó o el profe cancela días sueltos o añade clases extra), **Chat** del grupo en tiempo real y **Ajustes** (público/privado, plazas, día y hora, enlace de invitación nuevo, salir o borrar). Si sale quien lo creó, el grupo pasa a la familia que lleva más tiempo |
| `como-se-paga.html` | Recibo interactivo, comparativa, cancelaciones |
| `dar-clases.html` | Calculadora de ingresos del profe a 6 meses, requisitos |
| `kids.html` | **ClasUno Kids**: clases para niños de 1º a 6º de Primaria. Puede darlas cualquier mayor de edad con Bachillerato, Grado Medio o más (calculadora para jóvenes, requisitos, pasos, preguntas). Botones a `alta-profe.html?kids=1` y `entrar.html?alta=kids` |
| `alta-profe.html` | Alta en 7 pasos con vista previa en vivo, foto, titulación, barrio en el plano, horario, certificado y videollamada |
| `entrar.html` | Entrar / crear cuenta: familia con hijos o alumno adulto. El curso es obligatorio (de cada hijo o del alumno) y se queda en el perfil (`hijos` de la cuenta de Supabase; el alumno adulto va como su propio «hijo»). Con él, el buscador y el asistente de la portada filtran por su nivel, y el plan de estudio usa los temas de ese curso si aún no hay informes. Las cuentas antiguas sin curso ven en Inicio una tarjeta para completarlo; se cambia en Ajustes. |
| `panel.html` | **Mi panel**, lo principal para familias y alumnos (con sesión, la cabecera enseña «Mi panel» con tu inicial, también fuera del menú en el móvil, y la portada lleva una franja «Ir a mi panel»). Familia: **Inicio** (próxima clase, accesos, los próximos 7 días, tus profes, tus grupos, último informe), **Calendario** (clases con cada profe + clases de tus grupos, con canceladas y extra), **Mis profes** (con los que tienes clases, grupos, informes o chat, y los guardados), **Mis grupos**, mensajes, informes, asistente, pagos y **Ajustes** (familia y profe: nombre y barrio, hijos con su curso o alumno adulto, cambiar correo y contraseña, avisos, tema claro/oscuro/automático, descargar mis datos, pedir el borrado de la cuenta, cerrar sesión aquí o en todos los dispositivos; el profe además ve el estado de su perfil y la nota de cobros). Los datos de la cuenta (hijos, barrio, avisos) se guardan en los metadatos de Supabase Auth. Con profes de verdad en la web, hay que entrar para verlo. Profe: **Mi perfil** (verlo como lo ven las familias y cambiarlo todo: foto, nombre, titulación, años de experiencia, asignaturas, cursos, frase, sobre ti, modalidad y barrio, precio, grupos, horario e idiomas; pausar o volver a publicar; si un profe aprobado cambia titulación o centro, vuelve a revisión), (`?rol=profe`: solicitudes, informe, alumnos y tramo de comisión, ingresos) |
| `ayuda.html`, `legal.html` | Preguntas con buscador, seguridad, contacto, borrador legal |

**App instalable (PWA, 30-nov-2026).** La web se instala en el móvil como una app, con su icono y a pantalla completa, sin pasar por las tiendas:
- `web/manifest.webmanifest`: nombre, iconos (también «maskable» para Android: `assets/marca/icono-maskable-*.png`), arranque en `index.html?app=1` y accesos directos al mantener pulsado el icono (Buscar profe, Corregir deberes, Mensajes, Plan de estudio). Todas las páginas lo enlazan junto con las etiquetas para iPhone.
- `web/sw.js` (service worker): las páginas y nuestro CSS/JS van primero a la red (cada push se ve al momento) y, sin conexión, salen de la copia guardada; la letra, las librerías y las fotos se guardan y se actualizan por detrás. Supabase y los envíos nunca se guardan. Si una página no está guardada, sale `sin-conexion.html` con la lista de las que sí. Al cambiar algo gordo del `sw.js`, sube `VERSION`.
- `web/assets/app.js` (lo carga `comun.js`): registra el service worker; tarjeta «Ten ClasUno en tu móvil» en el móvil desde la segunda visita («Ahora no» la quita 14 días; también deslizándola); fila **Instalar la app** en la hoja «Más»; en iPhone/iPad, guía de 3 pasos (Compartir → Añadir a pantalla de inicio). Abierta desde el icono: pantalla de arranque, sin pie de web y, con sesión, directa a Mi panel. La barra de estado sigue el tema claro/oscuro.
- `web/_headers` (Netlify) evita que `sw.js` y el manifiesto se queden en caché.
- Solo funciona en `https` o en `localhost`. El navegador integrado de Claude no deja registrar service workers: para probarlo, Chrome o el móvil.
- **App nativa para App Store y Google Play:** carpeta `app/` (Capacitor), ver `app/LEEME.md`. `web/vista-app.html` enseña cómo se ve en un iPhone o un Android.

**Desplegables:** todos los `<select>` de la web se convierten solos (en `assets/comun.js`) en una casilla en la que se puede escribir: «cham» deja solo Chamartín y Chamberí, sin importar acentos ni mayúsculas, y «2 bach» encuentra «2º Bachillerato». El `<select>` de verdad sigue dentro, oculto, así que el resto del código no cambia. Para dejar uno normal, ponle `data-nativo`.

**Móvil y tableta (hasta 1080 px), como una app:** `assets/comun.js` pone una barra fija abajo con iconos y quita el botón «Menú» de arriba.
- Familia: Inicio · Buscar · Mensajes · Calendario · Más.
- Profe: Inicio · Mensajes · Calendario · Solicitudes (con el número de pendientes) · Más.
- Sin cuenta: Inicio · Buscar · Grupos · Asistente · Más.

«Más» abre una hoja desde abajo con el resto de secciones, tu cuenta y el tema claro/oscuro; se cierra tocando fuera, con la ✕, con Esc o arrastrándola hacia abajo. Arriba quedan el logo, la campana de avisos y tu foto (o «Entrar»). En el panel, con cuenta, desaparecen el menú lateral y el pie, y el Inicio empieza con tu foto, tu nombre, la fecha y la campana. El panel pasa el número de avisos con `U.avisos({ solicitudes, mensajes })`.

**Reseñas, chat y progreso (panel de la familia):**
- **Reseñas.** Cuando ya ha habido una clase que ha terminado con un profe, en «Hoy» sale «¿Qué tal las clases con…?» con 5 estrellas: se puntúa con un toque y luego se puede añadir un comentario (opcional). «Ahora no» la quita; desde «Mis profes» se valora o se cambia cuando se quiera. Una reseña por familia y profe. Salen en el buscador (★ nota y número de reseñas) y en la ficha del profe. Base de datos: `supabase/7-resenas.sql`.
- **Proteger la comisión.** Hasta que los dos hayan tenido la primera clase, si un mensaje del chat lleva un teléfono o un correo (también «arroba… punto com»), sale un aviso amable que explica por qué seguir en ClasUno. Se puede cambiar el mensaje o enviarlo con el dato oculto. Después de la primera clase ya no se avisa ni se oculta nada. Es un aviso del navegador: no cubre el chat de los grupos.
- **Progreso.** En Inicio («Cómo va Lucas») y en Informes, una gráfica por asignatura con la «seguridad en el tema» (1 a 5) que pone el profe en cada informe, con lo que ha subido o bajado. Al pasar el dedo o el ratón por un punto se ven la fecha y el tema. Debajo, las notas de examen de esa asignatura.

**Clases hechas, informes por voz, exámenes, notas, estadísticas y huecos:**
- **Clase hecha de verdad.** En la agenda del profe, cada clase tiene «He llegado» (en persona, desde media hora antes; la familia lo ve en su «Hoy») y «Clase terminada». Si nadie dice nada, se da por hecha 6 horas después de acabar (cada hora en Supabase con pg_cron y, por si acaso, al abrir el panel). Para una clase pasada sin marcar: «Sí, terminada» o «No se hizo» (se cancela). Una clase hecha ya no se puede cambiar. De «hecha» dependen el contador de clases, que baje la comisión y las reseñas.
- **Informe por voz.** En el inicio del profe sale «Informes por escribir» («¿Qué tal con Lucas?», también con el número en el menú). En *Escribir informe* se pulsa el micrófono y se cuenta la clase: el navegador lo pasa a texto (Chrome, Edge y Safari; en otros, se escribe o se dicta con el teclado del móvil) y la IA lo ordena en tema, qué ha ido bien, qué cuesta, qué toca y la seguridad de 1 a 5. Sin la IA activada, se reparte por frases y se avisa.
- **Exámenes.** La familia los apunta en Inicio (asignatura, fecha, tema). Salen con cuenta atrás, el profe los ve al desplegar la clase y en *Preparar clase*, y «Plan de estudio» abre su plan.
- **Plan de estudio** (menú *Plan de estudio*; código en `assets/plan.js`, que también usa la portada). Para cada examen apuntado, un calendario día a día hasta el examen:
  - **Clases con el profe** de esa asignatura (el que escribe sus informes o cualquiera de los suyos), en los días y a la hora en que tiene hueco, separadas entre sí, con el tema y lo que más le cuesta según los informes. Las clases ya reservadas (sueltas o de grupo) cuentan y salen rellenas; las recomendadas, con borde y el botón «Pedir clase». Sin profe de esa asignatura, «Buscar profe».
  - **Ratos de estudio** con una tarea concreta, en tres fases (entender → practicar → repasar fallos), rotando los temas y con 10 minutos para recordar el tema anterior. Después de cada clase, 30 minutos para repasarla.
  - **Simulacro** el último día libre antes de la víspera, **repaso final** la víspera y **descanso** los días que no se estudia.
  - **Ajustes:** días para estudiar, horas a la semana, clases a la semana (0–3) y temas (salen del examen, de los informes y de los temas típicos de su curso; se pueden quitar y añadir).
  - Cada rato se marca como hecho (barra de progreso). En Inicio, «Hoy toca…» con el rato del día; el Calendario del mes marca los exámenes y los días con plan. «Añadir a mi calendario» descarga un `.ics` para Google, Apple u Outlook. El asistente de *Seguimiento* resume el plan y lleva a él.
  - Los ajustes y lo hecho se guardan en el navegador (por examen), no en Supabase.
- **Notas.** Después del examen, Inicio pregunta «¿Qué nota ha sacado?» (se escribe o se lee de una foto con la IA; la foto no se guarda). También «+ Nota» para cualquier nota, marcando si es de antes de empezar. Si se dice qué profe da esa asignatura, cuenta sin nombre para su **mejora media**: en su ficha sale «+1,6 puntos de media en los exámenes de sus alumnos» cuando hay al menos 3 alumnos con dos notas o más.
- **Estadísticas del profe** (menú *Estadísticas*): visitas a su ficha (30 días y por semana), familias que le escriben, solicitudes, tiempo real de respuesta (mediana de los últimos 90 días, también en su ficha en vez del «pocas horas» de antes) y consejos según su perfil (foto, «Sobre ti», huecos, certificado, grupos, reseñas, informes).
- **Avísame cuando tenga hueco.** En *Estadísticas* el profe marca «Horario completo». Su ficha lo dice y, en vez de reservar, la familia pulsa «Avísame cuando tenga hueco». Al quitarlo, a esas familias les sale en su «Hoy» «Laura ya tiene hueco».
- **ClasUno Kids.** Colores propios (`--k-sol`, `--k-coral`, `--k-cielo`, `--k-menta`, `--k-lila` en `estilo.css`) y **Uno**, la mascota: un búho con birrete dibujado en `assets/uno.js` (`UNO.vivo(nodo)`), que parpadea, saluda, sigue el ratón con los ojos y, al tocarlo, salta y dice frases. Sale en `kids.html` y en las opciones Kids de crear cuenta y del alta de profe; con «reducir movimiento» se queda quieto. Un profe Kids es un profe que da «Primaria» (no hace falta nada nuevo en Supabase). En el alta de profe, la casilla «Quiero dar clases ClasUno Kids» marca Primaria; con solo Bachillerato o Grado Medio solo deja Primaria (para ESO o más hace falta Grado Superior, carrera o estar estudiándola). Al crear cuenta, la opción «ClasUno Kids» es una cuenta de familia con hijos de Primaria (se guarda `tipo: familia` y `kids: true`). En el buscador, los profes de Primaria llevan la etiqueta «Kids · Primaria».

Todo funciona con **datos de ejemplo** (`assets/datos.js`) y `localStorage`. Falta conectarlo a Supabase (las tablas ya existen) y a un sistema de pagos (Stripe Connect encaja con la comisión variable).

## Ver en local
Desde Claude: servidor `clasuno-web` (puerto 8130) en `.claude/launch.json` de este repositorio.

## Supabase (conectado el 26-nov-2026)
Proyecto `zlugjjcoatjdvvepilhx` (organización Clasuno). La web usa la clave pública (publishable) en `web/assets/supa.js`; la seguridad la ponen las reglas RLS.

**Qué hay conectado:** registro y entrada de familias (`entrar.html`), alta de profes con foto al bucket `avatars` (`alta-profe.html`), profes aprobados en portada, buscador y fichas, favoritos, petición de clases con precio y comisión calculados en la base de datos, grupos de estudio (unirse y proponer), soporte, y en el panel: clases, solicitudes (aceptar/rechazar), informes, ingresos y chat en tiempo real.
**Sin datos o sin conexión** la web sigue con los datos de ejemplo (el pie dice «Datos de ejemplo» o «Datos en directo»).

**Pasos pendientes en Supabase (los hace el dueño, en el panel web):**
1. SQL Editor → pegar `supabase/1-conectar-web.sql` → Run. Crea: coordenadas de barrios, Francés/Economía/Adultos, `profes_publicos()`, `guardar_perfil_profe()`, tablas `clases`, `informes`, `grupos`, `grupo_miembros`, `grupo_propuestas` con RLS, y tiempo real en `clases`.
2. Authentication → URL Configuration: añadir `http://localhost:8130/**` (y luego el dominio real) en Redirect URLs.
3. Mientras se prueba: Authentication → Sign In / Providers → Email → desactivar «Confirm email» (el correo gratuito de Supabase manda muy pocos al día). Volver a activarlo antes de abrir al público, con un SMTP propio.
4. ✅ Hecho el 26-nov-2026. SQL Editor → pegar `supabase/2-prueba-60-minutos.sql` → Run. Hace que la primera clase a prueba solo pueda ser de 60 minutos también en la base de datos (la web ya no deja elegir otra duración).
5. Para que un profe salga en la web: aprobarlo con `select set_teacher_status('<uuid>', '<estado aprobado>');` siendo admin, y marcar `certificado = true` cuando se haya visto el certificado.
6. ✅ Hecho el 27-nov-2026. SQL Editor → pegar `supabase/3-crear-grupos.sql` → Run. Las familias crean grupos públicos o privados (`crear_grupo`, `grupo_por_codigo`, `unirse_con_codigo`); los privados no se ven ni se puede entrar en ellos sin el código de invitación.
7. ✅ Hecho el 28-nov-2026. SQL Editor → pegar `supabase/4-panel-grupo.sql` → Run. Panel de grupo: chat (`grupo_mensajes`, en tiempo real), calendario (`grupo_sesiones`), `grupo_detalle`, `ajustar_grupo`, `nuevo_enlace_grupo`, `salir_de_grupo`. Ojo: este proyecto no da permisos automáticos a las tablas nuevas; el SQL los da con `grant`.
8. ✅ Hecho el 28-nov-2026. SQL Editor → pegar `supabase/5-mi-perfil-profe.sql` → Run. `mi_perfil_profe()` (el profe lee su perfil aunque esté pendiente o en pausa) y `guardar_perfil_profe` guarda también los años de experiencia.
9. ✅ Hecho el 28-nov-2026. SQL Editor → pegar `supabase/6-solicitudes.sql` → Run. Cada clase guarda `modalidad` (online / en persona; la base de datos no deja pedir lo que el profe no ofrece), `perfil_alumno()` (el profe ve nombre, inicial, hijos con su curso y zona de las familias que le han pedido clase o le han escrito; nunca el correo) y `abrir_chat_familia()` (el profe empieza el chat con esas familias).
10. ✅ Hecho el 28-nov-2026. SQL Editor → pegar `supabase/7-resenas.sql` → Run. Crea la tabla `resenas` (1 a 5 estrellas y comentario; la base de datos solo deja valorar después de una clase terminada y pone el nombre que se publica, «Marta P.») y amplía `profes_publicos()` con la nota media, el número de reseñas y las 20 últimas. Si se monta otra base de datos sin este paso, al puntuar sale «Falta ejecutar «7-resenas.sql» en Supabase».
11. ✅ Hecho el 28-nov-2026. SQL Editor → pegar `supabase/8-clases-hechas-notas.sql` → Run. Añade a `clases` la llegada y la hora de fin (con sus reglas) y `cerrar_clases_pasadas()` con pg_cron cada hora; tablas `examenes`, `notas`, `visitas_ficha` y `avisame`; `teacher_profiles.completo`; funciones `contar_visita`, `mis_estadisticas`, `poner_completo`, `responde_minutos`, `mejora_profe`; y `profes_publicos()` con horario completo, tiempo de respuesta, mejora media y clases hechas. El cierre automático quedó programado en pg_cron (tarea `clasuno-cerrar-clases`, a los 15 minutos de cada hora). Si se monta otra base de datos sin este paso, el panel avisa «Falta ejecutar «8-clases-hechas-notas.sql» en Supabase».

12. **Pendiente (lanzamiento).** SQL Editor → pegar `supabase/9-lanzamiento.sql` → Run. Crea `lista_espera`, `apuntarme_lista()`, `cifras_lanzamiento()` y las funciones del equipo (`admin_profes`, `admin_lista_espera`, `admin_certificado`, `admin_avisados`). Después, hacerse admin con la línea `update public.profiles set is_admin = true …` que viene al principio del archivo. Hasta que se ejecute, los que se apuntan a la lista de espera llegan al buzón de soporte (`support_tickets`, con «[Lista de espera]» delante), así que no se pierde nadie.
13. **Pendiente (lanzamiento).** Authentication → URL Configuration: Site URL `https://clasuno.com` y en Redirect URLs `https://clasuno.com/**`. Lo usan los correos de alta y de «He olvidado la contraseña»; el enlace de la contraseña lleva a Ajustes para escribir la nueva.

**Antes del 3 de enero (sin esto no se puede abrir):** pasarela de pago (Stripe Connect) con la comisión de fundador; datos de la empresa en `legal.html` (razón social, NIF, domicilio, correos) y revisión del texto por un gestor; «Confirm email» activado con un SMTP propio; profes de verdad aprobados en cada barrio (mirar la pestaña Barrios de `admin.html`); correo de aviso a la lista de espera el 2 de enero.

**Pendiente (decidido el 1-dic-2026):** una verificación de profes más profesional, tipo Uber: identidad con un proveedor externo, certificado y titulación revisados con su estado y fecha. Se hará más adelante; de momento se queda la videollamada y el certificado visto en `admin.html`.

**Falta:** pasarela de pago (Stripe Connect para la comisión variable) y conectar el resto del asistente a la API de Claude (hoy son reglas en el navegador). El **corrector de deberes**, el **informe por voz** y **leer la nota de una foto** ya están hechos para Claude, en la misma función: solo falta activarla en Supabase (clave en *Secrets* + desplegar `corregir-deberes`, unos 10 minutos: `supabase/functions/corregir-deberes/LEEME.md`).
