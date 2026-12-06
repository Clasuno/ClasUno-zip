/* Asistente de la portada y del buscador. Todo se calcula en el navegador con reglas, sin modelo de lenguaje:
   interpretar() convierte lo que escribe (o dicta) una familia en necesidades estructuradas y recomendar() ordena a los profes.
   Banco de pruebas con cientos de frases reales: node pruebas/ia/probar.mjs. Cualquier cambio aquí se comprueba allí. */
window.IA = (() => {
  const D = window.D;
  const normal = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const DIA_TXT = { L: 'lunes', M: 'martes', X: 'miércoles', J: 'jueves', V: 'viernes', S: 'sábado' };
  const SEMANA = ['L', 'M', 'X', 'J', 'V', 'S'], ENTRE_SEMANA = ['L', 'M', 'X', 'J', 'V'];

  /* ---------- 1. Preparar el texto: sin tildes, números con cifras, abreviaturas y faltas corregidas ---------- */

  // Sin tildes ni mayúsculas, apuntando de qué letra del original sale cada una (el «tema» se devuelve tal cual lo escribieron)
  function normalConMapa(texto) {
    let s = ''; const pos = [];
    for (let i = 0; i < texto.length; i++) for (const c of normal(texto[i])) { s += c; pos.push(i); }
    return { s, pos };
  }

  const NUM = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14,
    quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21, veintidos: 22, veintitres: 23,
    veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50,
    sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100 };
  const DECENA = { diez: 10, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
  const UNIDAD = { un: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 };
  const CON_NUMERO = new Set(['tres cantos', 'cuatro caminos', 'cuatro vientos', 'tres olivos']);
  // Abreviaturas de móvil
  const ABREV = { x: 'por', xq: 'porque', pq: 'porque', porq: 'porque', q: 'que', k: 'que', ke: 'que', tb: 'tambien', tmb: 'tambien', tbn: 'tambien',
    d: 'de', pa: 'para', xa: 'para', finde: 'fin de semana', findes: 'fines de semana', hrs: 'horas', hr: 'horas', prof: 'profe', profa: 'profe',
    mate: 'mates', matess: 'mates', mats: 'mates', mat: 'mates', eur: 'euros', euro: 'euros', ingl: 'ingles', ingls: 'ingles', inles: 'ingles',
    ingels: 'ingles', inlges: 'ingles', ignles: 'ingles', bachi: 'bachillerato', bachiller: 'bachillerato', bto: 'bachillerato', bach: 'bachillerato',
    insti: 'instituto', cole: 'colegio', sanse: 'san sebastian de los reyes', vallekas: 'vallecas', majada: 'majadahonda' };

  // Palabras que se corrigen si vienen con faltas («majadaonda», «ballecas», «matemticas», «juebes»…)
  const DICC = ('matematicas mates ingles fisica quimica lengua literatura ortografia sintaxis programacion programar musica guitarra solfeo ' +
    'biologia geologia historia geografia economia contabilidad frances estadistica ecuaciones fracciones derivadas trigonometria geometria formulacion ' +
    'conservatorio selectividad bachillerato primaria secundaria universidad instituto colegio presencial videollamada online ' +
    'lunes martes miercoles jueves viernes sabado sabados domingo domingos ' +
    'chamberi salamanca chamartin retiro moncloa aravaca arganzuela carabanchel usera vallecas hortaleza alcobendas pozuelo majadahonda boadilla ' +
    'alcorcon leganes getafe alcala lavapies malasana arguelles sanchinarro tetuan moratalaz villaverde mostoles fuenlabrada legazpi delicias aluche ' +
    'prosperidad suspende suspendido examen recuperar').split(' ');
  // Palabras de verdad que se parecen a las de arriba y no hay que tocar
  const NO_CORREGIR = new Set('vienes viene sabido salado partes dentro legales delicia fortaleza fotografia integrantes presencia fisico fisicos lunas marte mares musico musicos quimico'.split(' '));
  // Cómo suena (b/v, h muda, c/z/s, qu/k, ll/y…): «ballecas» y «vallecas» suenan igual
  const fon = w => w.replace(/ch/g, 'x').replace(/h/g, '').replace(/ll/g, 'y').replace(/v/g, 'b').replace(/z/g, 's').replace(/c([ei])/g, 's$1')
    .replace(/qu([ei])/g, 'k$1').replace(/c/g, 'k').replace(/g([ei])/g, 'j$1').replace(/w/g, 'u').replace(/(.)\1+/g, '$1');
  const FON = new Map(DICC.map(w => [fon(w), w]));
  const CONOCIDAS = new Set(DICC);
  // Distancia de edición (con letras cambiadas de sitio), cortando en cuanto pasa de «max»
  function distancia(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let ant2 = null, ant = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const fila = [i]; let menor = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(ant[j] + 1, fila[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, ant2[j - 2] + 1);
        fila.push(v); if (v < menor) menor = v;
      }
      if (menor > max) return max + 1;
      ant2 = ant; ant = fila;
    }
    return ant[b.length];
  }
  function corregir(w) {
    if (w.length < 4 || /[^a-z]/.test(w) || CONOCIDAS.has(w) || NO_CORREGIR.has(w)) return w;
    const f = fon(w);
    if (FON.has(f)) return FON.get(f);
    if (w.length < 5) return w;
    let mejor = w, dMejor = 9;
    for (const c of DICC) {
      const L = c.length; if (L < 6 || Math.abs(L - w.length) > 2) continue;
      const fc = fon(c), max = L >= 11 ? 2 : 1, d = distancia(f, fc, max);
      if (d > max || d >= dMejor) continue;
      // Palabras de 6 letras: solo si falta una letra o hay dos cambiadas de sitio (así «partes» no se vuelve «martes»)
      if (L < 7 && !(f.length < fc.length || (f.length === fc.length && [...f].filter((x, i) => x !== fc[i]).length === 2))) continue;
      mejor = c; dMejor = d;
    }
    return mejor;
  }

  function preparar(s) {
    let t = (' ' + s + ' ')
      .replace(/c\s?\+\+/g, ' cmasmas ').replace(/c#/g, ' csharp ')
      .replace(/(\d+)[,.'](\d{1,2})(?=\s*(?:€|e\b|eur|euros?\b|pavos))/g, '$1·$2')    // 17,50 € → 17·50 (decimales del precio)
      .replace(/(\d{1,2})[:.h'](\d{2})\s*(?:h\b|hs\b|hrs?\b|horas\b)?/g, ' $1h ')       // 18:00, 18.30, 18h30 → 18h
      .replace(/(\d)\s*\.?\s*[º°ª]/g, '$1º ')                                     // 1.º, 3 º, 2ª → 1º
      .replace(/\b(\d)(?:o|er|ro|do|to)\b/g, '$1º ')                              // 3o, 1er, 2do, 4to → 3º
      .replace(/(\d)\s*[-–]\s*(\d)/g, '$1 a $2')                                    // 15-20 → 15 a 20
      .replace(/€/g, ' € ').replace(/\/\s*h(ora)?\b/g, ' por hora ')
      .replace(/(\d)e\b/g, '$1 € ').replace(/(\d)([a-z]{2,})/g, '$1 $2')            // 20e → 20 €, 4eso → 4 eso
      .replace(/\bf\s?y\s?q\b|\bf\s?i\s?q\b|\bf\s?q\b|\bf\s?\/\s?q\b/g, ' fyq ')
      .replace(/[.,;:!?¿¡()[\]{}"«»“”…]+/g, ' , ').replace(/[-–—/_*+'’#@&|~=<>]+/g, ' ');
    const k = t.replace(/\s+/g, ' ').trim().split(' '), out = [];
    for (let i = 0; i < k.length; i++) {
      const w = k[i];
      if (ABREV[w]) { out.push(ABREV[w]); continue; }
      // Nombres de sitios con número: «Tres Cantos», «Cuatro Caminos»
      if (CON_NUMERO.has(w + ' ' + k[i + 1])) { out.push(w); continue; }
      // Números con letra: «veinte» → 20, «treinta y cinco» → 35, «veinti cinco» → 25
      if (DECENA[w] && k[i + 1] === 'y' && UNIDAD[k[i + 2]]) { out.push(String(DECENA[w] + UNIDAD[k[i + 2]])); i += 2; continue; }
      if (w === 'veinti' && UNIDAD[k[i + 1]]) { out.push(String(20 + UNIDAD[k[i + 1]])); i++; continue; }
      if (NUM[w]) { out.push(String(NUM[w])); continue; }
      out.push(corregir(w));
    }
    // Lo que se confunde con otra cosa: «lenguaje musical» es música, «educación física» no es física, «mates de sociales» no es historia…
    return (' ' + out.join(' ') + ' ')
      .replace(/ educacion fisica | ed fisica /g, ' , ')
      .replace(/ lenguaje musical /g, ' solfeo ').replace(/ lenguajes? de (programacion|marcas) /g, ' programacion ')
      .replace(/ lenguas? extranjeras? /g, ' ').replace(/ lengua inglesa /g, ' ingles ').replace(/ lengua francesa /g, ' frances ')
      .replace(/ (mates|matematicas?)( (de|aplicadas( a)?( las)?))? (ciencias sociales|ccss|cc ss|sociales) /g, ' mates ')
      .replace(/ calculo que /g, ' que ')
      .replace(/ (buenas|buenos) (tardes|noches|dias) /g, ' , ')
      .replace(/ +/g, ' ');
  }

  // Palabras de alrededor (para negaciones: «menos el viernes», «nada de online»…)
  const antes = (t, i, n = 6) => t.slice(0, i).trim().split(' ').filter(Boolean).slice(-n);
  const despues = (t, i, n = 6) => t.slice(i).trim().split(' ').filter(Boolean).slice(0, n);
  const primera = (t, re) => { re.lastIndex = 0; const m = re.exec(t); return m ? m.index : -1; };

  /* ---------- 2. Asignaturas ---------- */

  const ASIGS = [
    ['mat', / (mates|matematicas?|matematico|algebra|aritmetica|ecuacion(es)?|inecuacion(es)?|fraccion(es)?|decimales|derivadas?|integral(es)?|calculo|geometria|trigonometria|estadistica|probabilidad(es)?|logaritmos?|matrices|determinantes|polinomios?|porcentajes|tablas de multiplicar|multiplicar|multiplicaciones|dividir|divisiones|sumas|restas)(?= )/g],
    ['ing', / (ingles|inglesa|english|speaking|listening|writing|reading|phrasal|cambridge|first|advanced|proficiency|toefl|ielts|aptis|trinity)(?= )/g],
    ['fyq', / (fisica|fisicas|quimica|quimicas|fyq|formulacion|estequiometria|cinematica|termodinamica|electromagnetismo|tabla periodica|leyes de newton)(?= )/g],
    ['len', / (lengua|castellano|sintaxis|sintactico|morfologia|comentarios? de texto|ortografia|literatura|comprension lectora|lectoescritura|lectura|leer|dictados?)(?= )/g],
    ['pro', / (programacion|programar|programador|python|java|javascript|scratch|bases de datos|sql|html|css|cmasmas|csharp|robotica|arduino|desarrollo web|videojuegos)(?= )/g],
    ['mus', / (musica|musical|piano|guitarra|solfeo|conservatorio|violin|violonchelo|chelo|cello|flauta|canto|ukelele|ukulele|saxo|saxofon|trompeta|clarinete|armonia|partituras?|acordes|bateria|teclado)(?= )/g],
    ['bio', / (biologia|geologia|byg|genetica|celulas?|anatomia|naturales|ciencias de la naturaleza|conocimiento del medio|ecologia|botanica|fotosintesis|cuerpo humano|ctma)(?= )/g],
    ['his', / (historia|geografia|sociales|prehistoria|arte)(?= )/g],
    ['eco', / (economia|macroeconomia|microeconomia|econometria|contabilidad|contable|finanzas|empresa)(?= )/g],
    ['fra', / (frances|francesa|francais|delf|dalf)(?= )/g]
  ];
  // Solo cuentan si no sale ninguna otra: «estudio DAM y necesito inglés» es inglés; «C1 de francés» es francés
  const ASIGS_DEBILES = [['pro', / (informatica|dam|daw|asir|smr)(?= )/g], ['eco', / ade(?= )/g], ['len', / (gramatica|redaccion|redacciones|espanol)(?= )/g],
    ['ing', / (b1|b2|c1|c2|a2)(?= )/g]];
  const ARTICULO = /^(el|la|los|las|de|del|en|con|un|una|unas|unos|sus|su|mi|mis|a)$/;
  const BIEN = /^(buena|bueno|buenas|buenos|bien|genial|sobresaliente|sobresalientes|notable|notables|domina)$/;

  function asignaturas(t) {
    // Lo que no es una asignatura aunque lo parezca: «trabajo en una empresa», «cálculo que…» ya se quitó al preparar
    const ta = t.replace(/ (una|mi|su|nuestra|tu|esta|otra|en|la|de la|en la|en una|para la|para una|para mi) empresa /g, ' , ')
      .replace(/ programar (las|la|el|los|unas|una) (clases?|horarios?|sesion|sesiones|dias?|semana) /g, ' , ');
    const hallar = lista => {
      const r = [];
      for (const [id, re] of lista) {
        re.lastIndex = 0; let m;
        while ((m = re.exec(ta))) {
          const ini = m.index + 1, fin = ini + m[1].length;
          const prev = antes(ta, ini), sig = despues(ta, fin);
          const p = prev.filter(w => !ARTICULO.test(w));
          // «ni inglés ni francés», «no necesita mates» → no la quiere
          const no = /^(no|ni|sin)$/.test(p[p.length - 1] || '') || (sig[0] === 'no' && (!sig[1] || /^(,|lo|la|le|hace|necesita|quiere|tampoco)$/.test(sig[1])));
          // «es muy buena en mates», «saca buenas notas en lengua», «mates lo lleva bien» → no es lo que busca (si hay otra)
          const k = prev.length - 1 - [...prev].reverse().findIndex(w => w === 'en' || w === 'con');
          const bienAntes = k < prev.length && k >= 1 && (BIEN.test(prev[k - 1]) || (prev[k - 1] === 'notas' && BIEN.test(prev[k - 2] || ''))) &&
            prev.slice(k + 1).every(w => ARTICULO.test(w)) && prev[k - 2] !== 'no';
          const bienDespues = sig.slice(0, 4).includes('bien') && !sig.slice(0, sig.indexOf('bien')).some(w => w === ',' || w === 'no' || w === 'pero');
          r.push({ id, ini, no, bien: bienAntes || bienDespues });
        }
      }
      return r;
    };
    let ms = hallar(ASIGS);
    const vale = x => !x.no && !x.bien;
    if (!ms.some(x => !x.no)) ms = ms.concat(hallar(ASIGS_DEBILES));
    let elegidas = ms.filter(vale);
    if (!elegidas.length) elegidas = ms.filter(x => !x.no);   // si todas «van bien», se quedan
    const orden = [];
    elegidas.sort((a, b) => a.ini - b.ini).forEach(x => { if (!orden.includes(x.id)) orden.push(x.id); });
    return orden.filter(id => !D || !D.asig || D.asig(id));
  }

  /* ---------- 3. Curso y nivel ---------- */

  const ORDINAL = { primero: 1, primer: 1, segundo: 2, tercero: 3, tercer: 3, cuarto: 4, quinto: 5, sexto: 6 };
  const MAX_CURSO = { Primaria: 6, ESO: 4, Bachillerato: 2 };
  const nivelDe = w => /^(eso|secundaria)$/.test(w) ? 'ESO' : /^bachillerato$/.test(w) ? 'Bachillerato' : /^(primaria|ep)$/.test(w) ? 'Primaria' : null;
  const cursoDe = (n, nivel) => n >= 1 && n <= (MAX_CURSO[nivel] || 0) ? `${n}º ${nivel}` : null;
  const numCurso = w => /^\dº?$/.test(w) ? +w[0] : ORDINAL[w] || 0;
  const nivelEdad = e => e < 2 ? null : e <= 11 ? 'Primaria' : e <= 15 ? 'ESO' : e <= 17 ? 'Bachillerato' : 'Adultos';
  const NINOS = / (hijo|hija|hijos|hijas|nino|nina|ninos|ninas|peque|peques|chaval|chavala|chavales|crio|cria|nieto|nieta|sobrino|sobrina|alumno|alumna)(?= )/;

  function nivelYCurso(t, original) {
    const r = { nivel: null, curso: null };
    // «ESO» también es «eso» (por eso, eso es…): cuenta como curso con número, como «la ESO», en mayúsculas dentro de un texto
    // normal, o si no va en una frase hecha
    const mayus = original !== original.toUpperCase();
    const esoVale = / la eso /.test(t) || (mayus && /\bE\.?S\.?O\b/.test(original)) || [...t.matchAll(/ eso /g)].some(m => {
      const a = antes(t, m.index + 1, 1)[0] || '', d = despues(t, m.index + 4, 1)[0] || '';
      return !/^(por|a|con|en|todo|y|para|sin|como|que|ni|o|ante|tras|de)$/.test(a) && !/^(es|que|si|no|lo|me|le|nos|se|mismo|fue|era|sera|de|ya)$/.test(d);
    });
    const tn = esoVale ? t : t.replace(/ eso /g, ' ESO_NO ');
    // 1) Curso escrito: «3º de la ESO», «2 bach», «tercero de primaria», «3º y 5º de primaria» (se queda el primero)
    let m = tn.match(/ (\d|primero|primer|segundo|tercero|tercer|cuarto|quinto|sexto)º?(?: (?:y|o|,) (?:\d|primero|segundo|tercero|cuarto|quinto|sexto)º?)? (?:de |del )?(?:la )?(eso|ESO_NO|secundaria|bachillerato|primaria|ep)(?= )/);
    if (m) {
      const nivel = nivelDe(m[2] === 'ESO_NO' ? 'eso' : m[2]);
      return { nivel, curso: cursoDe(numCurso(m[1]), nivel) };
    }
    // «Matemáticas II» es de 2º de Bachillerato
    if ((m = t.match(/ (?:mates|matematicas?) (ii|i)(?= (,|y|e|de|del|en|para|con|$))/)) || (m = t.match(/ (?:mates|matematicas?) (ii) /))) return { nivel: 'Bachillerato', curso: m[1] === 'ii' ? '2º Bachillerato' : '1º Bachillerato' };
    // 2) La PAU (selectividad, EBAU, EvAU…) es de 2º de Bachillerato; la prueba para mayores de 25 es de adultos
    const mayores = / mayores de \d+ /.test(t);
    if (!mayores && / (selectividad|pau|ebau|evau|pevau|pbau|abau|prueba de acceso a la universidad) /.test(t)) return { nivel: 'Bachillerato', curso: '2º Bachillerato' };
    // Oposiciones y pruebas para mayores son de adultos aunque digan «de secundaria»
    if (mayores || / (oposicion|oposiciones|opositar|opositor|opositora) /.test(t)) return { nivel: 'Adultos', curso: null };
    // 3) Palabras de nivel
    const pos = [[primera(tn, / bachillerato /g), 'Bachillerato'], [esoVale ? primera(t, / (la )?eso /g) : -1, 'ESO'], [primera(t, / secundaria /g), 'ESO'],
      [primera(t, / primaria /g), 'Primaria']].filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0]);
    const tu = t.replace(/ (acceso|entrar|ir|para|prepararse para|llegar|preparar) (a |en )?la (universidad|uni) | mayores de \d+ /g, ' , ');
    const tf = t.replace(/ ciclo (del agua|de krebs|celular|de la vida|menstrual|de calvin) | (primer|segundo|tercer) ciclo /g, ' , ');
    let nivel = pos.length ? pos[0][1] : null;
    if (!nivel && / (fp|formacion profesional|ciclos? formativos?|grado medio|grado superior|dam|daw|asir|smr|modulos?|ciclo) /.test(tf)) {
      r.nivel = 'FP';
      r.curso = / (grado medio|smr|gestion administrativa) /.test(t) ? 'FP Grado medio' : / (grado superior|dam|daw|asir|administracion y finanzas) /.test(t) ? 'FP Grado superior' : null;
      return r;
    }
    if (!nivel && / (universidad|uni|carrera|facultad|grado en|ingenieria|ade|tfg|tfm|master|universitari[oa]s?|erasmus) /.test(tu)) return { nivel: 'Universidad', curso: null };
    const adultoFuerte = / (adulto|adulta|adultos|adultas|soy mayor|persona mayor|personas mayores|jubilad[oa]s?|oposicion|oposiciones|opositar|opositor|opositora|autonomo|autonoma|mayores de \d+) /.test(t);
    if (!nivel && adultoFuerte) return { nivel: 'Adultos', curso: null };
    // 4) La edad: «mi niño de 10 años», «tiene 15 años», «un niño de ocho»
    let porEdad = false;
    if (!nivel) {
      const e = t.match(/ (\d{1,2})(?: (?:a|y|o) \d{1,2})? (anos|anitos|anyos|tacos)(?= )/) || t.match(/ (?:hijo|hija|nino|nina|chaval|chavala|peque|crio|cria|nieto|nieta|sobrino|sobrina|chico|chica|ninos|ninas) (?:de|que tiene) (\d{1,2})(?= (?!º|€|euros|a \d|bachillerato|eso|primaria)[^ ]*)/);
      if (e && !/^(hace|lleva|llevo|llevamos|durante|cada|en|por|hasta|desde|mas|menos)$/.test(antes(t, e.index + 1, 1)[0] || '')) { nivel = nivelEdad(+e[1]); porEdad = true; }
    }
    if (!nivel && / (instituto|institutos) /.test(t)) nivel = 'ESO';
    if (!nivel && / (colegio|colegios|peque|peques|chiquitin|chiquitina|infantil) /.test(t)) nivel = 'Primaria';
    if (!nivel && !NINOS.test(t) && / (para el trabajo|en el trabajo|por trabajo|mi trabajo|trabajo en|estoy trabajando|mi empresa|mi marido|mi mujer|mi esposa|mi esposo|mi pareja|mi madre|mi padre|mi abuela|mi abuelo|reuniones|entrevistas? de trabajo) /.test(t)) nivel = 'Adultos';
    // 5) Curso suelto: «está en quinto», «va a 3º», «en tercero» (con el nivel de antes o, si es 5º o 6º, de Primaria)
    const s = tn.match(/ (?:en|a|hace|cursa|cursando|de|repite) (\dº|primero|segundo|tercero|cuarto|quinto|sexto)(?= )(?! de (carrera|universidad|ade|ingenieria|grado|fp|ciclo|dam|daw|asir|smr))/);
    if (s) {
      const n = numCurso(s[1]);
      if (!nivel && n >= 5 && n <= 6) nivel = 'Primaria';
      // La edad va con un año de margen: con 16 años y «repite 4º», es 4º de ESO
      if (porEdad && !cursoDe(n, nivel)) {
        const otro = nivel === 'Bachillerato' ? 'ESO' : nivel === 'ESO' && n >= 5 ? 'Primaria' : nivel === 'Adultos' && n <= 2 ? 'Bachillerato' : null;
        if (otro && cursoDe(n, otro)) nivel = otro;
      }
      if (nivel) r.curso = cursoDe(n, nivel);
    }
    r.nivel = nivel;
    return r;
  }

  /* ---------- 4. Barrio o municipio ---------- */

  // Barrios y municipios que no están en la lista van al más cercano de los que hay (por distancia real)
  // Primero las zonas de Madrid que se añadieron con las ciudades (14-dic-2026): ganan a las listas de abajo si coinciden
  const ZONA_ALIAS = {
    tetuan: ['tetuan', 'bravo murillo', 'valdeacederas', 'estrecho', 'berruguete', 'ventilla'],
    'ciudad-lineal': ['ciudad lineal', 'pueblo nuevo', 'quintana', 'ventas', 'la elipa', 'san juan bautista'],
    fuencarral: ['fuencarral', 'el pardo', 'barrio del pilar', 'la vaguada', 'montecarmelo', 'las tablas', 'mirasierra', 'penagrande', 'tres olivos', 'arroyo del fresno'],
    latina: ['aluche', 'lucero', 'batan', 'las aguilas', 'campamento', 'puerta del angel', 'los carmenes', 'cuatro vientos', 'distrito latina'],
    moratalaz: ['moratalaz', 'pavones', 'vinateros', 'marroquina', 'fontarron', 'media legua'],
    'san-blas': ['san blas', 'canillejas', 'simancas', 'rejas', 'las rosas', 'amposta'],
    barajas: ['barajas', 'alameda de osuna', 'timon', 'corralejos'],
    villaverde: ['villaverde', 'san cristobal de los angeles', 'butarque', 'los rosales'],
    vicalvaro: ['vicalvaro', 'valdebernardo', 'el canaveral'],
    mostoles: ['mostoles'], fuenlabrada: ['fuenlabrada'], torrejon: ['torrejon', 'torrejon de ardoz'], parla: ['parla'],
    coslada: ['coslada', 'san fernando de henares'], sanse: ['san sebastian de los reyes', 'sanse'], rivas: ['rivas', 'rivas vaciamadrid'],
    'tres-cantos': ['tres cantos'], villalba: ['collado villalba', 'villalba', 'galapagar', 'guadarrama'], valdemoro: ['valdemoro', 'ciempozuelos'],
    torrelodones: ['torrelodones', 'hoyo de manzanares'], arganda: ['arganda', 'arganda del rey'], pinto: ['pinto'], aranjuez: ['aranjuez'],
    colmenar: ['colmenar viejo'], villaviciosa: ['villaviciosa de odon', 'villaviciosa'],
    centro: ['puerta del sol', 'metro sol', 'zona sol', 'lavapies', 'malasana', 'chueca', 'la latina', 'huertas', 'barrio de las letras', 'embajadores', 'tirso de molina', 'gran via', 'callao', 'conde duque', 'madrid centro', 'centro de madrid', 'zona centro', 'distrito centro', 'barrio centro'],
    chamberi: ['chamberi', 'trafalgar', 'almagro', 'rios rosas', 'gaztambide', 'arapiles', 'vallehermoso', 'cuatro caminos', 'quevedo', 'glorieta de bilbao', 'alonso martinez', 'islas filipinas', 'ponzano', 'olavide'],
    salamanca: ['salamanca', 'barrio de salamanca', 'goya', 'guindalera', 'fuente del berro', 'manuel becerra', 'diego de leon', 'principe de vergara', 'nunez de balboa', 'recoletos'],
    chamartin: ['chamartin', 'prosperidad', 'el viso', 'hispanoamerica', 'nueva espana', 'ciudad jardin', 'plaza de castilla', 'bernabeu', 'tetuan', 'bravo murillo', 'valdeacederas', 'ciudad lineal', 'fuencarral', 'barrio del pilar', 'la vaguada', 'montecarmelo', 'mirasierra', 'tres olivos', 'penagrande', 'pinar de chamartin', 'cuzco'],
    retiro: ['retiro', 'ibiza', 'nino jesus', 'pacifico', 'adelfas', 'jeronimos', 'menendez pelayo', 'conde de casal', 'atocha'],
    moncloa: ['moncloa', 'aravaca', 'arguelles', 'ciudad universitaria', 'valdezarza', 'puerta de hierro', 'casa de campo', 'valdemarin', 'principe pio'],
    arganzuela: ['arganzuela', 'delicias', 'legazpi', 'acacias', 'palos de la frontera', 'chopera', 'piramides', 'madrid rio', 'mendez alvaro'],
    carabanchel: ['carabanchel', 'carabanchel alto', 'carabanchel bajo', 'oporto', 'vista alegre', 'opanel', 'puerta bonita', 'abrantes', 'aluche', 'latina', 'lucero', 'batan', 'cuatro vientos', 'general ricardos', 'marques de vadillo', 'eugenia de montijo', 'la peseta'],
    usera: ['usera', 'orcasitas', 'orcasur', 'pradolongo', 'moscardo', 'almendrales', 'zofio', 'villaverde', 'san cristobal', 'butarque', 'san fermin', 'plaza eliptica'],
    vallecas: ['vallecas', 'puente de vallecas', 'villa de vallecas', 'ensanche de vallecas', 'entrevias', 'portazgo', 'palomeras', 'numancia', 'moratalaz', 'vicalvaro', 'santa eugenia'],
    hortaleza: ['hortaleza', 'sanchinarro', 'canillas', 'pinar del rey', 'mar de cristal', 'arturo soria', 'conde orgaz', 'virgen del cortijo', 'valdebebas', 'las tablas', 'san blas', 'canillejas', 'barajas', 'manoteras', 'piovera'],
    alcobendas: ['alcobendas', 'san sebastian de los reyes', 'la moraleja', 'moraleja', 'tres cantos'],
    rozas: ['las rozas', 'rozas', 'torrelodones', 'villanueva del pardillo', 'las matas'],
    pozuelo: ['pozuelo', 'pozuelo de alarcon', 'somosaguas'],
    majadahonda: ['majadahonda'],
    boadilla: ['boadilla', 'boadilla del monte', 'villaviciosa de odon', 'villaviciosa'],
    alcorcon: ['alcorcon', 'mostoles'],
    leganes: ['leganes', 'fuenlabrada'],
    getafe: ['getafe', 'parla', 'pinto'],
    alcala: ['alcala', 'alcala de henares', 'torrejon', 'torrejon de ardoz']
  };
  const nz = s => normal(s).replace(/[-'’()]/g, ' ').replace(/\s+/g, ' ').trim();
  // Zonas de las demás ciudades, por su nombre (menos Centro, Norte, Sur, Este y Oeste, que hay en todas)
  const GENERICAS = new Set(['centro', 'centre', 'norte', 'nord', 'sur', 'este', 'oeste']);
  // «Eixample (Ruzafa)» vale como «eixample», «ruzafa» y las dos juntas
  const ALIAS_OTRAS = D.ZONAS.filter(z => z.ciudad !== 'madrid' && !GENERICAS.has(nz(z.nombre))).flatMap(z => {
    const partes = [z.nombre, ...(z.nombre.match(/^(.*)\((.*)\)$/) || []).slice(1)].map(nz).filter(p => p.length > 2 && !GENERICAS.has(p));
    return [...new Set(partes)].map(p => [' ' + p + ' ', z.id]);
  });
  const ALIAS = [...Object.entries(ZONA_ALIAS).flatMap(([id, ps]) => ps.map(p => [' ' + p + ' ', id])), ...ALIAS_OTRAS];
  // Ciudades: por su nombre y algunos apodos. «Salamanca» a secas es el barrio de Madrid; «Santiago» puede ser un nombre.
  const CIUDAD_ALIAS = Object.assign(Object.fromEntries(D.CIUDADES.filter(c => !['salamanca', 'santiago'].includes(c.id)).map(c => [c.id, [nz(c.nombre)]])), {
    barcelona: ['barcelona', 'bcn'], valencia: ['valencia', 'vlc'], 'san-sebastian': ['san sebastian', 'donostia'], vitoria: ['vitoria', 'gasteiz', 'vitoria gasteiz'],
    coruna: ['a coruna', 'la coruna', 'coruna'], pamplona: ['pamplona', 'iruna'], palma: ['palma de mallorca', 'palma', 'mallorca'],
    'las-palmas': ['las palmas', 'las palmas de gran canaria', 'gran canaria'], 'santa-cruz': ['santa cruz de tenerife', 'tenerife'],
    castellon: ['castellon', 'castello', 'castellon de la plana'], lleida: ['lleida', 'lerida'], girona: ['girona', 'gerona'], ourense: ['ourense', 'orense'],
    jerez: ['jerez', 'jerez de la frontera'], salamanca: ['ciudad de salamanca', 'salamanca capital'], santiago: ['santiago de compostela', 'compostela'],
    madrid: ['madrid']
  });
  const ALIAS_CIUDAD = Object.entries(CIUDAD_ALIAS).flatMap(([id, ps]) => ps.map(p => [' ' + p + ' ', id])).sort((a, b) => b[0].length - a[0].length);
  // La zona del centro de una ciudad: la más cercana a su centro
  const centroDe = cid => { const c = D.ciudad(cid); return D.zonasDe(cid).reduce((m, z) => !m || D.kmEntre(c, z) < D.kmEntre(c, m) ? z : m, null); };
  function ciudadTxt(tz) {
    const t = tz.replace(/ san sebastian de los reyes /g, ' sanse ');
    for (const [p, id] of ALIAS_CIUDAD) if (t.includes(p)) return id;
    return null;
  }
  const PALABRAS_ZONA = new Set(ALIAS.flatMap(([p]) => p.trim().split(' ')).filter(w => w.length > 3));

  function zona(t) {
    // «centro comercial», «centro de estudios», «calle Alcalá»… no son barrios
    const tz = t.replace(/ (un |el |del |al )?centro (comercial|de estudios|cultural|de idiomas|educativo|escolar|deportivo|de salud|medico|de dia) | calle (de )?alcala | tablas de multiplicar /g, ' , ');
    const hall = [], ciu = ciudadTxt(tz);
    for (const [p, id] of ALIAS) {
      // Si dice la ciudad, solo cuentan las zonas de esa ciudad («Delicias, Zaragoza» no es Delicias de Madrid)
      if (ciu && D.zona(id) && D.zona(id).ciudad !== ciu) continue;
      if (!ciu && D.zona(id) && D.zona(id).ciudad !== 'madrid' && ALIAS.some(([q, o]) => q === p && D.zona(o) && D.zona(o).ciudad === 'madrid')) continue;
      const i = tz.indexOf(p); if (i < 0) continue;
      const prev = antes(tz, i, 4).join(' ');
      hall.push({ id, i, vive: / ?(vivimos|vivo|viven|vive|somos|estamos|residimos|zona|barrio|cerca|al lado)( |$)/.test(' ' + prev) });
    }
    // «el centro» a secas, solo si no sale otro sitio (Getafe centro es Getafe)
    if (!hall.length) { const i = tz.search(/ (el|en|por el|zona) centro /); if (i >= 0) return ciu ? (centroDe(ciu) || {}).id || null : D.zona('centro') ? 'centro' : null; }
    // Solo la ciudad («en Valencia»): su zona del centro
    if (!hall.length) return ciu ? (centroDe(ciu) || {}).id || null : null;
    hall.sort((a, b) => (b.vive - a.vive) || a.i - b.i);
    return D.zona(hall[0].id) ? hall[0].id : null;
  }

  /* ---------- 5. Días y franja ---------- */

  const DIA = { lunes: 'L', martes: 'M', miercoles: 'X', jueves: 'J', viernes: 'V', sabado: 'S', sabados: 'S', domingo: 'D', domingos: 'D' };
  const RELLENO_DIA = /^(el|los|la|las|y|o|e|ni|puede|pueden|podemos|puedo|podria|podriamos|le|les|nos|me|viene|vienen|va|van|bien|tampoco|que|sea|sean|dia|dias|por|tarde|tardes|manana|mananas|de|semana|fin|fines|entre|ir|venir|quedar|tiene|tienen)$/;
  const NIEGA = /^(menos|excepto|salvo|quitando|no|ni|nunca|imposible)$/;
  const ACTIVIDAD = /^(futbol|baloncesto|basket|natacion|extraescolar\w*|entreno|entrenamiento|danza|ballet|judo|karate|taekwondo|tenis|padel|gimnasia|teatro|catequesis|piscina|hockey|rugby|balonmano|voley|patinaje|academia|logopeda|psicologo|fisio|medico|conservatorio)$/;
  const EXAMEN = /^(examen|examenes|control|controles|parcial|global|recuperacion|prueba)$/;
  const ENTRE_EXAMEN = /^(el|la|los|las|de|del|este|esta|proximo|que|viene|es|sera|tiene|tengo|un|una|son|y|mates|matematicas|ingles|lengua|fisica|quimica|fyq|historia|biologia|economia|frances|musica)$/;

  function dias(t) {
    const k = t.trim().split(' ');
    const ms = [];
    for (let i = 0; i < k.length; i++) {
      const w = k[i];
      if (DIA[w]) {
        // «de lunes a jueves», «del lunes al viernes»
        const j = /^(a|al|hasta)$/.test(k[i + 1]) ? (DIA[k[i + 2]] ? i + 2 : k[i + 2] === 'el' && DIA[k[i + 3]] ? i + 3 : -1) : -1;
        const a = SEMANA.indexOf(DIA[w]), b = j > 0 ? SEMANA.indexOf(DIA[k[j]]) : -1;
        if (j > 0 && a >= 0 && b > a) { ms.push({ i, j, d: SEMANA.slice(a, b + 1) }); i = j; continue; }
        ms.push({ i, j: i, d: [DIA[w]] }); continue;
      }
      if ((w === 'fin' || w === 'fines') && k[i + 1] === 'de' && k[i + 2] === 'semana') { ms.push({ i, j: i + 2, d: ['S'] }); i += 2; continue; }
      if (w === 'entre' && k[i + 1] === 'semana') { ms.push({ i, j: i + 1, d: ENTRE_SEMANA }); i++; continue; }
      if (w === 'laborables' && k[i - 1] === 'dias') { ms.push({ i, j: i, d: ENTRE_SEMANA }); continue; }
      if ((w === 'cualquier' && /^(dia|tarde|manana)$/.test(k[i + 1])) || (w === 'todos' && k[i + 1] === 'los' && k[i + 2] === 'dias') || (w === 'toda' && k[i + 1] === 'la' && k[i + 2] === 'semana')) { ms.push({ i, j: i + 1, d: SEMANA, todos: true }); continue; }
    }
    // ¿Es el día de un examen («examen de mates el jueves»)? Entonces no es un día libre
    const deExamen = m => {
      for (let x = m.i - 1, n = 0; x >= 0 && n < 5; x--, n++) { if (EXAMEN.test(k[x])) return true; if (!ENTRE_EXAMEN.test(k[x])) break; }
      for (let x = m.j + 1, n = 0; x < k.length && n < 4; x++, n++) { if (EXAMEN.test(k[x])) return true; if (!/^(tiene|tengo|un|una|el|la|hay|hace|que|es)$/.test(k[x])) break; }
      return false;
    };
    const negado = m => {
      // Hacia delante: «los martes no», «el viernes imposible», «los jueves tiene fútbol», «el martes sí»
      for (let x = m.j + 1, n = 0; x < k.length && n < 6; x++, n++) {
        const w = k[x];
        if (w === 'si') return false;
        if (w === 'no' || w === 'imposible' || w === 'nunca') { if (/^(hay|importa|pasa|problema|tiene clase)$/.test(k[x + 1] || '')) break; return true; }
        if (/^(tiene|tienen|tenemos|hace|hay)$/.test(w) && ACTIVIDAD.test(k[x + 1] || '')) return true;
        if (DIA[w] || /^(el|los|la|las|y|o|e|ni|por|tarde|tardes|manana|mananas|le|me|nos|que|puede|pueden|podemos)$/.test(w)) continue;
        break;
      }
      // Hacia atrás: «menos el viernes», «no puede ni lunes ni martes», «que no sea el lunes»
      for (let x = m.i - 1, n = 0; x >= 0 && n < 6; x--, n++) {
        const w = k[x];
        if (NIEGA.test(w)) return !(w === 'no' && /^(importa|hay|pasa)$/.test(k[x + 1] || ''));
        if (DIA[w] || RELLENO_DIA.test(w)) continue;
        break;
      }
      return false;
    };
    const si = new Set(), no = new Set(); let todos = false;
    for (const m of ms) {
      if (deExamen(m)) continue;
      if (negado(m)) m.d.forEach(d => no.add(d));
      else if (m.todos) todos = true;
      else m.d.forEach(d => si.add(d));
    }
    let res = [...si];
    if (no.size) res = (si.size ? res : todos ? SEMANA : ENTRE_SEMANA).filter(d => !no.has(d));
    return SEMANA.filter(d => res.includes(d));
  }

  function franja(t) {
    const f = new Set();
    if (/ (por la manana|por las mananas|las mananas|mananas|de manana|en la manana|a media manana|horario de manana|de la manana|a primera hora|(lunes|martes|miercoles|jueves|viernes|sabados?|domingos?) manana) /.test(t)) f.add('mañana');
    if (/ (por la tarde|por las tardes|las tardes|tardes|de tarde|en la tarde|a la tarde|media tarde|cualquier tarde|horario de tarde|de la tarde|toda la tarde|tarde noche|(lunes|martes|miercoles|jueves|viernes|sabados?|domingos?) tarde|despues del (colegio|instituto|trabajo)|despues de (clase|clases|comer|trabajar|currar)|al salir del (colegio|instituto|trabajo)|al salir de (clase|clases|trabajar)|a la salida del) /.test(t)) f.add('tarde');
    if (/ (por la noche|por las noches|noches|de noche|de la noche|despues de cenar|a ultima hora) /.test(t) && !f.has('tarde')) f.add('noche');
    // Horas: «a partir de las 6», «a las 18h», «de 5 a 7», «de 17 a 18 h»
    let m; const re = / (?:a partir de las|desde las|a las|sobre las|hacia las|antes de las|despues de las|de las) (\d{1,2})h?(?= )| de (\d{1,2})h? a (?:las )?\d{1,2}h?(?= (?!anos|anitos|euros|€|alumnos|ninos|ninas|la hora|por hora)[^ ]*)| (\d{1,2})h(?= )/g;
    while ((m = re.exec(t))) {
      if (f.size) break;   // la palabra (mañana, tarde) manda sobre la hora
      let h = +(m[1] || m[2] || m[3]);
      if (h > 23) continue;
      if (h >= 1 && h <= 8) h += 12;   // «a las 6» es por la tarde
      f.add(h <= 13 ? 'mañana' : h <= 20 ? 'tarde' : 'noche');
    }
    return f.size === 1 ? [...f][0] : null;
  }

  /* ---------- 6. Precio ---------- */

  function precio(t) {
    const MON = '(?:€|euros?|pavos|eurazos|euritos|lereles|pelas)';
    const num = s => parseFloat(s.replace('·', '.'));
    const ok = v => v >= 5 && v <= 150 ? v : null;
    // Lo que no es por hora: «100 euros al mes»
    const tp = t.replace(new RegExp(` \\d+(?:·\\d+)? ?${MON} (?:al|por|el|a la|cada) (?:mes|semana|trimestre|ano|curso) `, 'g'), ' , ');
    let m;
    // «entre 15 y 18 euros», «15-20 € la hora»
    if ((m = tp.match(new RegExp(` (\\d+(?:·\\d+)?) ?${MON}? (?:a|y|o) (\\d+(?:·\\d+)?) ?(?:${MON}|la hora|por hora|a la hora)`)))) return ok(Math.max(num(m[1]), num(m[2])));
    // «hasta 20», «máximo 18 euros», «no más de 25 la hora», «presupuesto de 20»
    const NO_PRECIO = '(?! ?(?:anos|anitos|h |horas|hora |min|minutos|alumnos|ninos|ninas|dias|semanas|meses|de la|º|personas|clases|veces|a \\d|y \\d))';
    if ((m = tp.match(new RegExp(` (?:hasta|maximo|max|como mucho|como maximo|no mas de|mas de|menos de|presupuesto(?: de)?(?: maximo| max)?(?: de)?(?: unos)?|tope(?: de)?|limite(?: de)?|pagar|pagariamos|pagamos|pagaria) (\\d+(?:·\\d+)?)${NO_PRECIO}`)))) {
      const v = num(m[1]), conMoneda = new RegExp(`^ ?(${MON}|la hora|por hora)`).test(tp.slice(m.index + m[0].length));
      if (conMoneda || (v >= 8 && v <= 80)) return ok(v);
    }
    // «20 la hora», «a 18 la clase»
    if ((m = tp.match(/ (\d+(?:·\d+)?) (?:la hora|por hora|a la hora|cada hora|la clase|por clase|cada clase)(?= )/))) return ok(num(m[1]));
    // «18 €», «20 pavos», «€ 18»
    if ((m = tp.match(new RegExp(` (\\d+(?:·\\d+)?) ?${MON}(?= )`))) || (m = tp.match(/ € ?(\d+(?:·\d+)?) /))) return ok(num(m[1]));
    // «barato», «económico», «que no sea caro» → 15 €/h
    if (/ (barat[oa]s?|economic[oa]s?|asequibles?|low cost|poco presupuesto|presupuesto ajustado|no muy car[oa]s?|que no sea car[oa]|buen precio) /.test(tp) && !/ (sale|salga|seria|sera|es|sea|resulta) mas barat/.test(tp)) return 15;
    return null;
  }

  /* ---------- 7. Online o en persona ---------- */

  const ONLINE = / (online|on line|en linea|por internet|videollamadas?|video llamadas?|videoconferencias?|zoom|skype|meet|google meet|teams|a distancia|en remoto|remoto|remota|virtual|virtuales|telematic[oa]s?|por camara|por el ordenador|por ordenador)(?= )/g;
  const PRESENCIAL = / (presencial|presenciales|presencialmente|en persona|cara a cara|a domicilio|en casa|en mi casa|en su casa|en nuestra casa|en la nuestra|a casa|que venga|que vaya|venga a|vaya a|ir a su casa|en la biblioteca)(?= )/g;
  const RELLENO_MODO = /^(quiero|queremos|quiere|quieren|me|le|nos|les|gusta|gustan|convence|convencen|clases|clase|las|la|el|los|sea|sean|que|por|mas|hacer|funciona|funcionan|sirve|sirven|mucho|muy|de|en|es|son|hay|queria|queriamos)$/;

  function modo(t) {
    const tm = t.replace(/ (poca|corta|cierta|mucha|una) distancia | a distancia de | en casa (no|nunca|solo|sola|se|le|esta|estudia|hace|tiene|lo) /g, ' , ');
    const ver = re => {
      const r = { si: false, no: false, prefiere: false }; let m; re.lastIndex = 0;
      while ((m = re.exec(tm))) {
        const prev = antes(tm, m.index + 1), sig = despues(tm, m.index + m[0].length);
        let neg = false, pref = false;
        for (let x = prev.length - 1, n = 0; x >= 0 && n < 5; x--, n++) {
          if (/^(no|nada|sin|ni|nunca|tampoco|odia|evitar)$/.test(prev[x])) { neg = true; break; }
          if (/^(prefiero|preferimos|prefiere|preferiblemente|preferible|mejor|preferencia|solo|solamente)$/.test(prev[x])) { pref = true; break; }
          if (!RELLENO_MODO.test(prev[x])) break;
        }
        if (/^(no|nunca|imposible|tampoco|descartad\w*|fatal)$/.test(sig[0] || '') || (sig[0] === 'ni' && sig[1] === 'hablar')) neg = true;
        if (neg) r.no = true; else { r.si = true; if (pref) r.prefiere = true; }
      }
      return r;
    };
    const on = ver(ONLINE), pre = ver(PRESENCIAL);
    if (on.prefiere !== pre.prefiere && (on.si && pre.si)) return on.prefiere ? 'online' : 'presencial';
    if (on.si && !pre.si) return 'online';
    if (pre.si && !on.si) return 'presencial';
    if (!on.si && !pre.si) return on.no && !pre.no ? 'presencial' : pre.no && !on.no ? 'online' : null;
    return null;
  }

  /* ---------- 8. En grupo ---------- */

  function grupo(t) {
    const AMIGOS = '(?:amig\\w*|companer\\w*|compis?|prim[oa]s?|herman[oa]s?|vecin[oa]s?|colegas?|nin[oa]s?|chic[oa]s?|chaval\\w*|alumn[oa]s?)';
    if (/ (individual|individuales|individualizad\w*|a solas|uno a uno|1 a 1|personalizad[oa]s?|el solo|ella sola) /.test(t)) return false;
    if (/ (nada de|no|sin|ni) (en )?(grupo|grupos|grupal|grupales) | grupo no /.test(t)) return false;
    if (/ (en grupo|grupo|grupos|grupal|grupales|grupito|colectiv[ao]s?|en pareja|juntos|juntas|a la vez|compartir (profe|profesor|clase|clases|las clases)) /.test(t)) return true;
    if (new RegExp(` con (?:su|sus|mi|mis|tu|unos|unas|otros|otras|otro|otra|algun|alguna|algunos|algunas|un par de|varios|varias|\\d+)(?: \\w+)? ${AMIGOS}(?= )`).test(t)) return true;
    if (new RegExp(` (?:y|e) (?:su|sus|mi|mis) (?:mejor |mejores )?(?:amig\\w*|companer\\w*|compis?|prim[oa]s?|vecin[oa]s?)(?= )`).test(t)) return true;
    let m;
    if ((m = t.match(/ (?:somos|seriamos|seremos|serian|seran|son) (\d+) /)) && +m[1] >= 2) return true;
    if ((m = t.match(new RegExp(` (\\d+) ${AMIGOS}(?= )`))) && +m[1] >= 2 && !/^(tengo|tenemos|mis|sus|tiene)$/.test(antes(t, m.index + 1, 1)[0] || '')) return true;
    return false;
  }

  /* ---------- 9. Objetivo ---------- */

  function objetivo(t) {
    if (!/ mayores de \d+ /.test(t) && / (selectividad|pau|ebau|evau|pevau|pbau|abau|prueba de acceso a la universidad) /.test(t)) return 'Preparar la PAU';
    if (/ (suspend\w*|suspens[oa]s?|cate[oa]|cateado|catear|catea|recuperar|recuperacion|recupera|extraordinaria|pendientes?|le queda la|le quedan|repetir|repite|repita|fatal|no aprueba|no aprobo|aprobado raspado|para septiembre) /.test(t) ||
      / (va|van|lleva|llevan|anda|esta|voy|llevo|ando) (muy |bastante |un poco |fatal |regular )?mal /.test(t)) return 'Aprobar y recuperar';
    if (/ (subir (la |las |su |sus )?(nota|notas|media)|mejorar (la |las |su |sus )?(nota|notas|media)|sacar (mejor|mejores|buena|buenas|mas) nota|nota de corte|matricula de honor|subir nota|sacar nota) /.test(t)) return 'Subir nota';
    if (/ (examen|examenes|control|controles|parcial|parciales|global|globales|pruebas? de acceso|examen de acceso|acceso al conservatorio|prueba de nivel|oposicion|oposiciones|opositar|b1|b2|c1|c2|a2|first|advanced|proficiency|toefl|ielts|aptis|trinity|delf|dalf|certificado|titulo oficial|mayores de \d+|acceso a la universidad) /.test(t)) return 'Preparar un examen';
    if (/ (aprobar|apruebe|aprueba) /.test(t)) return 'Aprobar y recuperar';
    if (/ (notable|sobresaliente|sacar un \d+|buenas notas) /.test(t)) return 'Subir nota';
    if (/ (organiz\w*|tecnicas? de estudio|habitos? de estudio|metodo de estudio|estudiar mejor|no sabe estudiar|aprender a estudiar|se distrae|distrae|despista\w*|tdah|tda|dislexia|discalculia|concentra\w*|motiv\w*|deberes|rutinas?|planificar\w*) /.test(t)) return 'Organizarse y estudiar mejor';
    return null;
  }

  /* ---------- 10. Qué le cuesta («le cuestan las ecuaciones» → «ecuaciones») ---------- */

  const DISPARA_TEMA = /\b(?:lo que mas (?:le|me) cuesta es|(?:le|me|nos|les|te) cuesta(?:n)?|(?:no|nunca) (?:entiende|entiendo|entienden|pilla|pillo|se entera de|le entra(?:n)?|me entra(?:n)?)|se (?:le|me) (?:atraganta(?:n)?|resiste(?:n)?|da(?:n)? (?:fatal|mal))|se atasca(?:n)?|me atasco|(?:tiene|tengo|tienen) (?:problemas|dificultad(?:es)?|lagunas|dudas) (?:con|en)|(?:esta|estoy|va|voy|anda|ando) (?:muy |bastante |un poco )?(?:flojo|floja|flojos|flojas|perdido|perdida) (?:con|en)|(?:flojo|floja) en|sobre todo)\b/g;
  const RELLENO_TEMA = /^(mucho|muchisimo|muchas|muchos|bastante|un|poco|algo|mas|tambien|todavia|aun|especialmente|las|los|la|el|lo|con|en|de|del|al|sus|su|cosas|tema|temas)$/;
  const CORTA_TEMA = /^(pero|porque|que|para|aunque|si|asi|por|desde|hasta|cuando|como|donde|vivimos|vivo|viven|somos|estamos|estoy|esta|busco|buscamos|buscando|queremos|quiero|quiere|necesita|necesito|necesitamos|tiene|tengo|tienen|puede|podemos|podria|en|ya|le|me|se|y|e|o|ni|con|los|las|el|la|un|una|unos|unas|mucho|muy)$/;
  const NO_ES_TEMA = /^(mates|matematicas?|ingles|lengua|fisica|quimica|fyq|historia|biologia|economia|frances|musica|programacion|informatica|ciencias|geografia|todo|todas|todos|nada|eso|esto|mucho|asignatura|asignaturas)$/;

  function tema(base, texto) {
    const s = base.s; let m; DISPARA_TEMA.lastIndex = 0;
    while ((m = DISPARA_TEMA.exec(s))) {
      const re = /[a-z0-9]+|[^\sa-z0-9]/g; re.lastIndex = m.index + m[0].length;
      const toks = []; let x;
      while ((x = re.exec(s)) && toks.length < 14) toks.push({ w: x[0], a: x.index, b: x.index + x[0].length });
      let i = 0; while (i < toks.length && RELLENO_TEMA.test(toks[i].w)) i++;
      const parte = [];
      const corta = w => !/^[a-z]/.test(w) || /\d/.test(w) || CORTA_TEMA.test(w) || DIA[w] || PALABRAS_ZONA.has(w);
      for (; i < toks.length && parte.length < 6; i++) {
        const w = toks[i].w;
        if (w === 'de' || w === 'del') { parte.push(toks[i]); if (/^(la|las|los|el)$/.test(toks[i + 1] && toks[i + 1].w)) parte.push(toks[++i]); continue; }
        if (w === 'y' || w === 'e') {
          // «cálculo e integrales», «concentrarse y estudiar»: sigue si lo que viene es corto y acaba ahí
          let j = i + 1; while (j < toks.length && /^(las|los|la|el)$/.test(toks[j].w)) j++;
          let k = j; while (k < toks.length && !corta(toks[k].w) && k - j < 4) k++;
          if (k > j && k - j <= 3 && (k >= toks.length || !/^[a-z]/.test(toks[k].w) || CORTA_TEMA.test(toks[k].w) || DIA[toks[k].w])) { for (let z = i; z < k; z++) parte.push(toks[z]); i = k - 1; continue; }
          break;
        }
        if (corta(w)) break;
        parte.push(toks[i]);
      }
      while (parte.length && /^(de|del|la|las|el|los)$/.test(parte[parte.length - 1].w)) parte.pop();
      // «la sintaxis de lengua» → «sintaxis»
      const sd = parte.findIndex((p, q) => (p.w === 'de' || p.w === 'del') && q > 0 && NO_ES_TEMA.test((parte[q + 1] || {}).w || ''));
      if (sd > 0) parte.length = sd;
      if (!parte.length || NO_ES_TEMA.test(parte[0].w)) continue;
      const a = base.pos[parte[0].a], b = base.pos[parte[parte.length - 1].b - 1] + 1;
      return texto.slice(a, b).toLowerCase().trim();
    }
    return null;
  }

  /* ---------- Texto libre → necesidades estructuradas ---------- */
  function interpretar(texto) {
    texto = String(texto == null ? '' : texto);
    const base = normalConMapa(texto);
    const t = preparar(base.s);
    const r = { asig: [], nivel: null, curso: null, zona: null, dias: [], franja: null, precioMax: null, modo: null, grupo: false, objetivo: null, tema: null, fecha: null };
    if (!t.trim()) return r;
    r.asig = asignaturas(t);
    Object.assign(r, nivelYCurso(t, texto));
    r.zona = zona(t);
    r.dias = dias(t);
    r.franja = franja(t);
    r.precioMax = precio(t);
    r.modo = modo(t);
    r.grupo = grupo(t);
    r.objetivo = objetivo(t);
    r.tema = tema(base, texto);
    return r;
  }

  /* ---------- Necesidades → profes ordenados, con los motivos ---------- */
  // Distancia entre niveles: a un niño de Primaria no se le recomienda un profe que solo da Universidad
  const ESCALON = { Primaria: 0, ESO: 1, Bachillerato: 2, FP: 2.5, Universidad: 3, Adultos: 3 };
  function recomendar(n, cuantos = 3) {
    const asigs = n.asig || [], diasN = n.dias || [];
    const lista = D.PROFES.map(p => {
      let s = 0; const por = [];
      const asigOk = asigs.filter(a => (p.asig || []).includes(a));
      if (asigs.length && !asigOk.length) return null;
      // Cuantas más de las asignaturas pedidas da, mejor (mates y física con el mismo profe)
      if (asigOk.length) { s += 40 + 15 * (asigOk.length - 1); por.push(`Da ${asigOk.map(a => D.asig(a).nombre).join(' y ')}`); }
      const niveles = p.niveles || [];
      if (n.nivel) {
        if (niveles.includes(n.nivel)) {
          s += 20;
          if (por.length) por[por.length - 1] += ` en ${n.curso || n.nivel}`; else por.push(`Da clase en ${n.curso || n.nivel}`);
        } else if (niveles.length && n.nivel in ESCALON) {
          const salto = Math.min(...niveles.map(x => x in ESCALON ? Math.abs(ESCALON[x] - ESCALON[n.nivel]) : 9));
          if (salto > 1) return null;   // demasiado lejos de su curso
          s -= 30;
        } else s -= 25;
      }
      const soloOnline = n.modo === 'online', enPersona = n.modo === 'presencial';
      if (soloOnline && p.modo === 'presencial') return null;
      if (enPersona && p.modo === 'online') return null;
      if (soloOnline) { s += 4; por.push('Da clase online'); }
      else if (n.zona && p.zona) {
        const km = D.distancia(n.zona, p.zona) * 0.075;
        if (km > 12) {
          if (p.modo === 'presencial' || enPersona) return null; // demasiado lejos para ir a casa
          s += 2; por.push('Online (vive lejos de ' + D.zona(n.zona).nombre + ')');
        } else { s += Math.max(0, 25 - km * 3); por.push(p.zona === n.zona ? `Vive en ${D.zona(n.zona).nombre}` : `A ${D.km(n.zona, p.zona)} km de ${D.zona(n.zona).nombre}`); }
      }
      else if (n.zona && !p.zona) { s += 4; por.push('Online, sin desplazamientos'); }
      if (n.precioMax) {
        if (p.precio <= n.precioMax) { s += 10; por.push(`${p.precio} €/h, dentro de tu presupuesto`); }
        else s -= 15 + 5 * Math.min(4, p.precio - n.precioMax);   // pasarse 1 € no es lo mismo que pasarse 8
      }
      if (diasN.length) {
        const libres = (p.libre || []).filter(h => diasN.includes(h[0]));
        if (libres.length) { s += 12; const d = [...new Set(libres.map(h => h[0]))].slice(0, 2); por.push(`Libre ${d.map(x => DIA_TXT[x]).join(' y ')} por la tarde`); } else s -= 10;
      }
      if (n.grupo && p.grupos) { s += 8; por.push('Hace grupos de estudio'); }
      if (n.objetivo === 'Preparar la PAU' && /PAU|EBAU|selectividad/i.test(p.bio || '')) { s += 8; por.push('Prepara la PAU'); }
      if (n.objetivo === 'Organizarse y estudiar mejor' && /estudio|organiz/i.test(p.bio || '')) { s += 8; por.push('Trabaja técnicas de estudio'); }
      if (p.completo) s -= 12;   // con el horario completo, mejor no ponerlo el primero
      s += (p.nota || 4.5) * 3 + Math.min(p.clases || 0, 300) / 60;
      por.push(p.nota ? `★ ${String(p.nota).replace('.', ',')} con ${p.clases} clases` : 'Profe nuevo, revisado en persona');
      return { p, s, por: por.slice(0, 4) };
    }).filter(Boolean).sort((a, b) => b.s - a.s);
    const max = lista[0] ? lista[0].s : 1;
    return lista.slice(0, cuantos).map(x => ({ ...x, encaje: Math.max(62, Math.min(98, Math.round(x.s / max * 97))) }));
  }

  /* Temas habituales de cada curso (para el plan de estudio cuando aún no hay informes de los profes) */
  const TEMAS_CURSO = {
    mat: [
      [/[1-4]º primaria/i, ['Operaciones y cálculo mental', 'Problemas con enunciado', 'Medidas y geometría']],
      [/[56]º primaria/i, ['Fracciones y decimales', 'Problemas con enunciado', 'Geometría y medida']],
      [/[12]º eso/i, ['Números enteros y fracciones', 'Proporcionalidad y porcentajes', 'Ecuaciones de primer grado', 'Geometría plana']],
      [/[34]º eso/i, ['Polinomios y factorización', 'Ecuaciones y sistemas', 'Funciones y gráficas', 'Geometría y trigonometría']],
      [/1º bach/i, ['Trigonometría', 'Números complejos y vectores', 'Funciones y límites', 'Derivadas']],
      [/2º bach/i, ['Matrices y determinantes', 'Derivadas y sus aplicaciones', 'Integrales', 'Geometría en el espacio', 'Probabilidad']]
    ],
    fyq: [
      [/[23]º eso/i, ['La materia y sus cambios', 'Formulación inorgánica', 'Movimiento y fuerzas', 'Energía']],
      [/4º eso/i, ['Cinemática y dinámica', 'Formulación', 'Reacciones químicas y estequiometría', 'Trabajo y energía']],
      [/1º bach/i, ['Formulación orgánica e inorgánica', 'Estequiometría', 'Cinemática', 'Dinámica y energía']],
      [/2º bach/i, ['Campo gravitatorio', 'Campo eléctrico y magnético', 'Ondas', 'Física moderna']]
    ],
    ing: [
      [/primaria/i, ['Vocabulario', 'Present simple y continuous', 'Lectura']],
      [/eso/i, ['Tiempos verbales', 'Vocabulario del tema', 'Reading', 'Writing']],
      [/bach/i, ['Voz pasiva y estilo indirecto', 'Condicionales', 'Reading de examen', 'Writing de opinión']]
    ],
    len: [
      [/primaria/i, ['Ortografía', 'Comprensión lectora', 'Gramática', 'Redacción']],
      [/eso/i, ['Ortografía', 'Morfología', 'Sintaxis de la oración simple', 'Comentario de texto']],
      [/bach/i, ['Sintaxis de la oración compuesta', 'Comentario crítico', 'Literatura', 'Ortografía y redacción']]
    ]
  };
  const temasDeCurso = (asig, curso) => { const f = curso && (TEMAS_CURSO[asig] || []).find(([re]) => re.test(curso)); return f ? f[1] : []; };

  /* Texto que se va escribiendo letra a letra */
  async function escribir(el, txt, vel = 14) {
    el.textContent = '';
    for (let i = 0; i < txt.length; i++) { el.textContent += txt[i]; if (i % 2 === 0) await new Promise(r => setTimeout(r, vel)); }
  }
  const espera = ms => new Promise(r => setTimeout(r, ms));

  return { interpretar, recomendar, temasDeCurso, escribir, espera, normal, DIA_TXT };
})();
