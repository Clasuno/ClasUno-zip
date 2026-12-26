# Que los enlaces de clasuno.com se abran en la app

Los correos y las invitaciones a grupos llevan a `https://clasuno.com/…`. Con esto, si el móvil tiene la app, se abren en ella. La app ya está preparada; faltan dos archivos en la web con datos que solo se saben al tener las cuentas. **No se publican con datos inventados**: hasta entonces, los enlaces se abren en el navegador, como ahora.

1. **iPhone.** Copia `apple-app-site-association.plantilla` a `web/.well-known/apple-app-site-association` (sin extensión) y cambia `TEAMID` por el código de tu cuenta de Apple Developer (*Membership* → Team ID).
2. **Android.** Copia `assetlinks.plantilla.json` a `web/.well-known/assetlinks.json` y cambia `HUELLA_SHA256` por la de Google Play → tu app → *Configuración* → **Firma de aplicaciones** → «Huella digital del certificado SHA-256» (la de la *clave de firma de la app*, no la de subida).
3. Publica la web. En `web/_headers` ya está puesto que el archivo de Apple se sirva como JSON.
4. Comprueba que se abren `https://clasuno.com/.well-known/assetlinks.json` y `https://clasuno.com/.well-known/apple-app-site-association` y reinstala la app en el móvil.
