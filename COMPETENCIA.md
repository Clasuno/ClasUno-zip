# ClasUno frente a la competencia

Análisis hecho el 7-dic-2026 a partir de las webs de cada competidor y de las quejas de familias y profes en la OCU, Trustpilot, App Store, GoWork, Glassdoor e Indeed. Las reseñas las escribe cualquiera y nadie las comprueba: sirven para ver qué se repite, no como prueba de cada caso.

**Qué no se pudo consultar:**
- Reddit bloquea las búsquedas automáticas.
- Las fichas de Google Play no cargaron, así que las notas de app son de la App Store.
- **Apprendo** no existe en España: apprendo.es no responde y lo único con ese nombre es una app argentina. En su lugar se ha mirado **Apprentus** (apprentus.es), que es lo más parecido.
- **Habitissimo** ya no tiene sección de clases particulares: hoy es solo de reformas y hogar.

---

## Resumen en una frase

La competencia gana dinero **con cuotas, permanencias y cobros a los profes**, no con que las clases vayan bien. Eso es lo que más quejas les trae. ClasUno cobra solo cuando hay clase, comprueba a cada profe y le cuenta a la familia cómo va su hijo. Si eso se ve claro desde el primer minuto, es la ventaja.

## Quién es quién

| Competidor | Qué es | Cómo gana dinero |
|---|---|---|
| **Superprof** | Tablón de anuncios de profes, el más grande | La familia paga un «Pase Alumno» de 29 €/mes, que se renueva solo, para poder escribir a los profes. El profe puede pagar un «Premium» de 99 €/año. La clase se paga fuera de la web. |
| **Tusclasesparticulares** | Tablón de anuncios (de la empresa Tus Media SL) | «Student Pass» de 8–9 €/mes para la familia. El profe paga por la verificación, por destacar su anuncio y, según reseñas, por escribir a alumnos. |
| **Classgap** | Clases online (de la misma empresa que la anterior) | Comisión al profe del 20–30 % al principio, que baja con el tiempo. Según antiguos profes, se queda entera la primera clase. Bonos de clases. |
| **Apprentus** | Clases presenciales y online | Comisión añadida al precio, de un 15–20 % según una profe. Tiene muy poca presencia: 15 reseñas en Trustpilot. |
| **Preply** | Clases online, sobre todo de idiomas | Se queda la primera clase entera y después del 33 % al 18 %. La familia paga una suscripción que se repone cada 28 días. |
| **GoStudent** | Clases online con profe asignado | Contratos de 4 a 12 clases al mes con permanencia mínima, de 19 a 30 € por clase. |
| **Smartick** | App de matemáticas y lectura, sin profe | Suscripción de unos 40 €/mes que se renueva sola. |
| **Cronoshare** | Portal de presupuestos | El profe paga por ver los datos de cada familia, y el mismo contacto se vende a varios profes. |
| **Wallapop / Milanuncios** | Anuncios entre particulares | Gratis para anunciarse. Milanuncios cobra por destacar el anuncio. |
| **Academias de barrio** | Grupos en un local | Matrícula y mensualidad. |

Otros que salen en las comparativas españolas de 2026 son **WeSmartly** y **TeachApp** (busca profes por barrio). Habría que vigilar TeachApp: es la que más se parece a ClasUno ([Diario de Avisos, 2026](https://diariodeavisos.elespanol.com/canariasenred/donde-encontrar-profesores-particulares-en-espana-las-7-mejores-opciones-de-2026/)).

---

## Sus puntos débiles, de más grave a menos

### 1. Cobros por sorpresa: suscripciones que se renuevan solas, permanencias y bajas imposibles
Es, con diferencia, la queja número uno en la OCU y en Trustpilot.

**Quién lo tiene y la prueba:**
- **Superprof:** 60 reclamaciones en la OCU (19 en el último año) y una nota de **11 sobre 100, «muy mala gestión»**. Casi todas son por cobros mensuales que la familia no esperaba o que siguieron después de darse de baja ([OCU](https://www.ocu.org/reclamar/empresas/superprof/35C2030C-7FB4D6A0E)). En Trustpilot, 13 de 20 reseñas de 1 estrella de octubre a diciembre de 2026 son por lo mismo: creían que pagaban una vez ([Trustpilot](https://www.trustpilot.com/review/superprof.es)).
- **GoStudent:** 67 reclamaciones en la OCU (nota 46/100). Se repite que por teléfono no explicaron la permanencia y luego aparecían contratos de 9 o 12 meses. Hay penalizaciones por irse de 107 €, 240 € y 449 €, y casos que acaban en agencias de cobro ([OCU](https://www.ocu.org/reclamar/empresas/gostudent/B85B15ED-99A9CEEEB), [precios y permanencia](https://www.gostudent.org/es-es/precios)).
- **Tusclasesparticulares:** 49 reclamaciones en la OCU, 24 en el último año, por un cobro de 9 € al mes que no se explicó y bajas difíciles ([OCU](https://www.ocu.org/reclamar/empresas/tusclasesparticulares-tus-media-sl/307FA533-92DA3E6B6)).
- **Preply:** la suscripción se cobra cada 28 días, y si se cancela el mismo día del cobro se cobra igual ([ayuda de Preply](https://help.preply.com/es/articles/4966680-como-funciona-mi-suscripcion-a-preply)).
- **Smartick:** se renueva sola y lo pagado por adelantado no se devuelve ([condiciones](https://www.smartick.es/footer!condicionesServicio.html)).
- **Academias:** bajas que no se tramitan, matrículas que no se devuelven y cursos financiados con un préstamo que sigue al darse de baja ([OCU, reclamaciones a academias](https://www.ocu.org/reclamar/lista-reclamaciones-publicas/problemas-con-la-academia/2d7cc42e6365cc737a)).

**Cómo lo soluciona ClasUno:** sin cuotas ni permanencia. Se paga cada clase y los bonos son opcionales. La cancelación es gratis hasta 24 h antes.

**¿Lo hace ya?** **Sí, en lo que promete**: está en `como-se-paga.html` y en el modelo de negocio de `LEEME.md`. **Pero todavía no se cobra nada**, porque falta montar Stripe (`PENDIENTE.md` → «Antes del 3 de enero»). Al montarlo hay que cumplir la promesa al pie de la letra:
- ningún cobro automático;
- el bono no se renueva solo;
- un correo antes de cada cobro;
- baja y devolución de las clases no usadas en un clic.

### 2. Nadie comprueba de verdad a los profes, y menos para dar clase a menores
**Quién lo tiene y la prueba:**
- **Superprof:** la insignia de verificado es opcional, y sus condiciones dicen que no garantizan lo que ponen los anuncios ([blog de Superprof](https://www.superprof.mx/blog/garantia-seguridad-fiabilidad/)).
- **Tusclasesparticulares:** solo verifica a quien lo paga, unos 15 € al año.
- **Preply:** pide el DNI y un vídeo, pero no el título ([ayuda de Preply](https://help.preply.com/es/articles/4175176-pautas-de-verificacion-de-identidad)).
- **GoStudent:** según quienes han pasado el proceso, es un vídeo y una entrevista, de dificultad baja o media ([Glassdoor](https://www.glassdoor.es/Entrevista/GoStudent-Entrevista-E2895112-RVW60939353.htm)).
- **Wallapop y Milanuncios:** no comprueban nada.
- **Ninguno pide de forma visible el certificado negativo de delitos sexuales.** La ley lo exige a quien trabaja con menores de forma habitual: la LOPIVI, art. 57, que sustituyó al antiguo art. 13.5 de la Ley del Menor ([AEPD](https://www.aepd.es/preguntas-frecuentes/10-menores-y-educacion/FAQ-1053-sobre-certificado-negativo-de-delitos-de-naturaleza-sexual)). Es gratis y se saca al momento en la [web del Ministerio de Justicia](https://www.mjusticia.gob.es/es/ciudadania/tramites/certificado-delitos).

**Cómo lo soluciona ClasUno:** videollamada con cada profe, DNI visto en la llamada, título revisado y certificado obligatorio para dar clase a menores.

**¿Lo hace ya?** **Sí.** Está en el alta (`alta-profe.html`), en la página del equipo (`admin.html`, «Certificado visto»), en la ficha de cada profe (`profe.html`, etiqueta «✓ Certificado para menores») y en la portada. Quedan tres flecos:
- En el alta el certificado sale como **«opcional ahora»**, y el equipo puede publicar a un profe sin él (con un aviso). Para que la promesa sea redonda, ningún profe debería dar clase a menores sin certificado.
- `ayuda.html` promete que el certificado **«se revisa cada año»**, pero no se guarda la fecha ni hay aviso para pedirlo de nuevo. Hay que guardar la fecha y avisar a los 12 meses.
- Hoy todo va por correo y a mano. Con muchos profes no dará abasto: la verificación con un proveedor externo ya está en `PENDIENTE.md` → «Cuando queráis».

### 3. El dinero de la familia no está protegido
**Quién lo tiene y la prueba:**
- **Superprof y Tusclasesparticulares:** la clase se paga fuera de la web, en mano o por Bizum, así que si el profe no aparece nadie responde. En Superprof solo devuelven el Pase si el profe «no está disponible».
- **Wallapop y Milanuncios:** su protección es solo para compraventas con envío. La OCU avisa de que los timos empiezan al sacar la conversación de la app y pedir Bizum ([OCU](https://www.ocu.org/organizacion/prensa/notas-de-prensa/2024/wallapopconsejos011024)).
- **Classgap:** el saldo caduca a los 12 meses (hay un caso de 66 € perdidos) y, pasados 14 días, solo devuelve crédito para gastar en la web ([OCU](https://www.ocu.org/reclamar/lista-reclamaciones-publicas/caducidad-de-saldo/ec3d4421c1161fd5f2)).
- **Preply:** las clases pagadas caducan a los 28 días; hay quejas de que no avisan ([App Store](https://apps.apple.com/es/app/id1352790442)).
- **GoStudent:** las clases que no se reservan en el mes se pierden.

**Cómo lo soluciona ClasUno:** se paga dentro de ClasUno. Si la primera clase no encaja (aviso en 24 h) se devuelve el dinero, y si el profe falta se devuelve todo.

**¿Lo hace ya?** **Prometido, pero falta Stripe** (está en `como-se-paga.html` y en el texto de la reserva de `profe.html`). Además, conviene decidir y escribir dos cosas que la web todavía no dice:
- que las clases de un bono **no caducan**, o que caducan con mucho margen y aviso;
- que si el profe deja al alumno a mitad de un bono, **se devuelve lo que falta**.

### 4. Los profes están quemados: pagan por contactos, les quitan mucha comisión y les multan
Esto le importa a ClasUno porque **sin profes buenos no hay nada que ofrecer a las familias**, y todos estos profes son posibles fichajes.

**Quién lo tiene y la prueba:**
- **Cronoshare:** el profe paga por cada contacto, que se vende hasta a 4 profes, y muchos no contestan nunca. En GoWork tiene un 2/5 con 90 opiniones, el 68 % de una estrella ([GoWork](https://es.gowork.com/cronosharecom-espana/2), [cómo funciona](https://www.cronoshare.com/registrar-empresa)).
- **Tusclasesparticulares:** pagar para escribir a alumnos, sospechas de «alumnos» que son bots y ofertas de empleo que acaban en «hazte premium». En GoWork tiene un 2,6/5 ([GoWork](https://es.gowork.com/tusclasesparticulares-espana)).
- **Superprof:** profes que pagan el Premium y no reciben alumnos ([GoWork](https://es.gowork.com/superprof-espana/2)).
- **Preply:** se queda la primera clase entera y luego hasta el 33 %. Hay una recogida de firmas contra ello ([comisiones](https://help.preply.com/es/articles/4171383-modelo-de-comisiones-de-preply), [Change.org](https://www.change.org/p/preply-com-prevent-preply-from-taking-100-of-trial-course-commissions)). También cambios bruscos del algoritmo y cuentas bloqueadas con el dinero dentro.
- **GoStudent:** el profe no elige su precio, cobra menos de la mitad de lo que paga la familia, no cobra las clases de prueba y tiene una multa de 25 € si falta. Los tutores le dan un 2,7/5 en Glassdoor ([Glassdoor](https://www.glassdoor.es/Opiniones/GoStudent-Profesor-Opiniones-EI_IE2895112.0,9_KO10,18.htm)).
- **Classgap:** pagos retenidos y un mínimo para poder cobrar.

**Cómo lo soluciona ClasUno:**
- Perfil gratis, sin pagar por contactos ni por aparecer.
- El profe pone su precio.
- Comisión que baja: 15 % → 10 % → 5 %, y 5 % para los fundadores hasta el 30-jun-2027.
- La primera clase a prueba se le paga al 50 % aunque no encaje (lo pone ClasUno), y si es gratis, es porque él lo ha elegido.
- Ranking con reglas públicas: 3 reseñas, nota de 4 o más y los últimos 30 días.

**¿Lo hace ya?** **Sí.** Está en `dar-clases.html`, el modelo de negocio de `LEEME.md` y las estadísticas del profe en `panel.html`. Falta lo que depende de Stripe: **cobrar rápido, por ejemplo cada semana, y sin mínimo**. Conviene decirlo en `dar-clases.html` en cuanto esté decidido.

### 5. Detrás no hay nadie: atención al cliente automática o que no contesta
**Quién lo tiene y la prueba:**
- **Superprof:** quejas de que solo contesta una IA, y la ficha de la OCU dice «No responde».
- **Classgap:** semanas sin respuesta o solo mensajes automáticos ([Trustpilot](https://www.trustpilot.com/review/classgap.com)).
- **Preply:** respuestas que parecen de plantilla.
- **Tusclasesparticulares:** 7 días de respuesta media en la OCU.
- **Smartick:** quejas por la atención y por mensajes comerciales insistentes ([Trustpilot](https://es.trustpilot.com/review/smartick.com)).

**Cómo lo soluciona ClasUno:** personas de verdad, con nombre y plazo.

**¿Lo hace ya?** **En parte.** `ayuda.html` promete respuesta por correo en el mismo día (de lunes a sábado) y una llamada si es urgente. Se puede subir un escalón:
- un WhatsApp de ayuda;
- «te contesta Eric o Bruno, no un robot» como mensaje de marca;
- cumplirlo de verdad: con pocas familias al principio es fácil, y es justo lo que más se agradece.

### 6. Los padres no saben qué pasa en las clases
**Quién lo tiene y la prueba:**
- **Superprof, Tusclasesparticulares, Preply y Wallapop/Milanuncios:** no tienen ningún seguimiento; la plataforma desaparece después del contacto.
- **Classgap:** tenía resúmenes de clase, pero hay quejas de que dejaron de llegar.
- **Smartick:** tiene un panel para los padres, pero no hay profe que explique.
- **Academias:** el alumno de un grupo con niveles distintos avanza a un ritmo que no es el suyo, y la familia se entera con las notas ([Educación 3.0](https://www.educaciontrespuntocero.com/formacion/refuerzo-escolar-alumnado/)).

**Cómo lo soluciona ClasUno:**
- Un informe después de cada clase: qué ha ido bien, qué cuesta y qué toca.
- Una gráfica de progreso por asignatura.
- Las notas de los exámenes y la mejora media de los alumnos de cada profe.
- Las pizarras de las clases online guardadas.
- Un plan de estudio hasta el examen.

**¿Lo hace ya?** **Sí, y es lo más diferente de ClasUno.** Está en `panel.html` (Inicio, Informes, Plan de estudio) y en la portada (apartado «Resumen de cada clase»). Falta activar la IA para que el profe dicte el informe por voz y salga ordenado: la clave `ANTHROPIC_API_KEY` está en `PENDIENTE.md` → «Para Bruno». Sin ella, el informe se escribe a mano o se reparte por frases.

### 7. Solo online, lejos y con un profe que no eliges
**Quién lo tiene y la prueba:**
- **GoStudent:** te asigna el profe y es solo online; en la OCU hay quejas de profes con poca disponibilidad que cancelan a última hora.
- **Preply y Classgap:** solo online.
- **Smartick:** ni siquiera tiene profe.
- Según un estudio de EsadeEcPol con datos del INE, **el 47 % de los hogares con hijos en edad escolar paga clases particulares**, y las familias gastaron 2.782 millones de euros el curso 2023/24 ([EsadeEcPol, 2026](https://www.esade.edu/ecpol/es/publicaciones/el-mercado-de-las-clases-particulares-en-espana-entre-2020-y-2024-la-nueva-geografia-social-territorial-y-linguistica-de-la-educacion-en-la-sombra/)). La mayor parte de ese mercado sigue siendo presencial y de barrio.

**Cómo lo soluciona ClasUno:** presencial y online, con un buscador por ciudad y zona, plano, km aproximados y la frase «escríbelo con tus palabras». La familia elige a su profe.

**¿Lo hace ya?** **Sí.** Está en `buscar.html`, `profe.html`, el plano y las 60 ciudades de `assets/datos.js`, y la sala online en `clase.html`. Además, «Avísame cuando tenga hueco» y el tiempo real de respuesta del profe en su ficha atacan lo de «el profe nunca tiene hueco».

### 8. Caro para las familias, o barato pero en grupos grandes y rígidos
**Quién lo tiene y la prueba:**
- **GoStudent:** de 19 a 30 € la clase de 50 minutos, y además con permanencia.
- **Smartick:** unos 40 €/mes, y el precio es su queja más repetida.
- **Academias:** más baratas, pero en grupos grandes con niveles mezclados, con matrícula y con permanencia.
- **Kumon:** unos 70 €/mes con sesiones de 20–30 minutos y fichas, y quejas de que es repetición mecánica ([Consumer](https://www.consumer.es/?p=59100)).

**Cómo lo soluciona ClasUno:** **grupos de estudio de 2 a 4 alumnos del mismo curso y zona**, al 70 %, 58 % o 50 % del precio individual. Es más barato para la familia y el profe gana más por hora. Si solo hay una familia, se da clase individual.

**¿Lo hace ya?** **Sí**: `grupos.html` y `grupo.html`, con la escalera de precios y el botón de invitar por WhatsApp. Es el mejor argumento contra la academia del barrio, y hoy la portada no lo dice con esas palabras. Se puede usar más en la publicidad: «como una academia, pero de 4 como mucho y del mismo curso».

### 9. Perfiles falsos, reseñas que no se pueden creer y timos
**Quién lo tiene y la prueba:**
- **Tusclasesparticulares:** profes que sospechan que algunos «alumnos» son bots.
- **Cronoshare:** quejas de clientes falsos.
- **Superprof:** perfiles sin reseñas. Panda Security avisa de profes falsos en portales de clases que buscan cobrar o robar datos ([Panda Security](https://www.pandasecurity.com/es/mediacenter/ciberestafas-clases-online/)).
- **Wallapop y Milanuncios:** timos por Bizum fuera de la app.

**Cómo lo soluciona ClasUno:**
- Solo se publican profes revisados por el equipo.
- **Solo se puede dejar reseña después de una clase terminada**, y una por familia y profe.
- El chat es interno, y antes de la primera clase avisa si alguien pasa un teléfono o un correo.

**¿Lo hace ya?** **Sí.** Las reseñas están en `supabase/7-resenas.sql` y en `panel.html`, y el aviso del chat en `panel.html`. Habría que decirlo en la ficha del profe: «reseñas solo de familias que han tenido clase».

### 10. La «primera clase gratis» que no lo es
**Quién lo tiene y la prueba:**
- **Preply:** la clase de prueba se paga y el profe no cobra nada de ella.
- **Superprof:** quejas de profes que anuncian la primera clase gratis y luego la cobran.
- **Classgap:** una «prueba gratis» que exigía pagar una suscripción.
- **GoStudent:** la prueba es gratis para la familia, pero el profe no la cobra.

**Cómo lo soluciona ClasUno:** cada profe elige cómo es su primera clase (a prueba con devolución, gratis, con descuento o a precio normal), y se ve claro en su ficha y en el buscador antes de reservar.

**¿Lo hace ya?** **Sí**: `profe.html` y `buscar.html`, y en la base de datos `supabase/14-primera-clase.sql`, que está pendiente de que Bruno lo ejecute.

### 11. Cuando el profe se va, la familia empieza de cero
**Quién lo tiene y la prueba:**
- **Classgap:** profes que dejan el bono a medias.
- **GoStudent:** cambios de profe y poca disponibilidad.
- **Academias:** el profe cambia a mitad de curso; el portal de Consumo del Gobierno recuerda que se puede reclamar si se había anunciado un profe concreto ([DSCA](https://www.dsca.gob.es/es/node/3823)).

**Cómo lo podría solucionar ClasUno:** si un profe deja a un alumno, ClasUno le propone otros profes de la misma asignatura y zona y, **con permiso de la familia, el nuevo profe ve los informes anteriores**, así sabe por dónde va el alumno desde la primera clase. Ninguna plataforma lo hace.

**¿Lo hace ya?** **No.** Los informes y el progreso ya se guardan por alumno (`panel.html` → Informes), así que la base está. Faltaría el aviso cuando un profe deja a una familia y el permiso para pasar el historial.

---

## Ojo: en qué nos ganan ellos
- **Cantidad de profes.** Superprof y Tusclasesparticulares tienen miles en cada ciudad. Una familia que no encuentra profe en su zona no vuelve. La pestaña Barrios de `admin.html` dice dónde faltan: hay que llenar primero esos huecos.
- **Marca y confianza.** GoStudent y Preply gastan mucho en publicidad. ClasUno tiene que ganar por el boca a boca: invitar a otras familias y el cartel con QR de cada profe ya están hechos.
- **Hacienda.** Desde 2024, la norma europea DAC7 obliga a plataformas como ClasUno a informar a Hacienda de lo que cobran sus usuarios por servicios ([El Derecho](https://elderecho.com/plataformas-digitales-informaran-hacienda-ventas-superiores-2-000-euros-o-30-operaciones)). Superprof y los anuncios no cobran las clases, así que no tienen esa obligación sobre ellas. Algunos profes acostumbrados a cobrar en negro preferirán seguir fuera. La comisión que baja ayuda, pero hay que preguntárselo al gestor al montar Stripe.

---

## Top 5: lo que más impacto tendría

1. **Montar los pagos con «cero sorpresas» y decirlo en grande.** Es lo que más daño hace a Superprof, GoStudent y Preply: sus quejas en la OCU son casi todas de cobros. Al montar Stripe:
   - nada se renueva solo;
   - un aviso antes de cada cobro;
   - las clases del bono no caducan (o caducan con mucho margen y aviso), y se devuelven si el profe se va;
   - baja en un clic.

   Después, ponerlo como primer mensaje de la portada y de la publicidad: «Sin cuotas, sin permanencia, sin letra pequeña». Si se quiere comparar con otras marcas por su nombre, que lo revise antes el gestor: la publicidad comparativa tiene que ser objetiva y demostrable.
2. **Convertir el certificado para menores en el gran sello de confianza.** Nadie más lo pide de forma visible, y la ley lo exige.
   - Hacerlo obligatorio antes de dar clase a menores: quitar el «opcional ahora» del alta.
   - Guardar la fecha y pedirlo cada año, como ya promete `ayuda.html`.
   - Explicarlo en la portada y en cada ficha: «Comprobado por ClasUno: videollamada, DNI, título y certificado del Registro de Delitos Sexuales (fecha)».
3. **Fichar a los profes quemados de las otras plataformas.** En `dar-clases.html`, una comparativa sencilla de lo que gana un profe con cada sistema:
   - aquí, sin pagar por contactos ni Premium;
   - comisión del 5 % como fundador;
   - el profe pone su precio y la primera clase a prueba se le paga;
   - sin multas, y cobros cada semana cuando esté Stripe.

   Llevar ese mensaje adonde están esos profes: grupos de profes, facultades de Educación y Magisterio, y los propios profes fundadores con su enlace. Más profes por zona es lo que más necesita ClasUno para abrir.
4. **Vender el seguimiento como lo que nos hace distintos, y activarlo de verdad.**
   - Que Bruno active la IA (`ANTHROPIC_API_KEY`) para que el informe por voz, el corrector y la lectura de notas funcionen con los primeros profes.
   - En la publicidad, enseñar un informe real de después de una clase: «Sabrás qué ha hecho tu hijo en cada clase, no solo cuando lleguen las notas».
   - Añadir la idea del punto 11: si el profe se va, el nuevo profe sabe por dónde va el alumno.
5. **Atención con personas y grupos contra la academia.** Prometer y cumplir «te contesta una persona el mismo día», con un WhatsApp de ayuda. Y anunciar los grupos de 2 a 4 como la alternativa a la academia del barrio: más barato que una clase individual, sin matrícula ni permanencia, y con alumnos del mismo curso.
