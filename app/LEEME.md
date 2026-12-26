# ClasUno — app nativa (iPhone y Android)

App de verdad para la App Store y Google Play, hecha con **Capacitor 7**. Lleva dentro la misma web de `../web`: lo que se cambia en la web, se cambia en la app al volver a compilar.

## Qué hay aquí
| Archivo / carpeta | Qué es |
|---|---|
| `capacitor.config.json` | Nombre (ClasUno), identificador `com.clasuno.app`, colores, pantalla de arranque, teclado y barra de estado |
| `ios/` | Proyecto de Xcode (iPhone). Permisos en `ios/App/App/Info.plist`: cámara (deberes), fotos, micrófono y dictado, ubicación. Solo en vertical. |
| `android/` | Proyecto de Android Studio. Permisos en `android/app/src/main/AndroidManifest.xml`. Firma para Google Play en `android/app/build.gradle` (lee las variables de Codemagic). |
| `assets/` | Imágenes de origen: icono (`icon-only.png`), icono adaptable de Android (`icon-foreground.png` + `icon-background.png`) y arranque (`splash.png`). Se rehacen con `scripts/imagenes-app.ps1`. |
| `enlaces/` | Plantillas y pasos para que los enlaces de clasuno.com se abran en la app. |
| `scripts/copiar-web.mjs` | Copia `../web` a `www/` sin lo que solo sirve en el navegador (service worker, `sin-conexion.html`, `vista-app.html`, `_headers`). |
| `../codemagic.yaml` | Compilación en la nube (iPhone sin Mac, Android sin Android Studio). |
| `www/`, `node_modules/` | Se generan solos; no van a GitHub. |

## Qué hace distinto dentro de la app (web/assets/nativo.js)
- Pantalla de arranque nativa (fondo oscuro con la C), que se quita con un fundido cuando la página está lista.
- Barra de estado con el color del tema claro/oscuro, también el fondo (en el iPhone salía negra).
- Cámara y galería nativas (`@capacitor/camera`) en todos los botones de foto, con aviso si no hay permiso.
- Avisos push (`@capacitor/push-notifications`): mensajes, solicitudes y cambios de clase. **Están preparados, no conectados:** hacen falta las claves de Apple y Google (`supabase/functions/push/LEEME.md`).
- Copias de seguridad de Android desactivadas: la sesión no sale del móvil.
- Vibración suave al cambiar de sección y en los botones.
- Android: el botón «atrás» cierra lo que haya abierto (hojas, foto, corrección, juego), vuelve a la pantalla anterior y, en Inicio, deja la app en segundo plano.
- Compartir con la hoja del sistema (`navigator.share` y `ClasNativo.compartir`).
- Al abrirla con sesión iniciada, va directa a Mi panel.
- Los enlaces que salen fuera (correos de alta y contraseña, invitaciones a grupos) usan la web publicada: `WEB_PUBLICA` en `web/assets/supa.js` (`https://clasuno.com/`, confirmada el 30-nov-2026). En Supabase → Authentication → URL Configuration, esa dirección tiene que estar en *Redirect URLs*.
- No se instala el service worker ni sale «Instalar la app».
- Recordatorios del propio móvil (`@capacitor/local-notifications`): 1 hora antes de cada clase, la víspera a las 19:00 y el plan de estudio a las 17:00. Se encienden y apagan en Ajustes → Avisos. Funcionan sin conexión y sin configurar nada; los de mensajes nuevos van por los avisos push.
- Guardar e imprimir (`@capacitor/filesystem` y `share`): el cartel, el QR, los ejercicios, el calendario y «Descargar mis datos» se crean como archivo y se abre la hoja del sistema.
- iPhone: se vuelve atrás deslizando (`AppDelegate.swift`). Android 15: `values-v35/styles.xml` evita que la app quede debajo de las barras del sistema.
- En iPhone con iOS anterior a 15.4, las ventanas usan un sustituto propio (`html.sin-dialog`).

## Cambiar algo y volver a meterlo en la app
```
cd app
npm run sync
```
(copia la web y la pasa a `ios/` y `android/`). Para rehacer iconos y arranque: `powershell -File scripts/imagenes-app.ps1` y luego `npm run iconos`.

## Compilar sin Mac (Codemagic) — recomendado
1. Cuenta en **codemagic.io** con GitHub y añadir el repositorio `Clasuno/ClasUno-zip`. Detecta solo `codemagic.yaml`.
2. **iPhone:**
   - Cuenta de **Apple Developer** (99 $/año) a nombre de la empresa.
   - En App Store Connect: crear la app con el identificador `com.clasuno.app`, y una **clave de API** (Usuarios y acceso → Integraciones).
   - En Codemagic → Integrations → App Store Connect: añadir esa clave con el nombre **ClasUno App Store Connect**. En *Code signing identities*, dejar que Codemagic genere el certificado y el perfil de `com.clasuno.app`.
   - Antes, en developer.apple.com → *Identifiers* → `com.clasuno.app`, marcar **Push Notifications** y **Associated Domains**: el proyecto las pide y sin ellas no se firma.
3. **Android:**
   - Cuenta de **Google Play Console** (25 $, una vez).
   - Crear un keystore (Codemagic lo puede generar) y subirlo con el nombre **clasuno_keystore**. **Guardarlo también fuera**: sin él no se puede actualizar la app nunca más.
   - Cuenta de servicio de Google Play con su JSON en un grupo de variables **google_play** (`GCLOUD_SERVICE_ACCOUNT_CREDENTIALS`).
   - Para los avisos push, en ese mismo grupo, `GOOGLE_SERVICES_JSON` (en base64). Sin ella la app se compila igual, pero sin avisos.
4. Para publicar una versión: crear en GitHub una etiqueta `app-1.0.0` (luego `app-1.0.1`…). Codemagic compila y la sube a **TestFlight** (iPhone) y a **prueba interna** de Google Play.
5. Con cada push a `main` que toque `web/` o `app/`, el flujo *Android → APK para probar* deja un `.apk` para instalarlo directamente en un Android.

## Compilar en local (si hay Mac o Android Studio)
- **iPhone (Mac con Xcode):** `cd app && npm ci && npm run ios` → en Xcode, elegir el equipo (Signing & Capabilities) y ▶ para probar en el iPhone conectado; *Product → Archive* para subirla.
- **Android (Android Studio):** `cd app && npm ci && npm run android` → ▶ para probar en el móvil o en el emulador.
- En este PC hay Node, pero no Android Studio ni el SDK de Android (y Java es la 8, hace falta la 21).

## Antes de enviarla a revisión (Apple sobre todo)
- **Borrar la cuenta desde la app** (Apple lo exige): hecho en Ajustes → «Borrar cuenta», pero solo borra de verdad cuando Bruno ejecute `supabase/27-borrar-mi-cuenta.sql`. Hasta entonces manda la petición al equipo.
- **Política de privacidad** en una URL pública (la de `legal.html#privacidad`, con los datos de la empresa ya rellenos) y la ficha de «Privacidad de la app» en App Store Connect: correo, nombre, datos de menores (los da el tutor), ubicación aproximada, mensajes, fotos de deberes.
- **Menores:** la app la usan familias con hijos; marcar la categoría de edad correctamente y no meter publicidad ni seguimiento.
- **Pagos:** las clases son un servicio entre personas, así que pueden cobrarse fuera de la compra integrada de Apple. Nada de vender contenido digital dentro de la app sin la compra de Apple.
- **Cuenta de prueba para el revisor** (familia y profe), con datos rellenos.
- **Capturas:** iPhone 6,9" y 6,5" (y iPad si se deja en iPad), y teléfono para Google Play. Se pueden sacar de `web/vista-app.html` o del simulador.
- Apple rechaza apps que sean «solo una web»: lo que juega a favor es lo nativo que ya hay (cámara, dictado, vibración, compartir, recordatorios, arranque) y los **avisos push**, ya preparados: conviene tenerlos conectados antes de enviarla.
