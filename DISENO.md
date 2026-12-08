# ClasUno · Diseño y estructura (v5, 8-dic-2026)

Este documento recoge cómo está organizada la web y las piezas comunes del diseño. Antes de inventar un estilo nuevo en una página, mira si ya existe aquí.

## Navegación

**Cabecera** (la pinta `web/assets/comun.js`; en el ordenador, desde 1081 px):
- **Sin cuenta:** Buscar profesor · Grupos de estudio · ClasUno Kids · **Herramientas ▾** · Cómo se paga · Ayuda. A la derecha, el tema, «Dar clases» y «Entrar».
  - El menú **Herramientas** reúne lo que es gratis para todas las familias: Corregir deberes (`deberes.html`), Plan de estudio (`index.html#plan`) y Juegos de Uno (`juegos.html`). Se abre al pasar el ratón o al pulsar, y se cierra con Esc o pulsando fuera.
  - Para añadir un menú desplegable, en `NAV` se pone una entrada con lista: `['#id', 'Título', null, null, [[enlace, título, descripción, icono], …]]`.
- **Familia con la sesión iniciada:** Inicio · Buscar profesor · Grupos de estudio · Corregir deberes · Ayuda.
- **Profe con la sesión iniciada:** Inicio · Calendario · Mensajes · Mi panel.

**Móvil y tableta** (hasta 1080 px): barra de abajo con 5 iconos y la hoja **«Más»**, ordenada por grupos con título:
- sin cuenta: Tu cuenta / Familias / Profes / Ayuda;
- familia: Tus clases / Gratis / Tu cuenta;
- profe: Tus clases / Tu cuenta.

En `MAS` (comun.js), cada texto suelto es el título del grupo que le sigue.

**Pie:** cinco columnas: la marca, Familias, Gratis, Profes y Ayuda.

**Panel** (`panel.html`): el menú lateral va con los mismos grupos que la hoja «Más». En `MENUS`, igual que arriba, cada texto suelto es el título de un grupo. En la tira del móvil, los títulos no se ven.

## Portada (`index.html`)

1. **Portada:** el buscador.
2. **«Así funciona ClasUno»:** la película que avanza con el scroll.
3. La franja de garantías y el aviso del lanzamiento.
4. Los apartados, cada uno con su color (`--ac`) y su número en el índice fijo de arriba:
   - **Qué es ClasUno:** el problema que resuelve, en tres columnas (si buscas profe · si das clases · gratis para todos).
   - **Cómo funciona:** 4 pasos.
   - **Comprobados.**
   - **Clase online.**
   - **Resumen.**
   - **Precios.**
   - **Gratis:** pestañas con el Corrector, el Plan de estudio y la Ayuda entre clases. Cada pestaña conserva su ancla (`#corrector`, `#plan`, `#entre-clases`) y se abre sola al llegar con ella.
   - **Asignaturas.**
5. **Cierre:** una caja con los tres caminos (buscar profe, crear cuenta de familia y dar clases).

En el móvil, las tarjetas de «Qué es», los 4 pasos y las funciones de la clase online van en fila y se pasan con el dedo. Altura de la página: de 18.500 a 15.700 px en el ordenador y de 20.600 a 16.900 px en el móvil.

## Sistema de diseño (`web/assets/estilo.css`)

**Variables:**
- **Colores:** negro por defecto, claro con `data-theme="light"`. `--butano` es el verde de marca y `--tomate` se usa solo para avisos y para el punto del logo.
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

**Piezas comunes:**

| Pieza | Para qué |
|---|---|
| `.cab-pagina` (+ `.centrada`) | Cabecera de las páginas interiores: rejilla, halo, `.pildora`, `h1`, `.entra` y `.ctas`. La usan Ayuda, Legal, Cómo se paga, Dar clases, Lanzamiento y Deberes. |
| `.sec-cab` (+ `.dos`), `.kicker`, `.entradilla` | Cabecera de un apartado dentro de una página. |
| `.boton` (`.sec`, `.peq`, `.placa`, `.rojo` para lo que no tiene vuelta atrás, `.wa` para WhatsApp), `.enlace-btn` | Botones: uno principal por bloque y los demás secundarios. |
| `.hoja` | Tarjeta. |
| `label.campo` + `.entrada` | Campos de formulario. Los `<select>` se convierten solos en desplegables en los que se puede escribir. |
| `.conmutador` | Pestañas en píldora (`role="tablist"`). |
| `.nav-grupo` / `.nav-menu` | Menú desplegable de la cabecera. |
| `.carrusel-movil` | En el móvil (hasta 600 px), una rejilla pasa a ser una fila que se desliza. |
| `.esqueleto`, `.esqueleto-tiles` | Cargando. |
| `.etiqueta`, `.pildora` | Etiquetas pequeñas. |
| `dialog`, `.tostada`, `.error` | Ventanas, avisos breves y errores. |
| `.lista-app`, `.lista-app-tit` | Listas tipo app (hoja «Más», sin conexión). |

**Movimiento:**
- `.aparece`, `data-palabras` y `data-descifra` funcionan con `assets/movimiento.js`.
- Desde la v5 las apariciones son más cortas (0,6–0,75 s) y con menos desplazamiento y desenfoque. El cambio entre páginas dura 0,4 s y no lleva desenfoque.
- Con «reducir movimiento» no se anima nada.

## Reglas para seguir
- Una página nueva empieza con `.cab-pagina` y sus apartados con `.seccion` + `.sec-cab`. No se copian en la página los estilos de rejilla, halo o punto del titular: ya están en `estilo.css`.
- Si una pieza se repite en dos páginas, se sube a `estilo.css` con un nombre en castellano y se anota aquí.
- En el móvil se piensa primero: botones de al menos 44 px de alto y nada que se salga por los lados. Se comprueba a 375 px, 768 px y en el ordenador, con el tema claro y el oscuro.
