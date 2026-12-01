# Correos de cuenta: dónde va cada uno

Supabase → Authentication → Emails → Templates. En cada plantilla, pega el asunto y, en «Message body», el contenido del archivo.

| Plantilla en Supabase | Asunto | Archivo |
|---|---|---|
| Confirm signup | Confirma tu correo para empezar en ClasUno | `supabase/correos/confirmar-cuenta.html` |
| Reset password | Cambia tu contraseña de ClasUno | `supabase/correos/cambiar-contrasena.html` |
| Change email address | Confirma tu nuevo correo en ClasUno | `supabase/correos/cambiar-correo.html` |
| Magic link | Tu enlace para entrar en ClasUno | `supabase/correos/enlace-entrar.html` |
| Invite user | Te han invitado a ClasUno | `supabase/correos/invitacion.html` |
| Reauthentication | Tu código de seguridad de ClasUno | `supabase/correos/reautenticacion.html` |

Estos archivos los genera `generar.ts`: si cambias el diseño, cámbialo allí y vuelve a ejecutarlo (`deno run --allow-write --allow-read generar.ts`).
