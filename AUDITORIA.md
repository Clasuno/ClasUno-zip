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

---

## Lo que queda, por fases

### Fase 2 · Sistema de diseño (todo en `estilo.css`, una vez para todas las páginas)
1. **Escalas únicas.**
   - Bordes redondeados: 8 / 12 / 18 / 24 / píldora. Hoy hay 23 valores distintos.
   - Títulos de cabecera: todas las páginas con `--t-pagina`. Algunas páginas secundarias tienen títulos más grandes que el inicio.
   - Espaciado de las cabeceras.
2. **Componentes repetidos en varias páginas, que pasan a uno solo:**
   - selector de opciones (10 versiones);
   - deslizador de precio (4 copias);
   - interruptor (3 tamaños);
   - estado vacío (6);
   - cabecera de página con cuadrícula (7 copias);
   - botón de «peligro» (dos colores distintos con el mismo nombre);
   - burbuja de WhatsApp (3 copias).
3. **Iconos.** Unos 100 emojis hacen de icono (📍🔒🎥📷…) y se cambian por los iconos de línea de la web. Queda un solo juego de iconos, con un solo grosor.
4. **Menos efectos.**
   - El brillo que barre los botones, solo en los botones principales.
   - Como mucho un borde animado por pantalla.
   - Menos halos de luz dentro del panel.
5. Quitar del panel los estilos sueltos dentro del HTML (unos 200) y pasarlos a clases.

### Fase 3 y 4 · Rediseño y experiencia
- **Alta de profe:**
  - guardar el borrador mientras se rellena, para no perderlo si se recarga;
  - comprobar en el paso 1 si el correo ya tiene cuenta, no en el 7.
- **Reservar sin cuenta:** recordar la clase elegida (tipo, duración, hueco) después de crear la cuenta.
- **Grupos:**
  - poner primero «Grupos abiertos» y después el bloque de invitar por WhatsApp;
  - el formulario de crear grupo, con el curso del perfil en vez de «3º ESO» fijo.
- **Crear cuenta:** marcar «(opcional)» en el barrio y poner un botón para ver la contraseña. Que los apellidos sean opcionales es decisión vuestra: hoy son obligatorios.
- **El corrector de deberes en el móvil:** la herramienta empieza muy abajo; se puede subir o poner un botón «Subir foto» arriba.
- **Plan de estudio:** no tiene página pública. Los visitantes que pulsan un enlace al plan acaban en «Entrar».
- **Mi panel de familia:** el menú tiene 12 secciones. Se pueden juntar Pagos, Cupones y Ajustes en «Cuenta».

### Fase 5 · Técnica
- **Cargar el mapa (Leaflet) solo cuando se ve.** Hoy frena la carga del inicio, el buscador y el perfil.
- **Letra (Google Fonts):** servirla desde la propia web o cargarla sin bloquear la página.
- **Fotos del inicio y de «Dar clases»:** ponerles medidas y versiones de varios tamaños (`srcset`), para que la página no salte al cargar y sea más ligera en el móvil.
- **Librerías de fuera:** añadirles `integrity` y `defer`.
- Datos para Google en cada ficha de profe (Person y Service), desde `netlify/edge-functions/ficha-profe.js`.
- El texto animado «descifrado» se lee mal con lector de pantalla: hay que darle una copia oculta del texto final.

### Fase 6 · Pruebas
- Probar con cuentas reales:
  - alta de familia → confirmar correo → volver al profe;
  - alta de profe con un correo que ya existe;
  - el «Atrás» dentro de Mi panel.
- Recorrido completo en el iPhone y en Android, dentro de la app (Capacitor).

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
