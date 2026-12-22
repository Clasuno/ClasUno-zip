/* Hojas de ejemplo del corrector de deberes, ya corregidas a mano.
   Las lee assets/deberes.js (Deberes.ejemplos()) y la libreta (assets/cuaderno.js) pinta cada hoja
   «escrita a mano», línea a línea, con las marcas de la corrección encima. No es una foto: es HTML.

   Formato de cada hoja:
   { id, etiqueta, asignatura, curso, titulo, lineas: [{ numero, texto }], resultado }
   · titulo: lo que el alumno escribe arriba de la hoja.
   · lineas: lo que escribió el alumno, una línea por ejercicio, tal cual (con sus fallos).
   · resultado: la corrección, con el mismo formato que devuelve la función «corregir-deberes»
     (el de EJEMPLO en assets/deberes.js). Cada ejercicio.numero coincide con el numero de una línea,
     «donde_falla» es un trozo literal de esa línea y de «respuesta_alumno», y caja = null
     (las posiciones salen del HTML).

   Si se toca algo, rehacer las cuentas y repasar las reglas: los fallos tienen que ser del alumno,
   nunca de la corrección. La hoja «mates-3eso» es la misma que la foto assets/ejemplos/deberes-ejemplo.jpg. */
window.DEBERES_EJEMPLOS = [

  /* ---------- 1. Matemáticas · 3º ESO: ecuaciones (la de la foto) ---------- */
  {
    id: 'mates-3eso',
    etiqueta: 'Mates · 3º ESO',
    asignatura: 'Matemáticas', curso: '3º ESO',
    titulo: 'Ecuaciones — ejercicios para el jueves',
    lineas: [
      { numero: '1', texto: '2x + 6 = 14 → 2x = 14 + 6 → 2x = 20 → x = 10' },
      { numero: '2', texto: '3(x − 2) = 12 → 3x − 6 = 12 → 3x = 18 → x = 6' },
      { numero: '3', texto: 'x/4 + 1 = 3 → x/4 = 2 → x = 8' },
      { numero: '4', texto: '5x − 3 = 2x + 9 → 5x + 2x = 9 − 3 → 7x = 6 → x = 6/7' },
      { numero: '5', texto: 'x² − 5x + 6 = 0 → x = (5 ± √(25 − 24)) / 2 → x = 3, x = 2' },
      { numero: '6', texto: '2x² + 3x − 2 = 0 → x = (−3 ± √(9 − 16)) / 4 → no tiene solución' },
      { numero: '7', texto: '4(x + 1) = 2x → 4x + 1 = 2x → 2x = −1 → x = −1/2' }
    ],
    resultado: {
      es_tarea: true, mensaje: '', asignatura: 'Matemáticas', asig_id: 'mat', curso: '3º ESO', tema: 'Ecuaciones de primer y segundo grado',
      resumen: 'Sabe resolver ecuaciones y usa bien la fórmula general. Casi todos los fallos vienen de los signos: al pasar términos de un lado al otro y dentro de la fórmula.',
      ejercicios: [
        { numero: '1', imagen: 0, caja: null, enunciado: '2x + 6 = 14', respuesta_alumno: '2x = 14 + 6 → 2x = 20 → x = 10', estado: 'mal', solucion: 'x = 4',
          tipo_error: 'Signo al pasar términos', donde_falla: '2x = 14 + 6',
          por_que: 'El 6 está sumando a la izquierda. Al pasarlo a la derecha tiene que pasar restando, y lo has dejado sumando.',
          pista: 'Fíjate en el +6: si está sumando en un lado, ¿cómo pasa al otro lado del igual?',
          pasos: ['Queremos dejar la x sola. Primero quitamos el +6.', 'El +6 está sumando, así que pasa restando: 2x = 14 − 6', 'Restamos: 2x = 8', 'El 2 multiplica a la x, así que pasa dividiendo: x = 8 ÷ 2', 'x = 4. Comprobación: 2·4 + 6 = 14 ✓'], duda: '' },
        { numero: '2', imagen: 0, caja: null, enunciado: '3(x − 2) = 12', respuesta_alumno: '3x − 6 = 12 → 3x = 18 → x = 6', estado: 'bien', solucion: 'x = 6',
          tipo_error: '', donde_falla: '', por_que: 'Has multiplicado el 3 por los dos términos del paréntesis y el −6 ha pasado sumando. Perfecto.', pista: '',
          pasos: ['Quitamos el paréntesis: 3·x − 3·2 = 12 → 3x − 6 = 12', 'El −6 pasa sumando: 3x = 18', 'x = 18 ÷ 3 = 6. Comprobación: 3·(6 − 2) = 12 ✓'], duda: '' },
        { numero: '3', imagen: 0, caja: null, enunciado: 'x/4 + 1 = 3', respuesta_alumno: 'x/4 = 2 → x = 8', estado: 'bien', solucion: 'x = 8',
          tipo_error: '', donde_falla: '', por_que: 'Bien: el 1 pasa restando y el 4, que divide, pasa multiplicando.', pista: '',
          pasos: ['El +1 pasa restando: x/4 = 3 − 1 = 2', 'El 4 está dividiendo, así que pasa multiplicando: x = 2·4 = 8', 'Comprobación: 8/4 + 1 = 3 ✓'], duda: '' },
        { numero: '4', imagen: 0, caja: null, enunciado: '5x − 3 = 2x + 9', respuesta_alumno: '5x + 2x = 9 − 3 → 7x = 6 → x = 6/7', estado: 'mal', solucion: 'x = 4',
          tipo_error: 'Signo al pasar términos', donde_falla: '5x + 2x = 9 − 3',
          por_que: 'Has movido dos términos y a los dos les has dejado el signo como estaba: el +2x pasa a la izquierda restando (−2x) y el −3 pasa a la derecha sumando (+3).',
          pista: 'Cada término que cambia de lado cambia de signo. ¿Cómo queda el 2x al pasar a la izquierda? ¿Y el −3 al pasar a la derecha?',
          pasos: ['Juntamos las x a la izquierda y los números a la derecha.', 'El +2x pasa a la izquierda restando: 5x − 2x', 'El −3 pasa a la derecha sumando: 9 + 3', 'Queda 3x = 12', 'x = 12 ÷ 3 = 4. Comprobación: 5·4 − 3 = 17 y 2·4 + 9 = 17 ✓'], duda: '' },
        { numero: '5', imagen: 0, caja: null, enunciado: 'x² − 5x + 6 = 0', respuesta_alumno: 'x = (5 ± √(25 − 24)) / 2 → x = 3, x = 2', estado: 'bien', solucion: 'x = 3, x = 2',
          tipo_error: '', donde_falla: '', por_que: 'Has sacado bien a, b y c, y has puesto bien el −b (−(−5) = 5). Está perfecto.', pista: '',
          pasos: ['a = 1, b = −5, c = 6', 'Discriminante: b² − 4ac = 25 − 24 = 1', 'x = (5 ± 1) / 2 → x = 3 o x = 2', 'Comprobación: 3² − 5·3 + 6 = 0 ✓'], duda: '' },
        { numero: '6', imagen: 0, caja: null, enunciado: '2x² + 3x − 2 = 0', respuesta_alumno: 'x = (−3 ± √(9 − 16)) / 4 → no tiene solución', estado: 'mal', solucion: 'x = 1/2, x = −2',
          tipo_error: 'Signos en la fórmula general', donde_falla: '√(9 − 16)',
          por_que: 'c vale −2, es negativo. En la fórmula va −4·a·c = −4·2·(−2) = +16, así que dentro de la raíz queda 9 + 16, no 9 − 16. Por ese signo te salía una raíz negativa.',
          pista: 'Escribe a, b y c con su signo antes de usar la fórmula. ¿Cuánto vale c? ¿Qué pasa al multiplicar −4 por un número negativo?',
          pasos: ['a = 2, b = 3, c = −2 (con su signo)', 'Discriminante: b² − 4ac = 9 − 4·2·(−2) = 9 + 16 = 25', '√25 = 5', 'x = (−3 ± 5) / 4', 'x = 2/4 = 1/2  o  x = −8/4 = −2', 'Comprobación con x = −2: 2·4 + 3·(−2) − 2 = 0 ✓'], duda: '' },
        { numero: '7', imagen: 0, caja: null, enunciado: '4(x + 1) = 2x', respuesta_alumno: '4x + 1 = 2x → 2x = −1 → x = −1/2', estado: 'mal', solucion: 'x = −2',
          tipo_error: 'Propiedad distributiva', donde_falla: '4x + 1 = 2x',
          por_que: 'El 4 multiplica a todo el paréntesis, también al 1: 4·(x + 1) = 4x + 4. Solo has multiplicado la x. Lo de después lo has hecho bien.',
          pista: 'Lo que está fuera del paréntesis multiplica a cada término de dentro. ¿Cuánto es 4·1?',
          pasos: ['Quitamos el paréntesis multiplicando el 4 por cada término: 4x + 4 = 2x', 'El 2x pasa a la izquierda restando y el 4 a la derecha restando: 4x − 2x = −4', '2x = −4', 'x = −4 ÷ 2 = −2', 'Comprobación: 4·(−2 + 1) = −4 y 2·(−2) = −4 ✓'], duda: '' }
      ],
      tipos_error: [
        { tipo: 'Signo al pasar términos', ejercicios: ['1', '4'], explicacion: 'Cuando un término cambia de lado del igual, cambia de signo: si suma pasa restando y si resta pasa sumando.' },
        { tipo: 'Signos en la fórmula general', ejercicios: ['6'], explicacion: 'Con c negativo, el −4ac se convierte en una suma. Escribir a, b y c con su signo antes de empezar lo evita.' },
        { tipo: 'Propiedad distributiva', ejercicios: ['7'], explicacion: 'El número de fuera multiplica a todos los términos del paréntesis, no solo al primero.' }
      ],
      por_donde_empezar: 'Empieza por el cambio de signo al pasar términos de un lado al otro: falla en el 1 y en el 4, y es la misma idea que se tuerce en el 6. Con 15 minutos de ejercicios cortos suele quedar resuelto. Después, repasa la propiedad distributiva: en el 2 la hiciste bien y en el 7 se te olvidó multiplicar el 1.',
      lo_que_hace_bien: 'Conoce la fórmula de segundo grado y la aplica con orden (el 5 está perfecto), y escribe cada paso, así que es muy fácil ver dónde está cada fallo.',
      practica: [
        { enunciado: '3x + 5 = 20', solucion: '3x = 20 − 5 = 15 → x = 5' },
        { enunciado: '7x − 4 = 3x + 8', solucion: '7x − 3x = 8 + 4 → 4x = 12 → x = 3' },
        { enunciado: 'x² + 2x − 8 = 0', solucion: 'Discriminante: 4 + 32 = 36 → x = (−2 ± 6) / 2 → x = 2, x = −4' }
      ],
      para_la_familia: 'Va bien con las ecuaciones: entiende el método y escribe los pasos ordenados. Lo que le hace fallar es un despiste concreto con los signos, que se corrige con práctica corta y frecuente.'
    }
  },

  /* ---------- 2. Física y Química · 4º ESO: MRUA, unidades, Newton y densidad ---------- */
  {
    id: 'fyq-4eso',
    etiqueta: 'Física · 4º ESO',
    asignatura: 'Física y Química', curso: '4º ESO',
    titulo: 'Movimiento y fuerzas — problemas para el lunes',
    lineas: [
      { numero: '1', texto: '90 km/h a m/s → 90 · 1000 / 3600 = 25 m/s' },
      { numero: '2', texto: 'v₀ = 54 km/h, v = 0, t = 5 s → a = (0 − 54) / 5 = −10,8 m/s²' },
      { numero: '3', texto: 'v₀ = 20 m/s, a = 4 m/s² → 0 = 20² + 2·4·s → 0 = 400 + 8s → s = −50 m' },
      { numero: '4', texto: 'F neta = 100 − 40 = 60 N → a = F / m = 60 / 20 = 3 m/s²' },
      { numero: '5', texto: 'm = 600 g, V = 750 cm³ → d = V / m = 750 / 600 = 1,25 g/cm³ → se hunde' }
    ],
    resultado: {
      es_tarea: true, mensaje: '', asignatura: 'Física y Química', asig_id: 'fyq', curso: '4º ESO', tema: 'Movimiento (MRUA), fuerzas y densidad',
      resumen: 'Planteas bien los problemas y sabes qué fórmula toca en cada uno. Los fallos están antes de calcular: una velocidad sin pasar a m/s, el signo de la aceleración al frenar y la fórmula de la densidad al revés.',
      ejercicios: [
        { numero: '1', imagen: 0, caja: null, enunciado: 'Pasa 90 km/h a m/s.', respuesta_alumno: '90 · 1000 / 3600 = 25 m/s', estado: 'bien', solucion: '25 m/s',
          tipo_error: '', donde_falla: '', por_que: 'Has multiplicado por 1000 para pasar a metros y dividido entre 3600 para pasar a segundos. Perfecto.', pista: '',
          pasos: ['1 km = 1000 m y 1 h = 3600 s', '90 km/h = 90 · 1000 m / 3600 s = 90 000 / 3600', '= 25 m/s. Atajo: dividir entre 3,6 da lo mismo (90 ÷ 3,6 = 25)'], duda: '' },
        { numero: '2', imagen: 0, caja: null, enunciado: 'Un coche va a 54 km/h y frena hasta pararse en 5 s. ¿Cuál es su aceleración?',
          respuesta_alumno: 'v₀ = 54 km/h, v = 0, t = 5 s → a = (0 − 54) / 5 = −10,8 m/s²', estado: 'mal', solucion: 'a = −3 m/s²',
          tipo_error: 'Unidades sin convertir', donde_falla: 'a = (0 − 54) / 5',
          por_que: 'Has metido la velocidad en km/h en la fórmula, y hay que pasarla antes a m/s, como has hecho en el 1.',
          pista: 'Mira las unidades de cada dato. ¿Están todas en metros y segundos antes de usar la fórmula?',
          pasos: ['Pasamos la velocidad al SI: 54 km/h = 54 · 1000 / 3600 = 15 m/s', 'Datos: v₀ = 15 m/s, v = 0 (se para), t = 5 s', 'a = (v − v₀) / t = (0 − 15) / 5', 'a = −3 m/s². El signo menos indica que frena.'], duda: '' },
        { numero: '3', imagen: 0, caja: null, enunciado: 'Una moto que va a 20 m/s frena a razón de 4 m/s² hasta pararse. ¿Qué distancia recorre mientras frena?',
          respuesta_alumno: 'v₀ = 20 m/s, a = 4 m/s² → 0 = 20² + 2·4·s → 0 = 400 + 8s → s = −50 m', estado: 'mal', solucion: 's = 50 m',
          tipo_error: 'Signo al frenar', donde_falla: 'a = 4 m/s²',
          por_que: 'Si la moto frena, la aceleración va en contra del movimiento y es negativa (a = −4 m/s²); por eso te ha salido una distancia negativa, que no puede ser.',
          pista: '¿La moto gana velocidad o la pierde? Piensa qué signo tiene que llevar su aceleración.',
          pasos: ['Datos con su signo: v₀ = 20 m/s, v = 0 y, como frena, a = −4 m/s²', 'v² = v₀² + 2·a·s → 0 = 20² + 2·(−4)·s → 0 = 400 − 8s', '8s = 400 → s = 400 / 8 = 50 m', 'Comprobación: tarda t = 20 / 4 = 5 s, y s = 20·5 − ½·4·5² = 100 − 50 = 50 m ✓'], duda: '' },
        { numero: '4', imagen: 0, caja: null, enunciado: 'Empujamos una caja de 20 kg con una fuerza de 100 N. El rozamiento con el suelo es de 40 N. ¿Con qué aceleración se mueve?',
          respuesta_alumno: 'F neta = 100 − 40 = 60 N → a = F / m = 60 / 20 = 3 m/s²', estado: 'bien', solucion: 'a = 3 m/s²',
          tipo_error: '', donde_falla: '', por_que: 'Muy bien: has restado el rozamiento para sacar la fuerza neta antes de dividir entre la masa.', pista: '',
          pasos: ['El empuje y el rozamiento van en sentidos contrarios, así que se restan: F neta = 100 − 40 = 60 N', 'Segunda ley de Newton: F neta = m · a', 'a = 60 / 20 = 3 m/s²'], duda: '' },
        { numero: '5', imagen: 0, caja: null, enunciado: 'Un bloque de 600 g ocupa 750 cm³. Calcula su densidad. ¿Flota en agua?',
          respuesta_alumno: 'm = 600 g, V = 750 cm³ → d = V / m = 750 / 600 = 1,25 g/cm³ → se hunde', estado: 'mal', solucion: 'd = 0,8 g/cm³ (flota)',
          tipo_error: 'Fórmula de la densidad', donde_falla: 'd = V / m',
          por_que: 'La densidad es masa entre volumen (d = m / V) y la has puesto al revés, por eso te sale más de 1 g/cm³ y cambia la conclusión.',
          pista: 'La densidad dice cuántos gramos hay en cada cm³. ¿Qué tienes que dividir entre qué?',
          pasos: ['La densidad es masa entre volumen: d = m / V', 'd = 600 g / 750 cm³ = 0,8 g/cm³', 'La densidad del agua es 1 g/cm³', '0,8 < 1: es menos denso que el agua, así que flota'], duda: '' }
      ],
      tipos_error: [
        { tipo: 'Unidades sin convertir', ejercicios: ['2'], explicacion: 'Antes de meter un dato en una fórmula hay que pasarlo al SI: velocidades en m/s, tiempos en s y masas en kg. Si mezclas km/h con segundos, el número que sale no está en m/s².' },
        { tipo: 'Signo al frenar', ejercicios: ['3'], explicacion: 'Si un cuerpo frena, la aceleración va en sentido contrario a la velocidad y lleva signo menos. Una distancia o un tiempo negativos son la señal de que falta ese signo.' },
        { tipo: 'Fórmula de la densidad', ejercicios: ['5'], explicacion: 'La densidad es masa entre volumen (d = m / V): los gramos que hay en cada cm³. Si la calculas al revés, la comparación con el agua (1 g/cm³) también sale al revés.' }
      ],
      por_donde_empezar: 'Empieza por una costumbre: antes de usar una fórmula, escribe los datos en el SI (metros, segundos, kilogramos) y con su signo; si algo frena, su aceleración es negativa. Eso habría evitado los fallos del 2 y del 3. Después, repasa que la densidad es masa entre volumen: piensa en «gramos por cada cm³».',
      lo_que_hace_bien: 'Sabes pasar de km/h a m/s (el 1 está perfecto) y en el 4 has restado el rozamiento para sacar la fuerza neta, que es justo donde más se suele fallar.',
      practica: [
        { enunciado: 'Un coche va a 72 km/h y frena hasta pararse en 4 s. ¿Cuál es su aceleración?', solucion: '72 km/h = 72 · 1000 / 3600 = 20 m/s → a = (0 − 20) / 4 = −5 m/s²' },
        { enunciado: 'Un ciclista va a 10 m/s y frena a razón de 2 m/s² hasta pararse. ¿Qué distancia recorre?', solucion: 'a = −2 m/s² → 0 = 10² + 2·(−2)·s → 0 = 100 − 4s → s = 25 m' },
        { enunciado: 'Una piedra de 270 g ocupa 100 cm³. ¿Cuál es su densidad? ¿Flota en agua?', solucion: 'd = m / V = 270 / 100 = 2,7 g/cm³. Es mayor que la del agua (1 g/cm³), así que se hunde → 2,7 g/cm³' }
      ],
      para_la_familia: 'Entiende la física del tema y sabe qué fórmula usar en cada problema. Lo que le resta puntos es no preparar los datos antes de calcular (unidades y signos), algo que se corrige con un método fijo y unos cuantos problemas.'
    }
  },

  /* ---------- 3. Inglés · 2º ESO: present simple, present perfect, irregulares y comparativos ---------- */
  {
    id: 'ingles-2eso',
    etiqueta: 'Inglés · 2º ESO',
    asignatura: 'Inglés', curso: '2º ESO',
    titulo: 'English homework — Unit 4',
    lineas: [
      { numero: '1', texto: 'My sister watch TV every evening.' },
      { numero: '2', texto: "He doesn't like fish." },
      { numero: '3', texto: 'go → went, buy → buyed, take → took, make → made' },
      { numero: '4', texto: 'I visited London last summer.' },
      { numero: '5', texto: 'I have never ate sushi.' },
      { numero: '6', texto: 'My house is bigger than yours.' },
      { numero: '7', texto: 'This film is better than the book.' }
    ],
    resultado: {
      es_tarea: true, mensaje: '', asignatura: 'Inglés', asig_id: 'ing', curso: '2º ESO', tema: 'Present simple, present perfect, verbos irregulares y comparativos',
      resumen: 'Los comparativos te salen perfectos y sabes cuándo va past simple. Los fallos vienen de los verbos irregulares, que todavía no tienes memorizados (pasado y participio), y de un despiste con la -s de la tercera persona.',
      ejercicios: [
        { numero: '1', imagen: 0, caja: null, enunciado: 'My sister ___ (watch) TV every evening.', respuesta_alumno: 'My sister watch TV every evening.', estado: 'mal', solucion: 'My sister watches TV every evening.',
          tipo_error: 'Tercera persona (-s)', donde_falla: 'watch',
          por_que: 'Con she (tu hermana) el verbo en presente lleva -s, y como «watch» acaba en -ch se añade -es: watches.',
          pista: '¿Quién hace la acción? Si es he, she o it, ¿qué le pasa al verbo en presente?',
          pasos: ['El sujeto es «my sister» = she (tercera persona del singular).', 'En present simple, con he, she, it el verbo lleva -s.', 'Si el verbo acaba en -ch, -sh, -s, -x u -o, se añade -es: watch → watches.', 'My sister watches TV every evening.'], duda: '' },
        { numero: '2', imagen: 0, caja: null, enunciado: 'He ___ (not / like) fish.', respuesta_alumno: "He doesn't like fish.", estado: 'bien', solucion: "He doesn't like fish.",
          tipo_error: '', donde_falla: '', por_que: "Perfecto: en negativa la -s va en «doesn't» y el verbo se queda sin -s (like, no likes).", pista: '',
          pasos: ["En negativa, con he, she, it se usa doesn't + el verbo sin -s.", "He doesn't like fish."], duda: '' },
        { numero: '3', imagen: 0, caja: null, enunciado: 'Write the past simple of: go, buy, take, make.', respuesta_alumno: 'go → went, buy → buyed, take → took, make → made', estado: 'mal', solucion: 'went, bought, took, made',
          tipo_error: 'Verbos irregulares', donde_falla: 'buyed',
          por_que: '«Buy» es irregular: su pasado no se forma con -ed, sino que es «bought».',
          pista: '¿«Buy» es un verbo regular o irregular? Búscalo en la lista de verbos irregulares del libro.',
          pasos: ['Los verbos regulares hacen el pasado con -ed; los irregulares hay que aprendérselos.', 'go → went ✓, take → took ✓, make → made ✓', 'buy → bought (no «buyed»)', 'Solución: went, bought, took, made'], duda: '' },
        { numero: '4', imagen: 0, caja: null, enunciado: 'I ___ (visit) London last summer.', respuesta_alumno: 'I visited London last summer.', estado: 'bien', solucion: 'I visited London last summer.',
          tipo_error: '', donde_falla: '', por_que: 'Muy bien: «last summer» es un tiempo que ya ha terminado, así que va en past simple.', pista: '',
          pasos: ['«Last summer» dice cuándo pasó, y ese tiempo ya ha terminado.', 'Con un tiempo terminado (yesterday, last…, ago, in 2020) se usa past simple, no present perfect.', 'I visited London last summer.'], duda: '' },
        { numero: '5', imagen: 0, caja: null, enunciado: 'I have never ___ (eat) sushi.', respuesta_alumno: 'I have never ate sushi.', estado: 'mal', solucion: 'I have never eaten sushi.',
          tipo_error: 'Verbos irregulares', donde_falla: 'ate',
          por_que: 'Después de «have» va el participio (la tercera columna de la lista), no el pasado: eat – ate – eaten.',
          pista: 'Con have o has se usa la tercera columna de la lista de irregulares. ¿Cuál es la de «eat»?',
          pasos: ['El present perfect se forma con have / has + participio.', '«Eat» es irregular: eat – ate – eaten. «Ate» es el pasado y «eaten», el participio.', 'I have never eaten sushi.'], duda: '' },
        { numero: '6', imagen: 0, caja: null, enunciado: 'My house is ___ (big) than yours.', respuesta_alumno: 'My house is bigger than yours.', estado: 'bien', solucion: 'My house is bigger than yours.',
          tipo_error: '', donde_falla: '', por_que: 'Bien: «big» acaba en consonante + vocal + consonante, así que dobla la g antes de -er.', pista: '',
          pasos: ['Adjetivo corto (una sílaba): se añade -er y luego than.', 'Si acaba en consonante + vocal + consonante, se dobla la última letra: big → bigger.', 'My house is bigger than yours.'], duda: '' },
        { numero: '7', imagen: 0, caja: null, enunciado: 'This film is ___ (good) than the book.', respuesta_alumno: 'This film is better than the book.', estado: 'bien', solucion: 'This film is better than the book.',
          tipo_error: '', donde_falla: '', por_que: 'Perfecto: «good» es irregular y su comparativo es «better», no «more good».', pista: '',
          pasos: ['«Good» es un adjetivo irregular: good – better – the best.', 'This film is better than the book.'], duda: '' }
      ],
      tipos_error: [
        { tipo: 'Verbos irregulares', ejercicios: ['3', '5'], explicacion: 'Los verbos irregulares no hacen el pasado con -ed y tienen tres formas que hay que saberse: infinitivo, pasado y participio (eat – ate – eaten). Con have o has va siempre la tercera.' },
        { tipo: 'Tercera persona (-s)', ejercicios: ['1'], explicacion: 'En present simple, en las frases afirmativas, con he, she, it el verbo lleva -s (o -es si acaba en -ch, -sh, -s, -x u -o).' }
      ],
      por_donde_empezar: 'Empieza por los verbos irregulares: fallas en el 3 y en el 5. Repasa cada día 10 verbos de la lista diciendo en voz alta las tres formas (buy – bought – bought, eat – ate – eaten). Después, en cada frase en presente pregúntate: ¿el sujeto es he, she o it?',
      lo_que_hace_bien: 'Los comparativos, incluso los difíciles: bigger con doble g y better en vez de «more good». Y sabes que con «last summer» va past simple, no present perfect.',
      practica: [
        { enunciado: 'Write the past simple and the past participle: buy, eat, write.', solucion: 'buy – bought – bought; eat – ate – eaten; write – wrote – written' },
        { enunciado: 'She has never ___ (see) the sea.', solucion: 'She has never seen the sea (see – saw – seen) → seen' },
        { enunciado: 'My brother ___ (go) to school by bus.', solucion: '«Go» acaba en -o, así que añade -es: My brother goes to school by bus → goes' }
      ],
      para_la_familia: 'Va bien en inglés: entiende la gramática de la unidad y los comparativos le salen solos. Lo que le falla es memorizar los verbos irregulares; repasar unos pocos cada día, en voz alta, funciona mejor que estudiarlos todos de golpe.'
    }
  },

  /* ---------- 4. Lengua · 1º ESO: acentuación, b/v, h, sujeto y clases de palabras ---------- */
  {
    id: 'lengua-1eso',
    etiqueta: 'Lengua · 1º ESO',
    asignatura: 'Lengua', curso: '1º ESO',
    titulo: 'Lengua — ortografía y gramática',
    lineas: [
      { numero: '1', texto: 'Tildes: árbol, canción, exámen, música, fue' },
      { numero: '2', texto: 'camión → aguda, fácil → llana, pájaro → esdrújula, reloj → llana' },
      { numero: '3', texto: 'b / v: escribir, cantaba, nuevo, tuvo' },
      { numero: '4', texto: 'h: hueso, hielo, ¡hola! (saludo), una ola del mar' },
      { numero: '5', texto: 'Me gustan las fresas → Sujeto: Me / Predicado: gustan las fresas' },
      { numero: '6', texto: 'Mi → determinante, gato → sustantivo, duerme → verbo, mucho → adverbio' }
    ],
    resultado: {
      es_tarea: true, mensaje: '', asignatura: 'Lengua', asig_id: 'len', curso: '1º ESO', tema: 'Acentuación, b/v, h, sujeto y predicado y clases de palabras',
      resumen: 'Tienes muy bien la b/v, la h y las clases de palabras. Lo que falla es la acentuación: conoces las reglas, pero a veces no aciertas con la sílaba que suena más fuerte. Y en sintaxis, buscas el sujeto al principio de la oración en vez de buscar la palabra que concuerda con el verbo.',
      ejercicios: [
        { numero: '1', imagen: 0, caja: null, enunciado: 'Pon tilde donde haga falta: arbol, cancion, examen, musica, fue.', respuesta_alumno: 'árbol, canción, exámen, música, fue', estado: 'mal', solucion: 'árbol, canción, examen, música, fue',
          tipo_error: 'Reglas de acentuación', donde_falla: 'exámen',
          por_que: '«Examen» es llana (e-xa-men) y termina en -n, y las llanas acabadas en vocal, -n o -s no llevan tilde.',
          pista: 'Separa «examen» en sílabas y busca la que suena más fuerte. ¿Qué dice la regla para ese tipo de palabra cuando acaba en -n?',
          pasos: ['Busca la sílaba que suena más fuerte: e-xa-men → «xa», la penúltima. Es llana.', 'Las llanas llevan tilde solo si no acaban en vocal, -n o -s.', '«Examen» acaba en -n, así que no lleva tilde.', 'Ojo: el plural, «exámenes», sí la lleva, porque es esdrújula.', 'Solución: árbol, canción, examen, música, fue (las palabras de una sílaba, como «fue», no llevan tilde).'], duda: '' },
        { numero: '2', imagen: 0, caja: null, enunciado: 'Clasifica en agudas, llanas y esdrújulas: camión, fácil, pájaro, reloj.', respuesta_alumno: 'camión → aguda, fácil → llana, pájaro → esdrújula, reloj → llana', estado: 'mal', solucion: 'camión: aguda, fácil: llana, pájaro: esdrújula, reloj: aguda',
          tipo_error: 'Reglas de acentuación', donde_falla: 'reloj → llana',
          por_que: '«Reloj» suena fuerte en la última sílaba (re-loj), así que es aguda; no lleva tilde porque acaba en -j, no en vocal, -n o -s.',
          pista: 'Que una palabra no lleve tilde no significa que sea llana. Dila en voz alta dando una palmada en cada sílaba: ¿cuál suena más fuerte?',
          pasos: ['Para clasificar, mira qué sílaba suena más fuerte, no si lleva tilde.', 'Re-loj: suena fuerte la última sílaba, así que es aguda.', 'No lleva tilde porque las agudas solo la llevan si acaban en vocal, -n o -s, y «reloj» acaba en -j.', 'Solución: camión, aguda; fácil, llana; pájaro, esdrújula; reloj, aguda.'], duda: '' },
        { numero: '3', imagen: 0, caja: null, enunciado: 'Completa con b o v: escri_ir, canta_a, nue_o, (él) tu_o.', respuesta_alumno: 'escribir, cantaba, nuevo, tuvo', estado: 'bien', solucion: 'escribir, cantaba, nuevo, tuvo',
          tipo_error: '', donde_falla: '', por_que: 'Todas bien: escribir (verbos en -bir), cantaba (terminación -aba), nuevo (adjetivos en -evo) y tuvo (pasado de tener).', pista: '',
          pasos: ['escribir: los verbos acabados en -bir van con b (menos hervir, servir y vivir).', 'cantaba: la terminación -aba de este pasado va siempre con b.', 'nuevo: los adjetivos acabados en -avo, -evo, -ivo van con v.', 'tuvo: el pasado de tener, estar y andar va con v (tuve, estuvo, anduvo).'], duda: '' },
        { numero: '4', imagen: 0, caja: null, enunciado: 'Completa con h si hace falta: _ueso, _ielo, ¡_ola! (saludo), una _ola del mar.', respuesta_alumno: 'hueso, hielo, ¡hola! (saludo), una ola del mar', estado: 'bien', solucion: 'hueso, hielo, ¡hola!, una ola del mar',
          tipo_error: '', donde_falla: '', por_que: 'Muy bien: «hueso» y «hielo» llevan h porque empiezan por hue- y hie-, y has distinguido «hola» (saludo) de «ola» (del mar).', pista: '',
          pasos: ['Las palabras que empiezan por hue-, hie-, hui- y hia- llevan h: hueso, hielo.', '«Hola» es el saludo y lleva h; «ola» es la del mar y va sin h.', 'Solución: hueso, hielo, ¡hola!, una ola del mar.'], duda: '' },
        { numero: '5', imagen: 0, caja: null, enunciado: 'Separa el sujeto y el predicado: «Me gustan las fresas».', respuesta_alumno: 'Sujeto: Me / Predicado: gustan las fresas', estado: 'mal', solucion: 'Sujeto: las fresas. Predicado: me gustan.',
          tipo_error: 'Buscar el sujeto', donde_falla: 'Sujeto: Me',
          por_que: 'El sujeto es la parte que concuerda con el verbo: «gustan» está en plural porque lo que gusta son «las fresas».',
          pista: 'Cambia «gustan» por «gusta». ¿Qué otra parte de la oración tienes que cambiar para que suene bien?',
          pasos: ['Buscamos el verbo: «gustan».', 'Le preguntamos: ¿qué gusta? → las fresas.', 'Comprobamos: si lo pasamos a singular, cambian los dos: «Me gusta la fresa».', 'Sujeto: las fresas. Predicado: me gustan.', '«Me» nunca puede ser sujeto: es un pronombre que hace de complemento.'], duda: '' },
        { numero: '6', imagen: 0, caja: null, enunciado: 'Di la clase de cada palabra: «Mi gato duerme mucho».', respuesta_alumno: 'Mi → determinante, gato → sustantivo, duerme → verbo, mucho → adverbio', estado: 'bien', solucion: 'Mi: determinante, gato: sustantivo, duerme: verbo, mucho: adverbio',
          tipo_error: '', donde_falla: '', por_que: 'Perfecto, y muy bien visto que «mucho» es adverbio: acompaña al verbo y dice cuánto duerme.', pista: '',
          pasos: ['Mi: determinante (posesivo), acompaña al sustantivo.', 'gato: sustantivo, nombra un animal.', 'duerme: verbo (dormir).', 'mucho: adverbio, dice cuánto duerme.'], duda: '' }
      ],
      tipos_error: [
        { tipo: 'Reglas de acentuación', ejercicios: ['1', '2'], explicacion: 'Primero hay que encontrar la sílaba que suena más fuerte y después aplicar la regla: las agudas llevan tilde si acaban en vocal, -n o -s; las llanas, si no acaban así; las esdrújulas, siempre. Una palabra sin tilde puede ser aguda (reloj).' },
        { tipo: 'Buscar el sujeto', ejercicios: ['5'], explicacion: 'El sujeto no siempre va al principio. Es la parte que concuerda con el verbo: si cambias el verbo a singular o a plural, el sujeto tiene que cambiar con él.' }
      ],
      por_donde_empezar: 'Empieza por la acentuación: fallas en el 1 y en el 2 por lo mismo, decidir si la palabra es aguda, llana o esdrújula. Lee palabras en voz alta dando una palmada en cada sílaba y marca la fuerte antes de pensar en la tilde. Después, practica oraciones con el sujeto detrás del verbo (me gusta, me encanta, me duele).',
      lo_que_hace_bien: 'Aplicas bien las reglas de b/v (escribir, cantaba, nuevo, tuvo) y distingues «hola» de «ola». También sabes que «fue» no lleva tilde, algo en lo que se equivoca mucha gente.',
      practica: [
        { enunciado: 'Pon tilde donde haga falta: joven, jovenes, salon, util, lampara.', solucion: 'joven, jóvenes, salón, útil, lámpara' },
        { enunciado: 'Clasifica en agudas, llanas y esdrújulas: papel, lunes, sábado, feliz.', solucion: 'papel: aguda; lunes: llana; sábado: esdrújula; feliz: aguda' },
        { enunciado: 'Busca el sujeto: «A mi hermano le duelen las muelas».', solucion: 'Concuerda con «duelen»: en singular sería «le duele la muela» → las muelas' }
      ],
      para_la_familia: 'Va bien en la ortografía de las letras (b/v, h) y en gramática básica. Le cuesta la acentuación, que se trabaja muy bien leyendo en voz alta y marcando la sílaba fuerte, y encontrar el sujeto cuando no está al principio.'
    }
  },

  /* ---------- 5. Matemáticas · 4º Primaria: fracciones, restas con llevadas, multiplicar y un problema ---------- */
  {
    id: 'mates-4primaria',
    etiqueta: 'Mates · 4º Primaria',
    asignatura: 'Matemáticas', curso: '4º Primaria',
    titulo: 'Deberes de mates — para el miércoles',
    lineas: [
      { numero: '1', texto: 'Pizza de 8 trozos, me como 3 → 3/8' },
      { numero: '2', texto: '¿1/2 o 1/4? → 1/4 es más grande porque 4 es más que 2' },
      { numero: '3', texto: '451 − 126 = 325' },
      { numero: '4', texto: '504 − 267 = 347' },
      { numero: '5', texto: '34 × 26 = 204 + 680 = 884' },
      { numero: '6', texto: 'Datos: 20 €, 3 cuadernos de 4 € → 3 × 4 = 12 €' }
    ],
    resultado: {
      es_tarea: true, mensaje: '', asignatura: 'Matemáticas', asig_id: 'mat', curso: '4º Primaria', tema: 'Fracciones, restas con llevadas, multiplicaciones y problemas',
      resumen: 'Las fracciones sencillas y las multiplicaciones te salen muy bien. Hay que repasar dos cosas: qué fracción es más grande y acordarte de la que te llevas en las restas. Y en el problema, ¡solo te ha faltado el último paso!',
      ejercicios: [
        { numero: '1', imagen: 0, caja: null, enunciado: 'Una pizza tiene 8 trozos iguales y te comes 3. ¿Qué fracción de la pizza te has comido?', respuesta_alumno: '3/8', estado: 'bien', solucion: '3/8',
          tipo_error: '', donde_falla: '', por_que: '¡Muy bien! Abajo va en cuántos trozos se parte la pizza y arriba cuántos te comes.', pista: '',
          pasos: ['El número de abajo (denominador) dice en cuántas partes iguales se parte: 8.', 'El número de arriba (numerador) dice cuántas partes coges: 3.', 'Te has comido 3/8 de la pizza.'], duda: '' },
        { numero: '2', imagen: 0, caja: null, enunciado: '¿Qué fracción es más grande, 1/2 o 1/4?', respuesta_alumno: '1/4 es más grande porque 4 es más que 2', estado: 'mal', solucion: '1/2 es más grande',
          tipo_error: 'Comparar fracciones', donde_falla: '1/4 es más grande',
          por_que: 'Cuantos más trozos haces de una pizza, más pequeño es cada trozo, así que 1/4 es menos que 1/2.',
          pista: 'Imagina dos pizzas iguales: una partida en 2 trozos y otra en 4. ¿En cuál es más grande cada trozo?',
          pasos: ['Dibuja dos pizzas iguales.', 'Parte una en 2 trozos y colorea 1: eso es 1/2, media pizza.', 'Parte la otra en 4 trozos y colorea 1: eso es 1/4, un cuarto de pizza.', 'El trozo de 1/2 es más grande que el de 1/4.', 'Solución: 1/2 es más grande que 1/4.'], duda: '' },
        { numero: '3', imagen: 0, caja: null, enunciado: 'Resta: 451 − 126', respuesta_alumno: '451 − 126 = 325', estado: 'bien', solucion: '325',
          tipo_error: '', donde_falla: '', por_que: '¡Muy bien! Has hecho 11 − 6 y te has acordado de sumar la que te llevabas.', pista: '',
          pasos: ['Unidades: 1 − 6 no se puede. Hacemos 11 − 6 = 5 y nos llevamos 1.', 'Decenas: al 2 de abajo le sumamos la que nos llevábamos: 2 + 1 = 3. Y 5 − 3 = 2.', 'Centenas: 4 − 1 = 3.', 'Resultado: 325. Comprobación: 325 + 126 = 451 ✓'], duda: '' },
        { numero: '4', imagen: 0, caja: null, enunciado: 'Resta: 504 − 267', respuesta_alumno: '504 − 267 = 347', estado: 'mal', solucion: '237',
          tipo_error: 'Restas con llevadas', donde_falla: '347',
          por_que: 'Has hecho bien el 14 − 7, pero después se te ha olvidado sumar la que te llevabas, en las decenas y en las centenas.',
          pista: 'Cuando haces 14 − 7, te llevas una. ¿A qué número de la columna de al lado tienes que sumársela?',
          pasos: ['Unidades: 4 − 7 no se puede. Hacemos 14 − 7 = 7 y nos llevamos 1.', 'Decenas: al 6 de abajo le sumamos la que nos llevábamos: 6 + 1 = 7. Arriba hay un 0, así que hacemos 10 − 7 = 3 y nos llevamos 1.', 'Centenas: al 2 de abajo le sumamos la que nos llevábamos: 2 + 1 = 3. Y 5 − 3 = 2.', 'Resultado: 237. Comprobación: 237 + 267 = 504 ✓'], duda: '' },
        { numero: '5', imagen: 0, caja: null, enunciado: 'Multiplica: 34 × 26', respuesta_alumno: '34 × 26 = 204 + 680 = 884', estado: 'bien', solucion: '884',
          tipo_error: '', donde_falla: '', por_que: '¡Perfecto! Te has acordado de dejar el hueco al multiplicar por el 2 de las decenas, que es lo más difícil.', pista: '',
          pasos: ['Multiplicamos por las unidades: 34 × 6 = 204.', 'Multiplicamos por las decenas: 34 × 2 = 68. Como ese 2 vale 20, dejamos un hueco (o ponemos un 0): 680.', 'Sumamos: 204 + 680 = 884.'], duda: '' },
        { numero: '6', imagen: 0, caja: null, enunciado: 'Lucía tiene 20 €. Se compra 3 cuadernos de 4 € cada uno. ¿Cuánto dinero le sobra?', respuesta_alumno: '3 × 4 = 12 €', estado: 'incompleto', solucion: 'Le sobran 8 €',
          tipo_error: 'Problema a medias', donde_falla: '12 €',
          por_que: 'Vas muy bien: 12 € es lo que cuestan los cuadernos, pero la pregunta es cuánto dinero le sobra.',
          pista: 'Lucía tenía 20 € y se ha gastado 12 €. ¿Qué operación te dice cuánto le queda?',
          pasos: ['Primero, cuánto cuestan los cuadernos: 3 × 4 = 12 €.', 'Después, cuánto le sobra: lo que tenía menos lo que se gasta: 20 − 12 = 8 €.', 'Respuesta: le sobran 8 €.', 'Truco: al acabar, vuelve a leer la pregunta y mira si tu número la contesta.'], duda: '' }
      ],
      tipos_error: [
        { tipo: 'Restas con llevadas', ejercicios: ['4'], explicacion: 'Cuando el número de arriba es más pequeño, le ponemos un 1 delante (14 − 7) y nos llevamos una. Esa una hay que sumarla al número de abajo de la columna siguiente.' },
        { tipo: 'Comparar fracciones', ejercicios: ['2'], explicacion: 'Si el número de arriba es el mismo, es más grande la fracción que tiene el número de abajo más pequeño: cuantos menos trozos, más grande es cada uno.' },
        { tipo: 'Problema a medias', ejercicios: ['6'], explicacion: 'Algunos problemas tienen dos pasos. Al terminar, hay que volver a leer la pregunta y comprobar que el resultado la contesta.' }
      ],
      por_donde_empezar: 'Empieza por las restas con llevadas: haz tres restas cada día y, cada vez que te lleves una, apúntala pequeñita al lado del número de abajo para que no se te olvide. Luego, dibuja pizzas para comparar fracciones: verás enseguida cuál es más grande.',
      lo_que_hace_bien: 'Sabes qué significa cada número de una fracción (lo de la pizza está perfecto) y multiplicas por dos cifras sin olvidarte del hueco, que es lo más difícil.',
      practica: [
        { enunciado: 'Resta: 702 − 345', solucion: 'Unidades: 12 − 5 = 7 y me llevo 1. Decenas: 4 + 1 = 5; 10 − 5 = 5 y me llevo 1. Centenas: 3 + 1 = 4; 7 − 4 = 3 → 357' },
        { enunciado: '¿Qué fracción es más grande, 1/3 o 1/5?', solucion: 'Si partes una pizza en 3 trozos, cada trozo es más grande que si la partes en 5 → 1/3' },
        { enunciado: 'Pablo tiene 15 €. Se compra 2 libros de 6 € cada uno. ¿Cuánto dinero le sobra?', solucion: '2 × 6 = 12 € se gasta; 15 − 12 = 3 → 3 €' }
      ],
      para_la_familia: 'Va muy bien en multiplicaciones y entiende qué es una fracción. Conviene practicar un poco las restas con llevadas (se le olvida la que se lleva) y, en los problemas, animarle a releer la pregunta al terminar.'
    }
  }
];
