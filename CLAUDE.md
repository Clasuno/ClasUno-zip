# ClasUno — reglas para trabajar en este repositorio

Plataforma de clases particulares (profes y familias, Madrid). Web estática en `web/` + Supabase. Lee `LEEME.md` para el detalle del producto y del modelo de negocio. Lo que falta por hacer (en orden) está en `PENDIENTE.md`: mantenlo al día.

## Reglas (obligatorias)
1. **Antes de tocar nada, trae lo último de GitHub**: `git pull` en `main`. Trabajan dos cuentas sobre este mismo repositorio; si no, se pisan los cambios.
2. **Sube los cambios directamente a `main`** (`git add`, `git commit`, `git push`), sin ramas ni pull requests. Cada push se publica solo en la beta.
3. **No trabajes nunca en la carpeta `iberail`** ni en ningún otro proyecto de `Aa - carpeta-agencia`. Es otro negocio. No se lee, no se copia, no se edita.
4. **Contraseñas y claves nunca en el chat ni en GitHub**: ni la contraseña de la base de datos, ni la clave `service_role`, ni archivos `.env`. La única clave que puede ir en el código es la pública (`sb_publishable_…`) de `web/assets/supa.js`.
5. No se pasan zips: todo va por el repositorio.
6. **Al terminar cada sesión de trabajo**, vuelve a traer lo de GitHub. Si el compañero ha subido cambios mientras tanto, combínalos con los tuyos (sin perder nada de ninguno; si chocan en las mismas líneas, junta las dos versiones y avisa) y sube una sola versión con todo. Si no hay cambios suyos, sube igualmente la versión nueva. Así en GitHub siempre está la última versión buena.

## Reparto: Bruno hace los deploys, Supabase y Netlify
**Bruno** se encarga de todo lo que se hace fuera del código: ejecutar SQL en Supabase (SQL Editor), desplegar las funciones de Supabase y poner sus *Secrets*, la configuración de Authentication, Netlify, Brevo, Codemagic y cualquier otro deploy o panel.
- **Si trabajas con Bruno:** las tareas de Supabase, Netlify y deploys son para él. Mira en `PENDIENTE.md` → «Para Bruno» lo que tiene pendiente y, cuando lo haga, márcalo como hecho (✅ con la fecha) en `PENDIENTE.md` y en `LEEME.md`.
- **Si trabajas con el otro socio:** no le pidas que ejecute SQL ni que despliegue. Al terminar, dile qué archivos tiene que pasarle a Bruno (por ejemplo `supabase/12-….sql`) y qué hacer con cada uno, recuérdale que se lo mande y añádelo a «Para Bruno» en `PENDIENTE.md`.

## Estructura
- `web/` — la web (HTML + `assets/` con CSS y JS). Es lo que se publica.
- Estilo del móvil (hasta 760 px): `web/assets/movil.css` y `web/assets/movil.js` (cabeceras); un solo color, el verde: ver `DISENO.md` → «El móvil, segunda fase (v36)». El chat: `web/assets/chat.js` (fotos, documentos, visor) y `web/panel.html`.
- Estilo: `web/assets/estilo.css` (colores en variables; claro por defecto y negro con `data-theme="dark"`). Piezas comunes (cabecera de página, pestañas, menú desplegable, carrusel del móvil…) y orden de la navegación y de la portada: `DISENO.md`. Animaciones: `web/assets/movimiento.js`, que `comun.js` carga solo en todas las páginas; se usan con clases y atributos (`aparece`, `data-escalonado`, `data-contar`, `data-movil-vivo`…, lista al final de `estilo.css`; el iPhone de muestra con la app dentro es `.iphone`). No uses `data-cuenta` para cifras: ese atributo ya lo pone `comun.js` en `<html>`.
- `PRODUCT.md` — usuarios, propuesta y tono, para el diseño. Lo usa `/impeccable` (herramientas de diseño en `.claude/skills/impeccable`; hace falta Node.js).
- `soon/` — página «próximamente».
- `supabase/` — SQL de la base de datos (`0-base-clasuno.sql`, `1-conectar-web.sql`…). Cualquier cambio que se haga en Supabase se anota aquí también.
- `supabase/functions/` — funciones de Supabase (Deno). `corregir-deberes` llama a Claude para el corrector de deberes; la clave `ANTHROPIC_API_KEY` va solo en los *Secrets* de Supabase, nunca en el código.
- `supabase/functions/push` manda los avisos al móvil (Apple, Google y navegadores); claves solo en los *Secrets*. El interruptor y el registro están en `web/assets/avisos.js`. En los avisos nunca van el texto de los mensajes ni nombres de menores.
- `marca/` — iconos del logo.

## Ver en local
Servidor `clasuno-web` (puerto 8130) en `.claude/launch.json`. Usa `.claude/servidor-local.ps1` (PowerShell, no hace falta Node ni Python).

## Subida automática a GitHub
`.claude/subir-cambios.ps1` sube a `main` lo que haya cambiado (trae antes lo del compañero con `pull --rebase`; si choca, no fuerza nada y avisa). Nunca sube `.env` ni los ajustes personales.
Se activa por ordenador con un hook «Stop» en `.claude/settings.local.json` (no va a GitHub), y entonces se ejecuta solo al terminar cada turno de Claude. Para activarlo en otro ordenador Windows, pedir a Claude: «activa la subida automática a GitHub».

## Supabase
Proyecto `zlugjjcoatjdvvepilhx` (organización Clasuno). La seguridad la ponen las reglas RLS. Web publicada: `https://clasuno.com/` (`WEB_PUBLICA` en `web/assets/supa.js`, la usan la app nativa y los enlaces de los correos).
- **Pendiente antes de abrir al público:** volver a activar «Confirm email» (Authentication → Sign In / Providers → Email) con un SMTP propio.

## Lanzamiento
- Altas de profes: desde el 2-dic-2026 a las 12:00. Apertura al público: miércoles 6-ene-2027; acceso anticipado para familias con cuenta: domingo 3-ene-2027. Se cambian solo en `LANZA` (`web/assets/supa.js`). Detalle en `LEEME.md` → «Lanzamiento».
- El equipo ve la web abierta con `?probar=1` o con una cuenta `@clasuno.com`. Página del equipo: `web/admin.html` (necesita `supabase/9-lanzamiento.sql` y `is_admin`).
- Los datos de ejemplo solo valen en `localhost` o con `?demo=1`; en la web publicada salen marcados como ejemplo.
- Verificación de profes: de momento por correo a gestion@clasuno.com y a mano en admin.html. Un sistema tipo Uber queda pendiente hasta que lo pidan.

## Correos
- Todo sale por Brevo: los correos de cuenta (SMTP de Brevo en Supabase, plantillas en `supabase/correos/`, enlaces a `web/confirmar.html`), los avisos (`supabase/11-correos.sql` → función `supabase/functions/correos`) y la publicidad (campañas en Brevo, solo a la lista «Novedades»). Guía: `supabase/correos/LEEME.md`.
- Plantillas con letras del sistema (nada de fuentes web) y botones en tabla, para que se vean bien en Gmail, Outlook y el iPhone. Las claves (Brevo, SMTP, CORREOS_CLAVE) solo en Brevo y en los Secrets de Supabase.

## Cuentas de prueba
- Profe: «Laura Prueba Profe» (`profe.prueba@clasuno.com`), aprobada, Chamberí, Matemáticas y Física.
- Familia: «Marta Prueba Familia» (`familia.prueba@clasuno.com`), hijo Lucas, 3º ESO, Chamberí.
- Profe 2: «Javier Ortega Prueba Profe» (`profe2.prueba@clasuno.com`), Física y Química y Matemáticas, ESO y Bachillerato, Chamberí, 20 €/h. Creado y aprobado el 28-nov-2026 (sale en el buscador).
Las contraseñas no se apuntan aquí.

## App nativa (iPhone y Android)
- `app/` — proyecto Capacitor que lleva dentro la web de `web/`. Detalle y pasos para publicar en `app/LEEME.md`.
- Tras cambiar la web, `cd app && npm run sync` la copia a los proyectos nativos. Lo propio de la app va en `web/assets/nativo.js` (solo se carga dentro de la app).
- Compilación en la nube con `codemagic.yaml` (se publica al crear una etiqueta `app-x.y.z`). Firmas y claves solo en Codemagic, nunca en el repositorio.
