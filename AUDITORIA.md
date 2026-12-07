# Auditoría de la plataforma (7-dic-2026)

Revisión completa de la web, página a página: en el ordenador y en el móvil, con el tema oscuro y con el claro. Se miraron cuatro cosas: el diseño, los recorridos (registrarse, buscar, reservar), la accesibilidad y el posicionamiento en Google. Las referencias de estilo fueron Apple, Stripe, Linear y Notion, como principios, sin copiarlas.

Se trabaja por fases. Este archivo dice qué se encontró, qué está arreglado y qué falta. **Regla de todas las fases:** no se quita ninguna página ni ninguna función, no se cambian el modelo de negocio, los textos comerciales, las cuentas ni los datos, y la app nativa tiene que seguir funcionando.

---

## Fase 1 · Hecho (7-dic-2026)

### Que nadie pierda lo que estaba haciendo
- **Volver donde estabas tras confirmar el correo.** Antes, una familia pulsaba «Pedir clase», creaba la cuenta, confirmaba el correo… y acababa en un panel vacío, sin rastro del profe. Ahora vuelve a la ficha del profe o al grupo del que venía. Sirve aunque el enlace del correo se abra en otra pestaña. Archivos: `entrar.html` y `confirmar.html`.
- **Crear un grupo sin cuenta:** el formulario se guarda hasta después de confirmar el correo. Antes se perdía al abrir el enlace en otra pestaña. Archivo: `grupos.html`.
- **En Entrar / Crear cuenta**, si vienes de pedir clase o de un grupo, ahora sale «Después vuelves justo donde estabas».
- **Buscador:** el curso, el precio máximo y el orden se guardan en la dirección. Al volver de un perfil, o al compartir el enlace, se ve lo mismo.
- **Buscador:** al escribir «mates el lunes», la lista sale de verdad primero con quien tiene huecos ese día. Antes lo decía pero no lo hacía.

### Errores claros y con salida
- Sin internet, el aviso sale en español («Sin conexión. Revisa internet y vuelve a intentarlo»). Antes salía en inglés: «Failed to fetch».
- **Correo sin confirmar al entrar:** ahora hay enlaces a «Mandarme otro correo» y «Tengo un código».
- **«Ya existe una cuenta con ese correo»:** ahora hay un enlace «Entrar con ese correo», tanto al crear la cuenta de familia como en el alta de profe.
- Los avisos que salen abajo duran más cuanto más largos son, y se quitan tocándolos. Antes desaparecían a los 2,8 s.
- **Alta de profe:** si no se ponía fecha para la videollamada, el texto final salía con un hueco vacío («te viene bien el ___»). Arreglado.

### Ficha del profe en el móvil
- Al bajar por la ficha, una barra con el precio y **«Pedir clase»** queda a mano, justo encima de la barra de abajo. Se esconde cuando ya se ven la caja del precio o el bloque de reservar. Antes, en el móvil, el bloque de reservar quedaba al final, debajo de todo.

### Mi panel
- El botón «Atrás» del navegador y del móvil vuelve a la sección anterior del panel. Antes te sacaba del panel.
- En el móvil, la tira del menú se desliza sola para que se vea la sección en la que estás.

### Tema claro
- Las estrellas y las notas estaban en amarillo sobre blanco y casi no se veían. Ahora usan un dorado oscuro legible (variable `--sol-t`).
- Las sombras eran negras pensadas para el fondo oscuro y ensuciaban el blanco. Ahora se adaptan solas al tema (variable `--sombra-c`). Esto incluye las ventanas emergentes y su fondo.

### Accesibilidad
- Enlace «Saltar al contenido» para quien navega con teclado o con lector de pantalla.
- **Con la hoja «Más» abierta en el móvil,** el tabulador ya no se escapa a la página de detrás.
- La campana dice cuántos avisos hay sin ver.
- **Campos sin nombre:** el filtro de asignatura de Grupos y el chat de la clase ya lo tienen.
- Los botones de cerrar son más grandes y fáciles de tocar.
- El campo activo se ve también en el modo de alto contraste de Windows.

### Google y rendimiento
- `robots.txt` y `sitemap.xml` (en `web/`), con las páginas públicas.
- Cada página pública lleva su dirección principal («canonical»), para que Google no cuente como páginas distintas las direcciones con `?ref=` o `?app=1`.
- **Datos para Google en el inicio:** qué es ClasUno y el buscador de la web (JSON-LD).
- «Mi panel» ya no se puede indexar y su título lleva la marca.
- La mascota Uno se cargaba dos veces en el inicio, Kids, Entrar, alta de profe y Juegos. Ahora una.
- **Uso sin conexión:** la app guarda también los iconos de Android, la página de confirmar y la foto de ejemplo del corrector (`sw.js`, versión 30).

## Fase 2 · Hecho (7-dic-2026): sistema de diseño
- **Una sola escala de redondeos** en `estilo.css`: `--r-xs` 8 · `--r-peq` 12 · `--r-med` 16 · `--r` 18 · `--r-gran` 24 · `--r-pil` píldora. Unos 370 redondeos de todas las páginas usan ya estas variables (antes había 23 valores sueltos). Las cajas grandes de 26 a 32 px pasan a 24: más sobrio. Solo se han dejado a propósito la barra de abajo del móvil, el sobre de «Mira tu correo» y las tarjetas de Kids, que es más juguetona.
- **Títulos con la misma escala.**
  - `--t-cabecera`: el título grande de Ayuda, Legal, Cómo se paga, Dar clases, Kids, Corregir deberes y Lanzamiento. Antes llegaba a 104–128 px, más grande que el del inicio; ahora, como mucho, igual que el inicio (78 px). También con la misma separación entre letras.
  - `--t-bloque`: los títulos de bloque dentro de una página (antes había cinco tamaños distintos).
  - Las ventanas del panel usan `--t-seccion`, como todas las demás.
- **Piezas comunes en `estilo.css`:**
  - el deslizador (`.rango`, antes copiado en tres páginas; Kids pone sus colores encima);
  - el botón de acciones sin vuelta atrás (`.boton.rojo`: era ámbar en un grupo y rojo en el panel; ahora siempre rojo);
  - el botón de WhatsApp (`.boton.wa`, antes copiado en dos páginas).
- **Iconos de línea en vez de emojis** en el buscador, las tarjetas de profe, la ficha del profe y los grupos (📍🔒🌍💻🤝🎁). Se pintan con `U.icono('pin')` desde `comun.js` (también hay candado, mundo, portátil, regalo, prueba, cámara, micro y vídeo, listos para el panel).
- **Menos efectos:** el destello que cruza los botones queda solo en el botón principal, no en los secundarios ni en los pequeños.
- **Colores sueltos de la paleta antigua** en el corrector pasan a las variables (`--tomate`, `--aviso`), así cambian bien con el tema.

### Mi panel (hecho y revisado el 7-dic-2026)
- 13 emojis-icono pasan a iconos de línea (`U.icono`), los interruptores tienen un solo tamaño (también en el buscador) y fuera los halos decorativos.
- Revisado con las cuentas de prueba de familia (Marta) y de profe (Javier), en el ordenador y en el móvil, con los dos temas: ver «Fase 6».
- Los unos 200 estilos sueltos del panel se dejan como están a propósito: funcionan y pasarlos a clases no cambia nada a la vista.

### Queda de la fase 2
- **Estado vacío y selector de opciones:** una sola versión de cada uno. Hay que tocar el HTML de varias páginas.
- **Cabecera con cuadrícula:** hoy está copiada en 7 páginas. Se ve igual en todas, así que solo es orden del código.

---

## Lo que queda, por fases

### Fase 2 · Lo que falta: ver arriba, «Queda de la fase 2»

### Fase 3 y 4 · Hecho (7-dic-2026)
- **Alta de profe con borrador:** lo que se rellena se guarda en ese navegador (30 días) y se recupera al volver, en el mismo paso, con un aviso y un botón «Empezar de cero». La contraseña nunca se guarda: si falta al final, lleva al paso 1 a escribirla. Al terminar el alta, el borrador se borra.
- **Reservar sin cuenta:** al pulsar «Pedir» sin cuenta se guarda la elección (tipo, duración, en persona u online y hueco). Al volver tras crear la cuenta, la ficha la recupera y lleva al botón de pedir.
- **Grupos:** primero «Grupos abiertos» y después el bloque de invitar por WhatsApp. El curso de «Crear grupo» sale del perfil cuando hay un solo hijo con curso (si no, sigue «3º ESO»).
- **Crear cuenta:** el barrio lleva la etiqueta «opcional». Todos los campos de contraseña de la web (entrar, alta de profe, cambiar contraseña en Mi panel) tienen un botón con un ojo para verla.
- **Corrector de deberes en el móvil:** cabecera más compacta, y la zona para subir la foto ya asoma sin bajar.
- **Arreglo:** la página de Grupos de estudio no cargaba los grupos por un error de la fase 2 (el candado de «Privado»). Corregido.
- **Plan de estudio:** revisado. El enlace al plan solo sale a familias con cuenta; los visitantes tienen la sección «Plan de estudio» de la portada. Sin cambios.

### Fase 3 y 4 · Lo que queda
- **Alta de profe:** avisar en el paso 1 si el correo ya tiene cuenta (hoy se sabe en el paso 7). Necesita una consulta nueva en Supabase.
- **Mi panel de familia:** el menú tiene 12 secciones. Se pueden juntar Pagos, Cupones y Ajustes en «Cuenta». Mejor hacerlo cuando revisemos el panel con las cuentas de prueba.
- **Apellidos opcionales:** decisión vuestra. Hoy son obligatorios.

### Fase 5 · Hecho (7-dic-2026): técnica
- **El plano (Leaflet) se carga solo cuando va a verse.** Antes se descargaba en el inicio, el buscador, la ficha del profe y el alta aunque no se mirara. Ahora el inicio no lo descarga nunca (salvo al buscar con tus palabras) y en el buscador del móvil espera a «Ver plano». Mientras llega, se ve un hueco gris animado; si falla la conexión, sale «No se ha podido cargar el plano» con un botón «Reintentar». Está en `web/assets/mapa.js`.
- **Fotos del inicio y de «Dar clases» en varios tamaños** (`srcset`): el móvil baja la versión pequeña. Por ejemplo, la foto de «Dar clases» pasa de 1800 a 800 píxeles de ancho en el móvil.
- **Librerías de fuera con huella de seguridad** (`integrity`): Supabase, el plano y el código QR del cartel. Si alguien cambiara esos archivos en el servidor de origen, el navegador no los ejecutaría. Llevan `?sri=1` en la dirección para no chocar con las copias antiguas que guarda la app.
- **Datos para Google en cada ficha de profe** (schema.org: clase particular, profe, zona y precio), en `netlify/edge-functions/ficha-profe.js`. Solo se ven cuando Netlify esté conectado a GitHub (pendiente de Bruno).
- **Texto «descifrado»:** el lector de pantalla lee la frase entera desde el principio, no las letras que van cambiando.
- **Alta de profe:** el plano del paso 5 marca la zona si ya estaba elegida (por ejemplo, al recuperar el borrador).

### Fase 5 · Lo que no se ha tocado y por qué
- **La letra (Google Fonts)** se sigue cargando igual. Cargarla «sin bloquear» haría que las letras cambiaran de forma en cada página durante un instante. La app ya la guarda en el móvil, así que desde la segunda visita no se descarga.
- **`defer` en las librerías:** no se pone, porque el código de cada página las necesita en orden. Ya están al final de la página, así que no frenan lo que se ve.

### Fase 6 · Pruebas (7-dic-2026)
- **Sin cuenta:** 18 páginas abiertas una a una (inicio, buscador, ficha del profe, grupos, grupo, deberes, kids, cómo se paga, ayuda, legal, lanzamiento, dar clases, juegos, entrar, alta de profe, confirmar, clase online, sin conexión): ninguna da errores.
- **Mi panel de familia (Marta):** las 12 secciones abren sin errores; «Atrás» vuelve a la sección anterior; interruptores de avisos, ojo de la contraseña y menú «Más» del móvil, bien.
- **Mi panel de profe (Javier):** las 11 secciones abren sin errores; el interruptor «Horario completo» tiene el tamaño común; en el móvil se llega a todas las secciones.
- **Arreglado en esta fase:**
  - Mi panel no subía al cambiar de sección: desde abajo de Ajustes, «Mis grupos» se abría enseñando solo el pie.
  - En el móvil no se podía llegar a «Cupones» (invitar a otras familias): ya está en «Más».
  - La etiqueta del barrio en Ajustes se partía en dos líneas: ahora «opcional» y la explicación debajo.
- **No se ha podido ver** (las cuentas de prueba no tienen clases ni solicitudes): los iconos de «Entrar a la clase», «Escribir el informe», online/en persona en las solicitudes y la nota del examen. Se verán la primera vez que Marta pida una clase a Javier.
- [ ] **Lo hacéis vosotros** (crean cuentas o usan contraseñas):
  - alta de familia nueva → confirmar el correo → comprobar que vuelve al profe que estaba mirando;
  - alta de profe con un correo que ya tiene cuenta → debe salir el aviso con «Entrar con ese correo»;
  - recorrido completo en el iPhone y en Android, dentro de la app.

## Lo que funciona bien y no se toca
- La página de confirmar: hay que pulsar un botón (así los antivirus del correo no gastan el enlace) y se puede usar un código de 6 cifras.
- Los mensajes de error de las cuentas, claros y en español.
- **El alta de profe:**
  - pasos con nombre y «Paso n de 7»;
  - campos opcionales marcados;
  - «Seguir sin foto»;
  - vista previa en directo.
- El buscador sin resultados: filtros que se quitan con un clic y «Avisarme».
- La caja de precio del profe: «No se cobra nada hasta que acepta» y un botón que resume la elección.
- Los estados vacíos del panel, cada uno con su siguiente paso.
- El movimiento reducido (para quien lo tiene activado en el móvil) está bien resuelto en toda la web.
