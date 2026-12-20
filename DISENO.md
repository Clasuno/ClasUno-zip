# ClasUno · Diseño y estructura (v6, 8-dic-2026)

Este documento recoge cómo está organizada la web y las piezas comunes del diseño. Antes de inventar un estilo nuevo en una página, mira si ya existe aquí.

## Navegación

**Cabecera** (la pinta `web/assets/comun.js`; en el ordenador, desde 1081 px):
- **Sin cuenta:** Buscar profe · Grupos de estudio · ClasUno Kids · **Herramientas ▾** · Ayuda (la última, desde el 20-dic-2026). «Cómo se paga» va en el pie; en el móvil, «Ayuda» sigue en «Más». A la derecha, el tema, «Dar clases» y «Entrar».
  - El menú **Herramientas** reúne lo que es gratis para todas las familias: Corregir deberes (`deberes.html`), Plan de estudio (`index.html#plan`) y Juegos de Uno (`juegos.html`). Se abre al pasar el ratón o al pulsar, y se cierra con Esc o pulsando fuera.
  - Para añadir un menú desplegable, en `NAV` se pone una entrada con lista: `['#id', 'Título', null, null, [[enlace, título, descripción, icono], …]]`.
- **Inicio en el móvil, como una app (21-dic-2026):** hasta 760 px, sin colores nuevos. Familia: arriba la próxima clase (fecha a la izquierda, dos botones a lo ancho) y los cuatro accesos en fila con icono, cifra y nombre; «Hoy» y «Los próximos 7 días» van en una sola caja con filas separadas por una línea, como los ajustes del iPhone; «Tus profes» en círculos que se deslizan; títulos de apartado a 22 px. Profe: las mismas cajas con filas (Por responder, Informes por escribir) y las cifras del mes en tarjetas. En el ordenador no cambia nada (`panel.html`, bloque «Inicio en el móvil»).
- **Demás pantallas en el móvil (21-dic-2026):** Buscar, Corregir deberes y Grupos empiezan con un título corto (30–32 px) y poco hueco, para que la herramienta salga enseguida; en Deberes, los tres sellos van en una tira que se desliza; en Grupos, las tres cifras (2–4, −50 %, 0 €) van en una fila. Mensajes, «Más», Calendario e Informes ya iban como una app y no se han tocado. La tarjeta de profe del buscador se queda como estaba.
- **Sin cuenta es una vista previa (19-dic-2026):** se ve todo, pero lo que es tratar con otras personas (pedir clase, escribir a un profe, crear un grupo o unirse, entrar en un grupo, pedir aviso de hueco) abre el diálogo «Para…, crea tu cuenta» (`U.pideCuenta`, clase `.dlg-cuenta`), con «Crear cuenta gratis» y «Ya tengo cuenta». Los enlaces a `…chat=…` y a `grupo.html` se paran solos; otro botón se marca con `data-con-cuenta="qué es"`. No en la maqueta.
- **Grupos: cuándo os viene bien (19-dic-2026):** al crear un grupo no se fija día ni hora. Hay un selector con los siete días (como una semana del calendario) y tres franjas (mañana, tarde, última hora); se marcan varios o ninguno (`U.selectorCuando`, clase `.cuando-g`). El día fijo, en Ajustes del grupo, cuando haya profe.
- **Familia con la sesión iniciada:** Inicio · Buscar profe · Mensajes · Grupos de estudio · Corregir deberes · Ayuda (mismo orden que la barra del móvil: Inicio, Buscar, Mensajes, Deberes).
- **Profe con la sesión iniciada:** Inicio · Calendario · Mensajes · Mi panel · Ayuda (con icono, la última).

**Móvil y tableta** (hasta 1080 px): barra de abajo con 5 iconos y la hoja **«Más»**, ordenada por grupos con título:
- sin cuenta: Tu cuenta / Familias / Profes / Ayuda;
- familia: Tus clases / Gratis / Tu cuenta;
- profe: Tus clases / Tu cuenta.

En `MAS` (comun.js), cada texto suelto es el título del grupo que le sigue.

**Pie:** cinco columnas: la marca, Familias, Gratis, Profes y Ayuda.

**Panel** (`panel.html`): el menú lateral va con los mismos grupos que la hoja «Más». En `MENUS`, igual que arriba, cada texto suelto es el título de un grupo. En la tira del móvil, los títulos no se ven.

## Portada (`index.html`)

Revisada con `/impeccable critique` el 19-dic-2026, cuatro veces (informes en `.impeccable/critique/`). Orden:

1. **Portada:** el buscador (Asignatura, Ciudad y Barrio; el curso y lo demás, ya en `buscar.html`). Debajo, dos líneas de texto con enlaces (el único botón lleno de arriba es «Buscar profe»): familias sin sesión, hasta abrir («Con cuenta (gratis) reservas el 3 de enero, antes de abrir a todos el 6», `#lzFamilias`) y profes (fundador con su condición, «Date de alta» y «Cuánto te llega» → `#para-profes`); las rellena el script con `LANZA`. Luego tres puntos que llevan a su apartado (0 € de cuota · Resumen de cada clase · Corrector y plan gratis). A la derecha, solo el iPhone (sin tarjetas flotantes) con cuatro pantallas de ejemplo reales de la app (buscar cerca de casa, ficha con precio, primera clase y huecos, resumen de la clase igual que el de #resumen, deberes corregidos con pista), sin opiniones ni cifras inventadas. Se para con el ratón o el foco encima y al tocarlo (otro toque lo pone en marcha); debajo, cuatro puntos que son botones: dicen en qué pantalla va (`movimiento.js` avisa con el evento `pantalla`) y, pulsados, van a esa pantalla y la dejan quieta (evento `ir`). Sus ejemplos son los mismos que los de abajo: hueco del jueves a las 17:00 (paso 3), resumen igual que el del paso 4 y deberes iguales que la primera hoja del corrector (fallo de signo en el 1); en el móvil, sin la barra de pestañas dibujada.
2. La franja de garantías (cuatro, quietas, con el título siempre pegado a su texto: comprobados con videollamada, títulos y, para menores, certificado de delitos sexuales; la primera clase la elige el profe; cancelar gratis hasta 24 h; en tu barrio u online desde cualquier ciudad) y la caja del lanzamiento con la cuenta atrás.
3. Los apartados, con su nombre en el índice fijo de arriba (sin números; en el móvil no se muestra):
   - **Cómo funciona:** 4 pasos con el número dentro del título; toda la tarjeta lleva a su enlace.
   - **Clases online:** el portátil y cuatro líneas (sin tarjetas).
   - **Resumen.**
   - **Precios:** tres claves y el ejemplo de 18 € (sin comisión: a las familias, «el precio que ves es el que pagas»).
   - **Comprobados** (va después de Precios): el titular y la lista, sin iPhone.
   - **Para profes** (`#para-profes`): cuánto le llega con 18 €/h (15,30 / 16,20 / 17,10 €), fundador (solo hasta abrir) y el alta. La comisión solo se explica aquí.
   - **Gratis:** pestañas con el Corrector y el Plan de estudio (`#corrector`, `#plan`). El enlace antiguo `#entre-clases` abre el corrector (la Ayuda entre clases aún no existe).
4. **Cierre:** la promesa en una frase y un camino para cada público (familias y profes); hasta abrir, a las familias les dice desde cuándo reservan.

**Más llena, sin cambiar el estilo (19-dic-2026).** Se probó a dar un color a cada apartado y se quitó: al equipo le pareció demasiado. Lo que se queda: en cada apartado, el título a lo ancho y su entradilla justo debajo (grande y en gris, sin hueco entre los dos); textos más grandes en tarjetas y listas; iconos finos encima de los tres puntos de arriba y en las tres claves de Precios (que van en tarjetas blancas como el resto); cifras del ejemplo de precios más grandes; menos hueco entre apartados (`--sec-pad` más corto en la portada). Los mismos colores de siempre. CSS al final del `<style>` de index.html.

**Más viva y visual (19-dic-2026).** Sin cambiar colores ni orden. Los títulos van en dos tonos, como «cerca de casa» arriba: la primera parte en negro y la segunda en gris (`.h-gris`). En cada entradilla, la idea clave va en negro (`<b>`). Junto al iPhone flotan despacio dos etiquetas («Resumen listo», «2 de 3 bien»; `.pm-chip`, ocultas en el móvil). Las tarjetas de los pasos y de Precios tienen un brillo suave que sigue al ratón, y los iconos se mueven un poco al pasar el ratón. **Nada de trazos, círculos ni letras a mano**: se probaron y se quitaron porque restan seriedad. Con «reducir movimiento», todo queda quieto.

Reglas de la portada: sin etiquetas ni números encima de los títulos, sin halos, brillos ni luces que siguen al ratón, sin textos en degradado (tampoco en el tema negro ni en el «clasuno» grande del pie), sin cintas que se mueven solas, sin puntos que laten y sin rebotes. Iconos dibujados (SVG), no emojis. La primera clase se explica siempre igual y sin prometer de más: «gratis, con descuento, a prueba o a precio normal, según el profe; si es a prueba y no encaja, avisa en 24 h y te devolvemos el dinero» (los pasos de «Cómo funciona» no se tocan). En la portada no sale la franja negra del lanzamiento (`<body data-sin-franja>`): ya lo dicen las líneas de debajo del buscador y la cuenta atrás. Las pestañas elegidas son verde claro, no negras. En «Para profes», el fundador va encima de la tabla y la tabla es «después, o si no eres fundador»; debajo del alta, el correo gestion@clasuno.com (también en el pie, columna Ayuda). Con sesión, el cierre no dice «no hace falta cuenta» y a los profes los botones de alta les llevan a su panel. La demo usa siempre a Laura Martín (también en `datos.js`). Las dos fechas van juntas: con cuenta se reserva el 3 de enero, para todos el 6. Un solo nombre por botón: «Date de alta» (alta-profe.html; también en la franja de las demás páginas y en el pie), «Más para profes» (dar-clases.html; en el menú y el pie se queda «Dar clases», que es el nombre de la sección) y «Crear cuenta» (familias). «Entrar» va con borde, no relleno, en toda la web. El corazón de «Guardar» es un dibujo (`U.icoCorazon`), no el carácter ♡. El icono de deberes es un lápiz con un check, no una chispa. Los botones son siempre verdes. El asistente («Con tus palabras») no enseña profes hasta saber la asignatura, no da porcentajes de encaje y, hasta abrir, cambia «Escribirle» por «Avísame». Los arreglos de la revisión y lo que quedó fuera están en `LEEME.md` → «Portada revisada».


En el móvil, los 4 pasos y las funciones de la clase online van en fila y se pasan con el dedo.

## Sistema de diseño (`web/assets/estilo.css`)

**Variables:**
- **Colores:** claro por defecto (desde el 12-dic-2026), negro con `data-theme="dark"` (botón de la cabecera, «Más» o Ajustes; se guarda en `localStorage` «tema»). En el CSS: lo del claro va en `:root:not([data-theme="dark"])` y lo solo del negro en `:root[data-theme="dark"]`. `--butano` es el verde de marca y `--tomate` se usa solo para avisos y para el punto del logo.
- **Títulos:** `--t-portada`, `--t-cabecera`, `--t-pagina`, `--t-app`, `--t-bloque`, `--t-seccion` y `--t-tarjeta`.
- **Espacios:** `--e-1` … `--e-10` (4, 8, 12, 16, 24, 32, 48, 64, 96 y 128 px).
- **Anchos:**
  - `--ancho` (1240 px), la página;
  - `--ancho-medio` (980 px), con la clase `.envoltura.media`;
  - `--ancho-texto` (720 px), con la clase `.envoltura.texto`.
- **Alto de los apartados:** `--sec-pad`, lo usa `.seccion`.
- **Redondeos:** `--r-xs` … `--r-gran` y `--r-pil`.
- **Sombras:** `--filo`, `--sombra` y `--sombra-alta`.
- **Tiempos:** `--dur-1` (pasar el ratón), `--dur-2` (abrir y cerrar) y `--dur-3` (apariciones).
- **Letra del texto** (no títulos): `--txt-xs` 12,5 · `--txt-s` 13,5 · `--txt` 15 · `--txt-m` 16 · `--txt-l` 18 px. Hoy hay unos 130 tamaños distintos sueltos por las páginas; lo nuevo se escribe con estas variables y lo viejo se va pasando poco a poco.
- **`--corazon`:** el rojo de «♥ Guardado».
- **Pizarra** (fondos que son oscuros también en el tema claro: el resumen de voz, la maqueta de la clase online, `.seccion.tinta`): `--pizarra`, `--pizarra-2`, `--tiza`, `--tiza-2`, y sus dos verdes `--tiza-verde` y `--tiza-menta`.
- **Acentos de la portada:** quitados el 19-dic-2026; todos los apartados van en el verde de marca (`--butano`).

**Piezas comunes:**

| Pieza | Para qué |
|---|---|
| `.cab-pagina` (+ `.centrada`) | Cabecera de las páginas interiores: rejilla, halo, `.pildora`, `h1`, `.entra` y `.ctas`. La usan Ayuda, Legal, Cómo se paga, Dar clases, Lanzamiento y Deberes. |
| `.sec-cab` (+ `.dos`), `.kicker`, `.entradilla` | Cabecera de un apartado dentro de una página. |
| `.boton` (`.sec`, `.peq`, `.placa`, `.rojo` para lo que no tiene vuelta atrás, `.wa` para WhatsApp), `.enlace-btn` | Botones: uno principal por bloque y los demás secundarios. |
| `.hoja` | Tarjeta. |
| `label.campo` + `.entrada` | Campos de formulario. Los `<select>` se convierten solos en desplegables en los que se puede escribir. |
| `.conmutador` | Pestañas en píldora (`role="tablist"` con `aria-selected`, o botones con `aria-pressed`). Con un `<span class="indicador">` dentro, la píldora se desliza (la página pone `--x` y `--w`). `.num` para el número de avisos. La usan grupo (con indicador), admin y las herramientas gratis de la portada. |
| `.nav-grupo` / `.nav-menu` | Menú desplegable de la cabecera. |
| `.carrusel-movil` | En el móvil (hasta 600 px), una rejilla pasa a ser una fila que se desliza. |
| `.esqueleto`, `.esqueleto-tiles` | Cargando. |
| `.etiqueta`, `.pildora` | Etiquetas pequeñas. |
| `dialog`, `.tostada`, `.error` | Ventanas, avisos breves y errores. |
| `.lista-app`, `.lista-app-tit` | Listas tipo app (hoja «Más», sin conexión). |
| `U.tarjetaProfe(p, zona, ciudad, { comparar, compacta })` | Tarjeta del profe (buscador, guardados, Mi perfil y alta). Foto con aro fino del color de su primera asignatura (`.tp-foto`); nombre y estudios (y años dando clase, si los puso); asignaturas en píldoras con su punto de color (`.tp-asig`); cursos en una escalera de Primaria a Adultos con los suyos marcados (`.tp-cursos`, con nombres cortos si hay poco ancho); su frase, una línea de datos con iconos (`.tp-datos`: dónde, modalidad, huecos, cuánto tarda en responder) y solo los sellos que destacan (`.tp-sellos`). Con `comparar: true` sale la casilla «Comparar»; con `compacta: true` usa siempre la disposición del móvil (para columnas estrechas como las vistas previas). Sin degradados ni fondos de color: sobria. |
| `.vacio-caja` (+ `.izq`, `.plano`) | Estado vacío: icono (`.vacio-ico`), título, una frase y siempre un siguiente paso (`p.acc`). En el panel se pinta con `cajaVacia(icono, título, texto, botones)`. |
| `.tabla-caja` + `.tabla` | Tabla de datos: cabecera en mayúsculas pequeñas, números alineados, la fila se ilumina al pasar. Admin le añade la cabecera fija; «Cómo se paga», la columna de ClasUno destacada. Aparte, a propósito: `.tabla-comparar` (buscador) y `.mini-tabla` (tarjetas del panel). |
| `.cifra` | Número grande y debajo qué es (`<b>` + `<span>` o `<small>`). El tamaño, con `--cifra-tam`. La usan la portada, la ficha del profe, admin, las estadísticas del profe y lanzamiento. |
| `U.falloCarga('#sitio')` | Si fallan los datos de una página: aviso en la propia página con «Reintentar» e «Ir al inicio» (buscador, ficha, grupos y panel). |
| `.acordeon` | Preguntas frecuentes con `<details>` (Ayuda y Cómo se paga). |
| `.selector` (+ `.grande`) | Elegir una de 2 a 4 opciones con una píldora que se desliza (`aria-pressed` o `aria-selected`). Cuenta sola las opciones. La usan el buscador (Clase), la ficha (duración y dónde), el alta de profe, «Mi perfil» (modalidad), entrar (Entrar / Crear cuenta), la búsqueda de la portada y el cambio Familia / Profe del panel de ejemplo. |
| `.interruptor`, `.interruptor-aj` | Sí / no. Con casilla (`<label class="interruptor"><input type="checkbox">`), como botón (`<button class="interruptor" role="switch" aria-checked><span>`) o en una lista de ajustes (`.interruptor-aj`). |
| `.caja-aviso` (+ `.ok`, `.marca`, `.atencion`, `.kids`) | Aviso dentro de la página: gris, verde de «hecho», verde de ClasUno, ámbar o amarillo de Kids. Lo usan también los avisos de grupo (`.aviso-g`), invitación (`.aviso-invitado`), Kids del alta (`.aviso-kids`), revisión del perfil (`.aviso-pf`) y el corrector (`.cx-aviso`), que solo añaden márgenes. `.baja` y `.borrador-aviso` son nombres antiguos que comparten el mismo estilo. (No se llama `.aviso` porque ese nombre ya se usa para otras cosas en el cartel, la portada, el panel y la clase.) |
| `.eleccion` (+ `.peq`, `.centro`, `.kids`) | Tarjeta para elegir una opción, con un círculo (o un cuadrado con visto si se pueden marcar varias). Vale con `<label>` + `<input>` (radio o casilla, que queda oculto pero sigue en el formulario) o con `<button aria-pressed>` / `role="radio"` + `aria-checked`. La usan entrar y Ajustes (quién eres), la ficha (tipo de clase), el corrector, la primera clase del profe, el alta de profe (Kids y certificado), «Mi perfil» (Kids) y los grupos (público o privado). Sustituye a `.vis-opcion`, `.quien label`, `.tipo`, `.cx-modo`, `.op-primera`, `.seg-aj` y `.opcion`. |
| `.ok-dibujo` | Visto que se dibuja al terminar algo bien (solicitud enviada, grupo creado). |

**Movimiento:**
- `.aparece`, `data-palabras` y `data-descifra` funcionan con `assets/movimiento.js`.
- Desde la v5 las apariciones son más cortas (0,6–0,75 s) y con menos desplazamiento y desenfoque. El cambio entre páginas dura 0,4 s y no lleva desenfoque.
- Con «reducir movimiento» no se anima nada.
- Fluidez (11-dic-2026): las animaciones que se repiten sin fin se pausan solas cuando no se ven; en pantallas táctiles no hay grano de fondo y el halo está quieto; en equipos modestos (o si hay tirones al hacer scroll) `movimiento.js` pone `html.ligero`: sin cristal difuminado y barras casi opacas. Una barra nueva que flote sobre el contenido con cristal difuminado necesita su línea en «FLUIDEZ» (final de `estilo.css`). Para probar el modo ligero: `document.documentElement.classList.add('ligero')`; para quitarlo de un aparato: `localStorage.removeItem('clasuno-ligero')`.

## Buscador y ficha del profe (v6)
- **Buscador:** los filtros puestos salen como píldoras encima de la lista y se quitan de uno en uno. **Comparar:** casilla en cada tarjeta, hasta 3 profes; una bandeja abajo (en el móvil lleva también el botón del plano) abre una tabla con sus datos de verdad: precio, primera clase, valoración, clases dadas, experiencia (si la ponen), asignaturas, cursos, modalidad, dónde, huecos, tiempo de respuesta, grupos y estudios. Se marca «mejor» solo en precio, nota y clases, y solo si hay diferencia. La elección se guarda mientras dura la pestaña.
- **Más visual (dic-2026):** iconos de línea por asignatura en `ICO` de `comun.js` (`U.iconoAsig(id)`, claves `a-mat`, `a-ing`…; si una asignatura nueva no tiene, sale el birrete). Los usan la fila «asignaturas a un toque» del buscador y las píldoras de las tarjetas.
- **Ficha:** índice de apartados debajo de las cifras (Sobre · Comprobado · Qué enseña · Dónde · Reseñas · Pedir clase). «Volver a la búsqueda» lleva a la misma búsqueda de antes. En el móvil, retrato pequeño al lado del nombre para que el precio y «Pedir clase» se vean sin bajar.

## Lo que falta unificar (auditoría del 8-dic-2026)
Se repite con estilos distintos y conviene pasarlo a una sola pieza en `estilo.css`, página a página y probando cada una:
- **Pestañas y selectores:** hecho (8-dic-2026). Van con `.selector` el buscador, la ficha, el alta de profe, «Mi perfil», entrar, la búsqueda de la portada y el panel de ejemplo; con `.conmutador`, grupo, admin y las herramientas de la portada. Se quedan aparte a propósito: `.seg` del cartel (colores de imprenta), `.ch-asig` de la portada (chips de asignaturas), `.pl-seg` del panel (se eligen varios días a la vez) y `.lz-seg` (casillas de radio del aviso de lanzamiento).
- **Opciones para elegir:** hecho (8-dic-2026), todas con `.eleccion`. Se queda aparte `.lz-op` (el aviso de lanzamiento): no elige nada, son dos botones que llevan a otra página.
- **Avisos:** hecho (8-dic-2026), con `.caja-aviso`. Se quedan aparte `.aviso-ia` (panel) y `.aviso-lz` (buscador), que son tarjetas destacadas con botón, no avisos.
- **Tablas:** hecho (8-dic-2026), con `.tabla-caja` y `.tabla`.
- **Cifras:** hecho (8-dic-2026), con `.cifra`. `.hechos` de la portada se queda aparte: son frases cortas destacadas, no números.
- **Otros estados vacíos:** hecho (8-dic-2026): admin, grupo, tablón de grupos, exámenes y plan de estudio usan `.vacio-caja`. Se quedan aparte, a propósito, `.vacio` del buscador (con el radar) y `.ini-vacio` del inicio del panel (una línea dentro de una tarjeta, no una caja).
- **Colores sueltos de la portada:** hecho (8-dic-2026). La paleta de acentos se escribe una sola vez y los verdes de pizarra van en variables. Se quedan a mano, a propósito, los colores de los dibujos (tinta de la pizarra, papel de la foto, rotuladores, láser, colores de cada asignatura), que no cambian con el tema.

## Reglas para seguir
- Una página nueva empieza con `.cab-pagina` y sus apartados con `.seccion` + `.sec-cab`. No se copian en la página los estilos de rejilla, halo o punto del titular: ya están en `estilo.css`.
- Si una pieza se repite en dos páginas, se sube a `estilo.css` con un nombre en castellano y se anota aquí.
- En el móvil se piensa primero: botones de al menos 44 px de alto y nada que se salga por los lados. Se comprueba a 375 px, 768 px y en el ordenador, con el tema claro y el oscuro.
- **iPhone de muestra (13-dic-2026):** la portada, «Comprobados» (index.html) y la cabecera de «Dar clases» ya no llevan fotos: llevan un iPhone dibujado con la app de ClasUno dentro (`.iphone` en `estilo.css`, todo en «em», tamaño con `--w`, sigue el tema claro u oscuro). Portada: tres pantallas que pasan solas (`data-pasa`: buscar, perfil y resumen de la clase; la pestaña de abajo sigue a la pantalla). Comprobados: se levanta al bajar (`data-movil-vivo`) y las casillas se marcan una a una. Dar clases: el panel de la profe con lo ganado, y los avisos de cobro llegan por delante. Con «reducir movimiento», quietos en la primera pantalla.
- **Resumen (05) de la portada (13-dic-2026):** ya no es un apartado negro fijo: sigue el tema claro u oscuro como los demás (acento menta). A la izquierda, la nota de voz de la profe (▶, onda y transcripción) y tres pasos; a la derecha, el iPhone de la familia (`data-movil-vivo`): al acabar la nota baja el aviso de ClasUno y se escribe el resumen, en el idioma elegido debajo («Léelo en»).
- **Clase online (04) de la portada (13-dic-2026):** la sala va dentro de un portátil dibujado (`.portatil` > `.portatil-tapa` + `.portatil-base`, en index.html) cuya tapa se abre al bajar (`data-movil-vivo`). La sala sigue el tema (variables `--s-…` en `.co-sala`: clara con el tema claro, oscura con el negro) y las caras son iniciales en círculos de color (`.co-cara`), sin fotos. Con esto la portada ya no tiene ningún bloque negro fijo ni fotos.
- **Resto de páginas (13-dic-2026):** la portada lleva los aparatos dibujados; las demás páginas siguen siendo funcionales y solo se retocan con suavidad. Ya no hay bloques negros fijos: `.seccion.tinta` (Ayuda → Seguridad) y `.k-joven` / `.k-gana` (Kids) siguen el tema claro u oscuro. Las tarjetas que son enlace (`a.hoja`) se levantan un poco al pasar el ratón. Sin fotos en la web (fuera también la de `vista-app.html`).
- **Más contraste en el tema claro (13-dic-2026):** el fondo de la página ya no es blanco puro sino un verde muy suave (`--papel:#EDF3EF`), con líneas y sombras verdosas, para que las tarjetas blancas destaquen. La tarjeta del profe lleva marco verde, franja verde arriba, cabecera tintada, el precio en una pastilla verde (con la nota dentro) y los iconos sobre círculos verdes.
- **Mapas (13-dic-2026):** el «Ver en grande» del perfil del profe ya ocupa toda la pantalla (antes `.mini-mapa` le ganaba con su `aspect-ratio`; ahora `.mapa-caja.grande` lleva `!important`). El mapa pequeño del perfil va directo a la zona, sin animar, y en el móvil es más alto (4/3). En el buscador (móvil y tablet) el botón suelto «Ver plano / Ver lista» es ahora un interruptor `.cambiar-vista` con las dos opciones a la vista, «Lista | Mapa», y la elegida en verde.
- **Tarjeta del profe, logros y ficha (13-dic-2026):** los objetivos cumplidos (responde en menos de 2 h, Nº del barrio este mes) salen debajo del nombre como insignias `.tp-logros` / `.tp-logro` (verde; `.oro` para el ranking). Los datos prácticos van en una cajita `.tp-ficha` con filas «Dónde / Clases / Huecos» (y «Contesta» solo si tarda), y los días con hueco en una tira `.tp-dias` L-M-X-J-V-S-D como la de los cursos.
- **Portada limpia (14-dic-2026):** fuera lo que se repetía: la presentación que avanzaba con el scroll (`#pelicula`, `assets/pelicula.js`) y su hoja de apartados (`#explora`), «Qué es ClasUno» y la rejilla de asignaturas (las asignaturas ya están en el buscador de la portada). Texto de la portada más corto y, en «Clase online», las 6 funciones en tarjetas cortas (icono y título). Quedan: portada, garantías, lanzamiento, cómo funciona, comprobados, clase online, resumen, precios, gratis (con el corrector, el plan y entre clases, que solo están aquí) y cierre. De unas 18 pantallas a unas 11.
- **Fluidez (14-dic-2026):** `.seccion` lleva `content-visibility:auto` (el navegador no monta ni dibuja los apartados lejos de la pantalla; ojo: lo que sobresalga de un `.seccion` por arriba o por abajo se corta, así que las decoraciones tienen que quedarse dentro). `movimiento.js` solo recalcula al hacer scroll el paralaje y los iPhone/portátil que están cerca de la pantalla, y detecta antes los tirones para pasar al modo ligero (`html.ligero`: sin cristal difuminado, apariciones sin desenfoque y halos quietos). Las páginas que usan la base de datos se conectan antes a Supabase y a su librería (`preconnect`).
- **Textos cortos (14-dic-2026):** se resumió el texto de toda la web (portada, Dar clases, Kids, Lanzamiento, Ayuda, Cómo se paga, Grupos, buscador, ficha del profe, altas, panel, preguntas frecuentes y pie): una idea por frase y 1-2 frases por párrafo, sin perder cifras, condiciones ni promesas de seguridad y privacidad. No se tocó `legal.html` ni los textos de consentimiento. Al escribir textos nuevos, seguir ese estilo.
- **Calendario que lleva a la clase (14-dic-2026):** cada clase de la lista del calendario (`panel.html`, `filaEvento`) se puede pulsar. La de la familia se despliega con sus datos (profe, cuándo, dónde, estado, último informe) y sus botones; la del profe abre su Inicio en ese día con la clase desplegada; la de un grupo lleva a `grupo.html#calendario`. Las tarjetas «Hoy» y la semana del Inicio de la familia abren el calendario con esa clase ya desplegada (`data-ev-clave`).
- **Corrector para usarlo cada día (14-dic-2026):** en la pantalla de inicio del corrector, `.cx-mio` («Tu progreso»: tres cifras en `.cx-stats`, el fallo que más se repite y la lista `.cx-hist`) va arriba del lateral, y el aviso `.cx-repasar-aviso` arriba del formulario cuando hay repaso. El repaso es una cuarta pantalla (`.cx-repaso`: barra de avance, una tarjeta por ejercicio y pantalla final). Las fotos llevan girar (`.cx-mini-girar`) y la etiqueta `.cx-mini-aviso`. Al final de la corrección, «Llévatelo» (`.cx-llevar`) con imprimir y PDF; lo que se imprime va en `#cx-imprimir` (reglas `@media print` en `estilo.css`).
- **Mensajes como WhatsApp (15-dic-2026):** en el ordenador, lista de chats a la izquierda (foto, nombre, hora del último mensaje y lo último que se dijo, con «Tú:» si fue tuyo; lo más reciente arriba) y la conversación a la derecha. En el móvil (hasta 760 px) primero la lista y, al tocar un chat, la conversación a pantalla completa (`.hilo.movil-abierto`, se lleva al `<body>`), con «‹» para volver (también vale el «Atrás» del móvil). Burbujas con la hora dentro, separador de día («Hoy», «Ayer»…), «colita» en el último mensaje de cada tanda, aviso de no compartir teléfonos como nota amarilla y barra de escribir redonda con botón de enviar. Con el teclado abierto se ajusta a lo que queda de pantalla (`visualViewport`). Cada mensaje en `CHATS` es `[quién, texto, fecha ISO]`.
