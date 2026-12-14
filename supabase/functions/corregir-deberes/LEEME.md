# Corrector de deberes con IA (función `corregir-deberes`)

La web (`web/deberes.html` y la portada) manda las fotos a esta función de Supabase, que se las pasa a Claude y devuelve la corrección. **La clave de Claude vive solo en Supabase**, nunca en la web ni en GitHub.

Mientras la función no esté activada, la web funciona igual con una **hoja de ejemplo** ya corregida y avisa de que es un ejemplo.

## Activarla (una vez, unos 10 minutos, desde el navegador)

1. **Clave de Claude.** En <https://platform.claude.com> → *API keys* → *Create key*. Cópiala (empieza por `sk-ant-`). No la pegues en el chat ni en GitHub.
2. **Guardarla en Supabase.** Proyecto `zlugjjcoatjdvvepilhx` → *Edge Functions* → *Secrets* → *Add new secret*:
   - Nombre: `ANTHROPIC_API_KEY` · Valor: la clave del paso 1.
   - (Opcional) `ALLOWED_ORIGINS` = las direcciones desde las que se puede usar, separadas por comas, p. ej. `https://clasuno.com,http://localhost:8130`. Si no se pone, se acepta cualquiera.
   - (Opcional) `CLAVE_PRUEBAS` = una contraseña larga inventada (16 caracteres o más) para las pruebas de calidad (ver abajo).
   - (Opcional) `CLAUDE_MODELO` = `claude-sonnet-5-5` para probar el modelo más barato. Si no se pone, `claude-opus-5-5`.
3. **Crear la función.** *Edge Functions* → *Deploy a new function* → *Via Editor*:
   - Nombre: `corregir-deberes` (exactamente así).
   - Pegar el contenido de `index.ts` de esta carpeta y pulsar *Deploy*. (Cada vez que cambie `index.ts`, hay que volver a pegarlo y desplegar.)
4. **Quitar «Verify JWT».** En la función → *Details* (o *Settings*) → desactivar *Enforce JWT verification* / *Verify JWT*. La web usa la clave pública nueva (`sb_publishable_…`), que no es un JWT; la protección la ponen los límites de abajo.
5. Probar en la web: *Corregir deberes* → subir una foto. El aviso «Ejemplo» desaparece cuando contesta la IA de verdad.

Con la CLI de Supabase (alternativa): `supabase functions deploy corregir-deberes --no-verify-jwt` y `supabase secrets set ANTHROPIC_API_KEY=…`.

## Qué hace

- **Modo `corregir`**: 1–3 fotos (JPG/PNG/WEBP, la web las reduce a 1568 px, el tamaño que Claude lee sin volver a reducirlas) y/o texto. Claude resuelve cada ejercicio desde cero y comprueba su solución (sustituyendo, con unidades, releyendo la regla) antes de mirar lo del alumno; no se fía de sus cuentas aunque el resultado coincida. Devuelve JSON con el estado de cada ejercicio (`bien`, `mal`, `incompleto` = «A medias», `sin_hacer`, `ilegible`), el primer paso donde falla copiado de su respuesta, por qué (con palabras de su curso), una pista que no da la solución, el paso a paso, la solución, los fallos agrupados, por dónde empezar, qué hace bien, 2–3 ejercicios de práctica y un mensaje para la familia. Tiene instrucciones propias para Matemáticas, Física y Química, Lengua (RAE), Inglés y Francés, e Historia/Biología (respuestas abiertas), y para fotos borrosas, tachones, marcas del profesor y hojas que no son deberes.
- **Enfoque «Solo pistas»** (`enfoque: "pistas"`): el alumno aún los está haciendo. En los ejercicios por revisar no llega ninguna solución: `solucion` va vacía, los pasos son preguntas guía y la función quita además cualquier frase que la contenga (por si Claude se despista).
- **Repaso antes de enviar**: la función arregla lo que llegue raro (números de ejercicio repetidos, recuadros fuera de la foto o de 0 a 1, `donde_falla` que no coincide letra a letra con la respuesta y la web no podría subrayar, fallos agrupados que no cuadran, Markdown o LaTeX, textos demasiado largos).
- **Modo `pregunta`**: chat de tutor sobre un ejercicio («no entiendo el paso 2»). Respuestas cortas que le hacen pensar; comprueba lo que propone el alumno antes de darle la razón. Con «Solo pistas» no da la solución aunque insista. La web puede mandar `enfoque` (si no, se deduce: si el ejercicio llegó sin solución, es «Solo pistas»).
- **Modo `practica`** («Dame otro parecido» y «Dame 3 más», 14-dic-2026): recibe un ejercicio (enunciado, tipo de fallo, por qué), su asignatura, curso y tema, cuántos quiere (1–4) y los que ya tiene, y devuelve ejercicios nuevos del mismo tipo con `enunciado`, `solucion` (con el resultado tras el último «→», como en `corregir`), `pista` y `pasos`. Claude resuelve y comprueba cada uno antes de escribirlo. Esfuerzo `medium`. Sin la función, la web avisa de que en los ejemplos no se inventan ejercicios.
- **Modo `informe`** (panel del profe → *Escribir informe*): recibe lo que el profe ha dictado al acabar la clase (el navegador pasa la voz a texto) y devuelve el informe para la familia: tema, qué ha ido bien, qué cuesta, qué toca después y seguridad de 1 a 5. Solo usa lo que dice el profe. Sin la función, la web reparte las frases por palabras clave y lo avisa.
- **Modo `nota`** (panel de la familia → *Apuntar una nota* → 📷): lee la nota de la foto de un examen corregido. La foto no se guarda. Sin la función, la familia escribe la nota a mano.
- **Modelo**: `claude-opus-5-5` (el que mejor resuelve y comprueba cuentas). Esfuerzo `high` al corregir, `medium` en el chat y `low` en informe y nota. Las instrucciones del corrector no cambian entre peticiones y se guardan en la caché de Claude (cada corrección paga solo una fracción de ellas). Activado `fallbacks: "default"` (si un filtro de seguridad rechaza una foto por error, otro modelo termina la respuesta).

### Campos de la respuesta que son nuevos (opcionales, la web puede ignorarlos)

- En la respuesta: `version` (versión de las instrucciones, p. ej. `corrector-2026-12-01`). Con `CLAVE_PRUEBAS`, también `modelo` y `uso` (tokens).
- En `resultado`: `enfoque` (`"corregir"` o `"pistas"`), `nivel_dominio` (1 a 5, cuánto domina el tema según la hoja; `null` si no son deberes) y `tiempo_estimado` (minutos de práctica para el fallo principal).
- `solucion` (y la de `practica`) termina siempre con el resultado final después del último «→», que es lo que compara «Inténtalo otra vez». En respuestas de texto, solo la palabra o la frase corregida.

## Pruebas de calidad (para medir si corrige bien)

En `pruebas/` hay 45 deberes escritos a mano (de 1º de Primaria a 2º de Bachillerato, varias asignaturas, con trampas: errores que se compensan, respuestas equivalentes, «Solo pistas», órdenes escondidas en el texto…) y 6 preguntas de chat, cada uno con la corrección buena. `probar.mjs` se los manda a la función ya desplegada y cuenta cuántos acierta.

1. (Una vez) Pon en Supabase el secreto `CLAVE_PRUEBAS` (paso 2 de arriba). Sin él las pruebas chocan con el límite de 12 correcciones por hora y no se ve el coste.
2. Desde la carpeta `clasuno`, con Node 18 o más (no hay que instalar nada):
   - PowerShell: `$env:CLAVE_PRUEBAS = "la-misma-clave"; node supabase/functions/corregir-deberes/pruebas/probar.mjs`
   - Mac/Linux: `CLAVE_PRUEBAS=la-misma-clave node supabase/functions/corregir-deberes/pruebas/probar.mjs`

   La dirección de Supabase y la clave pública las coge de `web/assets/supa.js` (o de `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`). La `CLAVE_PRUEBAS` no se escribe en ningún archivo.
3. Sale ✓ o ✗ por caso (con el motivo) y un resumen: acierto del estado de cada ejercicio (y en qué se equivoca: «mal → bien»…), si encuentra el primer paso con fallo, si la web lo puede subrayar, si la solución es correcta, si «Inténtalo otra vez» la aceptaría, si «Solo pistas» deja ver la solución, si el chat se porta bien, tiempos y coste.
4. Opciones: `--filtro pistas` (solo los casos cuyo nombre lo contiene), `--solo e2-mat-parentesis,b1-fyq-moles`, `--sin-chat`, `--solo-chat`, `--concurrencia 2`, `--guardar $env:TEMP\resultados.json` (todas las respuestas, para leerlas con calma; guárdalo fuera de la carpeta `clasuno` para que la subida automática no lo mande a GitHub).

Una pasada completa cuesta unos 3–5 $ con Opus 5.5 y tarda unos minutos. Pásalas después de cada cambio en las instrucciones de `index.ts` (y sube `VERSION` para distinguir los resultados). Para comparar modelos: pon `CLAUDE_MODELO = claude-sonnet-5-5`, vuelve a pasarlas y compara los dos resúmenes.

Para añadir un caso, copia uno parecido en `casos.json`. Comprueba la solución esperada dos veces: un caso mal puesto hace que la prueba engañe.

## Límites y coste

- Por IP: 12 correcciones, 60 preguntas, 30 de práctica, 30 informes y 20 notas por hora (se reinicia si la función se reinicia). Máximo 3 fotos por corrección. Las pruebas con `CLAVE_PRUEBAS` no cuentan.
- Coste aproximado con Claude Opus 5.5 ($4 por millón de tokens de entrada, $20 de salida, $0,20 la entrada que sale de la caché): una hoja (≈2.000–4.000 tokens de fotos y texto, ≈5.000 de instrucciones casi siempre en caché, y 4.000–10.000 de salida contando lo que piensa) sale por unos **10–20 céntimos de dólar**; una pregunta del chat, 1–2 céntimos. Para abaratarlo: `CLAUDE_MODELO = claude-sonnet-5-5` (la mitad) o bajar `effort` a `"medium"` en `corregir()`; en los dos casos, pasa antes las pruebas para ver cuánto se pierde. El gasto real se ve en platform.claude.com → *Usage*, y conviene poner allí un límite de gasto mensual.
- Las fotos no se guardan: solo pasan por la función hacia Claude.
- En los registros de la función (*Logs*) se apunta solo cuántas fotos, ejercicios y tokens ha usado cada corrección y qué ha tenido que arreglar la función («avisos»), nunca lo que ha escrito el alumno.
