# Correos de ClasUno: guía paso a paso

Hay tres tipos de correo y los tres salen por **Brevo**, un proveedor de correo europeo:

| Tipo | Ejemplos | Cómo sale |
|---|---|---|
| **De cuenta** | confirmar el correo, cambiar la contraseña, cambiar el correo | Supabase, por el servidor de correo de Brevo |
| **Avisos** | solicitud de clase, clase aceptada, mensaje nuevo, informe, recordatorio, ficha publicada, bienvenida, «estás en la lista» | la base de datos (SQL 11) → función `correos` → API de Brevo |
| **Publicidad** | la apertura, novedades, ofertas | campañas en Brevo, con su editor y la baja automática |

**Por qué fallaba antes en otros sitios:**
- El correo gratuito de Supabase (y casi todos los que vienen de serie) manda **unos 2 correos por hora**, solo a direcciones del equipo, y desde un remitente que acaba en spam.
- Las «fuentes raras» salen cuando el correo usa letras de internet (Google Fonts y parecidas). Gmail y Outlook no las cargan y ponen otra.

**Cómo lo arregla esto:**
- Remitente propio de clasuno.com, con el dominio autenticado (SPF, DKIM y DMARC): los correos llegan a la bandeja de entrada y no a spam.
- Límite de envío subido.
- Plantillas hechas con tablas y con las letras de cada móvil y ordenador, que se ven igual en Gmail, Outlook, el iPhone y Android.

Brevo es gratis hasta 300 correos al día. Si os quedáis cortos, el plan de pago más pequeño cuesta unos 9 € al mes y quita el límite diario.

> Las claves (Brevo, SMTP, CORREOS_CLAVE) solo se pegan en Brevo y en Supabase. Nunca en el chat ni en GitHub.

---

## 1. Cuenta de Brevo y dominio (una vez, unos 20 minutos)
1. Crea la cuenta en **brevo.com** con gestion@clasuno.com.
2. **Autentica el dominio.** En Brevo → menú de tu cuenta → *Senders, Domains & Dedicated IPs* → **Domains** → *Add a domain* → `clasuno.com`. Brevo te enseña 3 o 4 registros DNS (un TXT `brevo-code`, la firma DKIM y DMARC).
   - Añádelos donde se gestiona el DNS de clasuno.com. Si los servidores de nombres (*nameservers*) son de Netlify: Netlify → *Domains* → clasuno.com → *DNS settings* → *Add new record*. Si no, en la web donde comprasteis el dominio.
   - **DMARC**, si Brevo no lo pide tal cual: tipo `TXT`, nombre `_dmarc`, valor `v=DMARC1; p=none; rua=mailto:gestion@clasuno.com`.
   - **SPF:** si ya tenéis uno (por ejemplo, de Google Workspace), **no pongáis otro**: añadid `include:spf.brevo.com` dentro del que hay. Ejemplo: `v=spf1 include:_spf.google.com include:spf.brevo.com ~all`.
   - Espera de 15 minutos a unas horas y pulsa **Authenticate** en Brevo, hasta que salga en verde.
3. **Remitente.** En *Senders* → *Add a sender*: nombre **ClasUno**, correo **avisos@clasuno.com**. Esa dirección tiene que poder recibir el código de Brevo; si no queréis crear el buzón, haced que reenvíe a gestion@. Si preferís no tener avisos@, usad gestion@clasuno.com y cambiad el secreto `CORREO_REMITENTE` del paso 5.

## 2. Correos de cuenta por Brevo (para que lleguen todos y sin límite de 2 por hora)
1. En Brevo → **SMTP & API** → pestaña **SMTP** → *Generate a new SMTP key*. Apunta la clave (no se vuelve a ver) y el **Login** que aparece ahí, del tipo `xxxxx@smtp-brevo.com`.
2. En Supabase → **Authentication → Emails → SMTP Settings** → *Enable Custom SMTP*:
   - Sender email: `avisos@clasuno.com` · Sender name: `ClasUno`
   - Host: `smtp-relay.brevo.com` · Port: `587`
   - Username: el *Login* de Brevo · Password: la clave SMTP
   - Guardar.
3. En Supabase → **Authentication → Rate Limits** → *Rate limit for sending emails*: ponlo en **100 por hora** (o más). Ese es el límite que daba problemas.
4. **Plantillas** (Supabase → Authentication → **Emails → Templates**): en cada una, pega el **asunto** y el **contenido** del archivo de esta carpeta, según `asuntos.md`:
   - Confirm signup → `confirmar-cuenta.html`
   - Reset password → `cambiar-contrasena.html`
   - Change email address → `cambiar-correo.html`
   - Magic link → `enlace-entrar.html`
   - Invite user → `invitacion.html`
   - Reauthentication → `reautenticacion.html`
5. **Authentication → Sign In / Providers → Email:**
   - Activa **Confirm email**.
   - Deja activado *Secure email change*.
   - *Email OTP expiration*: 3600 segundos (una hora).
6. **Authentication → URL Configuration:** *Site URL* `https://clasuno.com`; en *Redirect URLs*, `https://clasuno.com/**`. Los botones de los correos llevan a `https://clasuno.com/confirmar.html`, donde se pulsa «Confirmar». Así los antivirus de Outlook y de las empresas, que abren los enlaces solos, no los gastan.

## 3. Clave de API y listas para los avisos y la publicidad
1. En Brevo → **SMTP & API** → **API Keys** → *Generate a new API key* (nombre: `supabase-correos`). Apúntala.
2. En Brevo → **Contacts → Lists** → crea dos listas: **Lista de espera** y **Novedades**. Apunta el **número (ID)** de cada una (sale en la tabla de listas).
3. En Brevo → **Contacts → Settings → Contact attributes**, crea estos atributos de tipo texto: `TIPO`, `ZONA`, `CURSO`, `ASIGNATURAS`, `ROL`. Sirven para mandar campañas por barrio o por curso. Si no los creas, funciona igual, pero solo con el nombre.

## 4. Base de datos: `supabase/11-correos.sql`
Supabase → SQL Editor → pega **`supabase/11-correos.sql`** → *Run*.
- Crea los avisos automáticos, el registro de lo enviado, los recordatorios diarios y el resumen semanal.
- **Al final enseña una clave larga (CORREOS_CLAVE).** Cópiala para el paso siguiente. Si la pierdes, vuelve a sacarla con: `select decrypted_secret from vault.decrypted_secrets where name = 'correos_clave';`

## 5. Función `correos`
1. Supabase → **Edge Functions** → *Deploy a new function* → *Via Editor* → nombre **`correos`**. Pega el contenido de `supabase/functions/correos/index.ts` → *Deploy*.
2. En la función → *Details* (o *Settings*) → **desactiva «Enforce JWT verification»** (*Verify JWT*). La función comprueba ella misma quién la llama. Con la herramienta de Supabase sería: `supabase functions deploy correos --no-verify-jwt`.
3. Supabase → Edge Functions → **Secrets** → añade:

| Nombre | Valor |
|---|---|
| `BREVO_API_KEY` | la clave de API del paso 3 |
| `CORREOS_CLAVE` | la clave que enseñó el SQL 11 |
| `CORREO_REMITENTE` | `avisos@clasuno.com` (o gestion@…) |
| `CORREO_RESPUESTAS` | `gestion@clasuno.com` (a dónde llegan las respuestas) |
| `BREVO_LISTA_ESPERA` | el número de la lista «Lista de espera» |
| `BREVO_LISTA_NOVEDADES` | el número de la lista «Novedades» |

## 6. Probarlo
1. Entra en **clasuno.com/admin.html** → pestaña **Correos**. En «Estado» tiene que salir todo con ✓.
2. **«Mandarme la prueba»:** te llegan los 12 avisos con datos de ejemplo. Míralos en el móvil y en el ordenador. La primera vez, mira también en spam y márcalos como «No es spam».
3. **«Pasar la lista de espera a Brevo»:** sube a la lista a quien se apuntó antes de activar esto.
4. **Prueba de cuenta:** crea una cuenta de prueba con un correo tuyo de Gmail o de Outlook. Te tiene que llegar «Confirma tu correo» con el diseño de ClasUno; al confirmar, llega la bienvenida.
5. Si algo no llega, mira por orden:
   - **Brevo → Transactional → Logs:** si Brevo lo ha mandado y si lo ha rechazado el destino.
   - **Supabase → Edge Functions → correos → Logs:** errores de la función.
   - **Supabase → Authentication → Logs:** errores de SMTP en los correos de cuenta.
   - **admin.html → Correos → «Últimos avisos enviados»:** lo que la base de datos ha mandado a la función.

---

## Qué avisos hay y cuándo salen
| Aviso | A quién | Cuándo | Se puede quitar en Ajustes |
|---|---|---|---|
| Solicitud de clase | profe | una familia pide clase | «Solicitudes de clase nuevas» |
| Clase aceptada / rechazada | familia | el profe responde | no (es de su clase) |
| Informe de la clase | familia | el profe lo escribe | «Informe después de cada clase» |
| Mensaje nuevo | quien lo recibe | le escriben (como mucho 1 cada 30 min por conversación) | «Mensajes nuevos» |
| Recordatorio | familia y profe | el día antes, a las 18:00 | «Recordatorio el día antes» |
| Resumen semanal | profe | los lunes, a las 8:00 | «Resumen semanal» (desactivado de serie) |
| Ficha publicada | profe | el equipo pulsa «Aprobar y publicar» | no |
| Grupo nuevo en tu zona | familias de esa zona | se crea un grupo público (a partir del 3 de enero) | «Grupos de estudio nuevos en mi zona» |
| Bienvenida | profe o familia | al confirmar la cuenta | no |
| Estás en la lista | quien se apunta | al apuntarse (los profes, no) | — |

Las horas son de Madrid en invierno (en verano, una hora más). Se cambian en el SQL 11, en `cron.schedule`.

## Publicidad (campañas) sin líos
- **Se hace en Brevo:** *Campaigns* → *Create an email campaign*.
- **La plantilla:** crea una con el editor de arrastrar. **Usa letras del sistema** (Arial, Helvetica, Georgia), no fuentes de Google: son las que nunca salen raras. Logo: escribe «clasuno.» con el punto en rojo `#D2492F`; botones en verde `#17694D`. Guárdala como plantilla y reutilízala.
- **A quién:**
  - Solo a la lista **Novedades**: gente que lo ha marcado en Ajustes → Avisos → «Novedades y ofertas».
  - O a la **Lista de espera**, solo para avisar de la apertura, que es lo que pidieron.
  - Nunca a todas las cuentas: la ley (LSSI) pide permiso para la publicidad.
- **El pie:** Brevo pone solo el **enlace de baja** y quita a quien se da de baja. Añade los datos de la empresa (razón social y dirección).
- **Antes de mandar,** *Send a test* a vosotros dos. Mirad el asunto (corto y sin MAYÚSCULAS ni «GRATIS!!!») y que se vea bien en el móvil.
- **Al principio,** volúmenes pequeños. El dominio gana confianza poco a poco y así no acaba en spam.

## Cosas que conviene saber
- Si se cambian las fechas del lanzamiento, cambiarlas también en `private.lanzamiento()` del SQL 11 y volver a ejecutarlo.
- Para ver los avisos sin mandarlos: `cd supabase/functions/correos` y `deno run --allow-env --allow-write --allow-read --allow-net vista-previa.ts carpeta`. Genera un .html por correo.
- Las plantillas de cuenta se generan con `generar.ts` (en esta carpeta). Si cambias el diseño, cámbialo allí, vuelve a ejecutarlo y pega de nuevo los .html en Supabase.
