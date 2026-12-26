# Avisos en el móvil (función `push`): guía paso a paso

Mensajes nuevos, solicitudes, clases confirmadas, canceladas o cambiadas de hora, informes y avisos de los grupos, aunque ClasUno esté cerrado.

- La base de datos (`supabase/29-avisos-movil.sql`) decide a quién avisar y llama a esta función.
- La función lo manda por Apple (iPhone), Google (Android) o el navegador (web y web instalada).
- **Nada de esto funciona hasta hacer los pasos.** Mientras tanto, el interruptor no sale en Ajustes.
- Se puede hacer por partes: solo con los pasos 1, 2 y 3 ya van los avisos de la web. El 4 y el 5, cuando se publiquen las apps.

> Las claves solo se pegan en Supabase (y el archivo de Firebase, en Codemagic). Nunca en el chat ni en GitHub.

## 1. Base de datos
Supabase → **SQL Editor** → pega entero `supabase/todo-junto-28-a-30.sql` → **Run**. Tienen que salir 14 filas con «Hecho».

Después, en otra consulta, saca la clave que comparten la base de datos y la función:

```sql
select decrypted_secret from vault.decrypted_secrets where name = 'push_clave';
```

## 2. La función
1. Supabase → **Edge Functions** → *Deploy a new function* → *Via Editor*. Nombre exacto: `push`.
2. Pega entero `supabase/functions/push/index.ts` → **Deploy**.
3. En los ajustes de la función, **desactiva «Verify JWT»** (la función comprueba ella misma quién llama).
4. **Edge Functions → Secrets** → añade `PUSH_CLAVE` con la clave del paso 1.

## 3. Avisos en la web (gratis, sin cuentas)
1. Abre `supabase/functions/push/generar-claves.html` en tu navegador (con doble clic) y pulsa el botón. Las claves se crean en tu ordenador y no se mandan a ningún sitio.
2. Pega las dos en **Secrets**: `VAPID_PUBLICA` y `VAPID_PRIVADA`. Hazlo **una sola vez**: si se cambian, todos tienen que volver a activar los avisos.
3. Entra en clasuno.com con tu cuenta → Mi panel → **Ajustes → Avisos** → activa «Avisos al momento en este dispositivo» → «Mandarme un aviso de prueba».

En el iPhone, la web solo puede avisar si está añadida a la pantalla de inicio (lo pide Apple; iOS 16.4 o más).

## 4. Avisos en la app de Android (Firebase, gratis)
1. **console.firebase.google.com** → crea el proyecto «ClasUno» (sin Google Analytics).
2. *Añadir app* → Android → paquete `com.clasuno.app` → descarga **`google-services.json`**.
3. Ese archivo tiene que ir dentro de la app al compilar. En Codemagic → la app → **Environment variables** → grupo `google_play` → variable `GOOGLE_SERVICES_JSON` con el contenido del archivo **en base64** (marcada como *Secret*). En PowerShell, esto lo copia ya en base64: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("google-services.json")) | Set-Clipboard`
4. Firebase → ⚙ *Configuración del proyecto* → **Cuentas de servicio** → *Generar nueva clave privada*. Descarga un `.json`: **esa sí es secreta**.
5. Supabase → Secrets → `FCM_CUENTA`: pega el contenido entero de ese `.json`. Después borra el archivo del ordenador.

## 5. Avisos en la app del iPhone (hace falta la cuenta de Apple Developer)
1. **developer.apple.com** → *Certificates, Identifiers & Profiles* → **Identifiers** → `com.clasuno.app` → marca **Push Notifications** y **Associated Domains** → *Save*. **Sin esto, la app del iPhone no se compila** (el proyecto ya las pide).
2. **Keys** → **+** → nombre «ClasUno avisos» → marca *Apple Push Notifications service (APNs)* → entorno *Sandbox & Production* → descarga el `.p8`. Solo se puede descargar una vez.
3. Supabase → Secrets:
   - `APNS_CLAVE`: el contenido entero del `.p8`
   - `APNS_KEY_ID`: el código de 10 letras de la clave
   - `APNS_TEAM_ID`: el de tu cuenta (arriba a la derecha, o en *Membership*)
4. En Codemagic, vuelve a traer el perfil de firma (*provisioning profile*): el de antes no lleva los avisos.

Para una app instalada desde Xcode con el cable (no TestFlight), añade `APNS_PRUEBAS` = `1` y quítalo después.

## Si no llega un aviso
- Supabase → Edge Functions → `push` → **Logs**: sale qué ha contestado Apple, Google o el navegador.
- ¿Llama la base de datos? `select * from net._http_response order by created desc limit 5;` · 401 = `PUSH_CLAVE` no coincide.
- ¿Está el móvil apuntado? `select plataforma, creado, visto from public.dispositivos order by visto desc limit 10;`

## Privacidad
En el aviso no va el texto de los mensajes ni el nombre de los hijos, porque se ve en la pantalla bloqueada. Al cerrar sesión o borrar la cuenta, el dispositivo se quita. Los móviles que ya no existen se borran solos.

## Pruebas
`node supabase/functions/push/pruebas/probar.mjs` (Node 22.18 o más): cifrado con el ejemplo oficial, firmas y lo que se manda a cada sitio, con claves inventadas y sin mandar nada a nadie.
