/* ==========================================================
   ClasUno Kids · Juegos de Uno: el contenido
   Cada asignatura tiene una serie de 5 juegos, y cada juego se prepara según el curso (1º a 6º de Primaria).
   Para Mates los ejercicios se inventan cada vez (nunca salen iguales); en Lengua, Inglés y Ciencias salen de las
   listas de abajo, por tramos: «a» = 1º y 2º, «b» = 3º y 4º, «c» = 5º y 6º.
   Tipos de juego (los dibuja assets/juegos.js):
     quiz        preguntas con 3 o 4 respuestas          { preguntas: [{ q, grande?, ops, ok, voz?, idioma? }] }
     burbujas    explota solo las burbujas que cumplen   { regla, items: [{ t, e?, ok }], meta }
     ordenar     pon en orden letras, palabras o pasos   { rondas: [{ instr, items, unir, pista? }] }
     parejas     memoria: une cada carta con su pareja   { pares: [[a, b]], idioma? }
     clasificar  lleva cada cosa a su cesta              { cestas: [{ t, e }], items: [{ t, e?, c }] }
   Para añadir palabras o preguntas basta con tocar las listas: no hace falta cambiar nada más.
   ========================================================== */
window.JUEGOS_DATOS = (() => {
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const mezcla = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const toma = (l, n) => mezcla(l).slice(0, n);
  const tramo = c => (c <= 2 ? 'a' : c <= 4 ? 'b' : 'c');
  const coma = n => String(Math.round(n * 100) / 100).replace('.', ',');
  const miles = n => n.toLocaleString('es-ES');
  // Respuestas falsas cerca de la buena (sin repetir y sin negativos)
  function opciones(ok, cerca, fmt = String, n = 4) {
    const s = new Set([fmt(ok)]); const l = [ok];
    const saltos = mezcla(cerca); let i = 0;
    while (l.length < n && i < 60) { const v = ok + (saltos[i % saltos.length] || 1) * (i >= saltos.length ? 2 : 1); i++; if (v >= 0 && !s.has(fmt(v))) { s.add(fmt(v)); l.push(v); } }
    return { ops: mezcla(l).map(fmt), ok: fmt(ok) };
  }
  const NOMBRES = ['Lucía', 'Hugo', 'Martina', 'Leo', 'Sofía', 'Mateo', 'Valeria', 'Pablo', 'Daniela', 'Álex', 'Noa', 'Marco'];
  const nom = () => NOMBRES[rnd(0, NOMBRES.length - 1)];

  /* ---------------- MATEMÁTICAS (se inventan cada vez) ---------------- */
  function cuenta(c) {
    if (c === 1) { const a = rnd(2, 12), b = rnd(1, 8); return Math.random() < .6 ? [`${a} + ${b}`, a + b] : [`${a + b} − ${b}`, a]; }
    if (c === 2) { const a = rnd(12, 60), b = rnd(5, 35); return Math.random() < .55 ? [`${a} + ${b}`, a + b] : [`${a + b} − ${b}`, a]; }
    if (c === 3) { if (Math.random() < .6) { const a = rnd(2, 10), b = rnd(2, 10); return [`${a} × ${b}`, a * b]; } const a = rnd(120, 600), b = rnd(40, 300); return [`${a} + ${b}`, a + b]; }
    if (c === 4) { if (Math.random() < .5) { const a = rnd(12, 49), b = rnd(3, 9); return [`${a} × ${b}`, a * b]; } const b = rnd(3, 9), r = rnd(4, 12); return [`${b * r} : ${b}`, r]; }
    if (c === 5) {
      const t = rnd(0, 2);
      if (t === 0) { const a = rnd(10, 60) / 10, b = rnd(10, 40) / 10; return [`${coma(a)} + ${coma(b)}`, Math.round((a + b) * 10) / 10]; }
      if (t === 1) { const a = rnd(11, 99) / 10, k = [10, 100][rnd(0, 1)]; return [`${coma(a)} × ${k}`, Math.round(a * k)]; }
      const b = rnd(11, 19), r = rnd(3, 9); return [`${b * r} : ${b}`, r];
    }
    const t = rnd(0, 2);
    if (t === 0) { const d = [2, 4, 5, 10][rnd(0, 3)], n = rnd(1, d - 1), x = d * rnd(2, 9); return [`${n}/${d} de ${x}`, n * x / d]; }
    if (t === 1) { const p = [10, 20, 25, 50, 75][rnd(0, 4)], x = [20, 40, 60, 80, 100, 200][rnd(0, 5)]; return [`${p} % de ${x}`, p * x / 100]; }
    const b = rnd(2, 5), e = b === 2 ? rnd(2, 5) : rnd(2, 3); return [`${b}${'⁰¹²³⁴⁵'[e]}`, b ** e];
  }
  const fmtNum = v => (Number.isInteger(v) ? miles(v) : coma(v));
  const cercaDe = c => (c <= 2 ? [1, -1, 2, -2, 10, -10] : c <= 4 ? [1, -1, 10, -10, 2, 5] : [1, -1, 10, -10, 0.5, -0.5, 5]);

  function problema(c) {
    const n1 = nom(); let n2 = nom(); while (n2 === n1) n2 = nom(); // dos niños distintos
    if (c === 1) {
      const a = rnd(3, 10), b = rnd(2, 8);
      return mezcla([[`${n1} tiene ${a} canicas y le regalan ${b}. ¿Cuántas tiene ahora?`, a + b], [`En el árbol hay ${a + b} pájaros y se van volando ${b}. ¿Cuántos quedan?`, a], [`${n1} come ${b} fresas y ${n2} come ${a}. ¿Cuántas fresas comen entre los dos?`, a + b]])[0];
    }
    if (c === 2) {
      const a = rnd(20, 60), b = rnd(10, 30);
      return mezcla([[`En el autobús van ${a} niños y suben ${b} más. ¿Cuántos niños van ahora?`, a + b], [`${n1} tenía ${a + b} cromos y ha regalado ${b}. ¿Cuántos le quedan?`, a], [`Un libro tiene ${a + b} páginas y ${n1} ya ha leído ${a}. ¿Cuántas le faltan?`, b], [`${n1} tiene ${b} años. ¿Cuál es el doble de su edad?`, b * 2]])[0];
    }
    if (c === 3) {
      const a = rnd(3, 9), b = rnd(3, 9);
      return mezcla([[`En cada bolsa hay ${a} caramelos. ¿Cuántos caramelos hay en ${b} bolsas?`, a * b], [`${n1} reparte ${a * b} cromos entre ${b} amigos, a partes iguales. ¿Cuántos le tocan a cada uno?`, a], [`Una mesa tiene 4 patas. ¿Cuántas patas tienen ${a} mesas?`, 4 * a], [`En el cole hay ${a * 100 + 45} alumnos y hoy faltan ${b * 10}. ¿Cuántos han venido?`, a * 100 + 45 - b * 10]])[0];
    }
    if (c === 4) {
      const a = rnd(3, 8), p = rnd(2, 6), bill = a * p <= 20 ? 20 : 50;
      return mezcla([[`${n1} compra ${a} cuadernos a ${p} € cada uno y paga con un billete de ${bill} €. ¿Cuánto le devuelven?`, bill - a * p], [`Un tren lleva ${a} vagones con ${p * 10} personas en cada uno. ¿Cuántas personas van en el tren?`, a * p * 10], [`Hay ${a * p * 3} lápices para repartir en cajas de ${p * 3}. ¿Cuántas cajas se llenan?`, a], [`${n1} ahorra ${p} € cada semana. ¿Cuánto tendrá en ${a * 2} semanas?`, p * a * 2]])[0];
    }
    if (c === 5) {
      const b = rnd(15, 35) / 10, z = rnd(8, 18) / 10, h = rnd(2, 4);
      return mezcla([[`Un bocadillo cuesta ${coma(b)} € y un zumo ${coma(z)} €. ¿Cuánto pagas por los dos (en euros)?`, Math.round((b + z) * 10) / 10], [`Una película dura ${h} horas y media. ¿Cuántos minutos son?`, h * 60 + 30], [`Una cuerda mide ${h * 3} metros. ¿Cuántos centímetros son?`, h * 300], [`${n1} corre ${coma(b)} km cada día. ¿Cuántos km corre en 10 días?`, Math.round(b * 100) / 10]])[0];
    }
    const p = [20, 40, 60, 80, 100][rnd(0, 4)], d = [10, 25, 50][rnd(0, 2)], a = rnd(4, 12), l = rnd(3, 9);
    return mezcla([[`Una camiseta cuesta ${p} € y la rebajan un ${d} %. ¿Cuánto cuesta ahora (en euros)?`, p - p * d / 100], [`Un huerto rectangular mide ${a} m de largo y ${l} m de ancho. ¿Cuál es su área en m²?`, a * l], [`${n1} saca un 6, un 8 y un 7 en tres exámenes. ¿Cuál es su nota media?`, 7], [`En una clase de ${d === 50 ? 24 : 20} alumnos, el ${d === 50 ? 50 : 25} % lleva gafas. ¿Cuántos llevan gafas?`, d === 50 ? 12 : 5]])[0];
  }

  function burbujasMates(c) {
    if (c === 1) return { regla: 'Explota los números mayores que 10', voz: 'Explota los números mayores que diez', items: Array.from({ length: 20 }, (_, i) => ({ t: String(i + 1), ok: i + 1 > 10 })) };
    if (c === 2) return { regla: 'Explota los números pares', voz: 'Explota los números pares: los que se pueden repartir en dos grupos iguales', items: toma(Array.from({ length: 49 }, (_, i) => i + 2), 30).map(n => ({ t: String(n), ok: n % 2 === 0 })) };
    if (c === 3 || c === 4) {
      const k = c === 3 ? rnd(3, 6) : rnd(6, 9), max = k * 10;
      const ok = Array.from({ length: 10 }, (_, i) => k * (i + 1)), no = mezcla(Array.from({ length: max }, (_, i) => i + 1).filter(n => n % k)).slice(0, 14);
      return { regla: c === 3 ? `Explota los resultados de la tabla del ${k}` : `Explota los múltiplos de ${k}`, items: [...ok, ...no].map(n => ({ t: String(n), ok: n % k === 0 })) };
    }
    if (c === 5) { const primo = n => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return n > 1; }; return { regla: 'Explota los números primos', voz: 'Explota los números primos: solo se pueden dividir entre uno y entre sí mismos', items: Array.from({ length: 49 }, (_, i) => i + 2).map(n => ({ t: String(n), ok: primo(n) })) }; }
    const si = ['2/4', '3/6', '4/8', '5/10', '6/12', '10/20', '7/14', '8/16', '1/2', '50/100'], no = ['2/3', '3/5', '4/6', '1/3', '3/4', '5/8', '2/5', '6/10', '1/4', '7/10', '3/9', '4/5'];
    return { regla: 'Explota las fracciones que valen lo mismo que 1/2', voz: 'Explota las fracciones que valen lo mismo que un medio', items: [...si.map(t => ({ t, ok: true })), ...no.map(t => ({ t, ok: false }))] };
  }

  function ordenarMates(c) {
    const ronda = () => {
      let l;
      if (c === 1) l = toma(Array.from({ length: 20 }, (_, i) => i + 1), 4);
      else if (c === 2) l = toma(Array.from({ length: 99 }, (_, i) => i + 1), 5);
      else if (c === 3) l = toma(Array.from({ length: 990 }, (_, i) => i + 10), 5);
      else if (c === 4) l = Array.from({ length: 5 }, () => rnd(1000, 99999));
      else if (c === 5) l = toma([0.1, 0.25, 0.5, 0.75, 1.2, 1.05, 2.3, 0.05, 1.5, 0.8, 2.05, 3.1], 5);
      else l = toma([-5, -3, -2, -1, 0, 1.5, 2, 3.25, 4, -0.5, 6, -7], 5);
      l = [...new Set(l)].sort((a, b) => a - b);
      return { instr: 'Ordena de menor a mayor', items: l.map(fmtNum), unir: '|' };
    };
    return { rondas: Array.from({ length: 5 }, ronda) };
  }

  function parejasMates(c) {
    if (c === 5) return { pares: toma([['1/2', '0,5'], ['1/4', '0,25'], ['3/4', '0,75'], ['1/10', '0,1'], ['1/5', '0,2'], ['2/5', '0,4'], ['1/100', '0,01'], ['3/10', '0,3']], 6) };
    if (c === 6) return { pares: toma([['50 %', '1/2'], ['25 %', '1/4'], ['75 %', '3/4'], ['10 %', '1/10'], ['20 %', '1/5'], ['100 %', 'el total'], ['5 %', '1/20']], 6) };
    const usados = new Set(), pares = [];
    let i = 0;
    while (pares.length < 6 && i++ < 200) {
      let q, r;
      if (c === 1) { const a = rnd(1, 6), b = rnd(1, 4); q = `${a} + ${b}`; r = a + b; }
      else if (c === 2) { const a = rnd(5, 15), b = rnd(2, 9); q = `${a} + ${b}`; r = a + b; }
      else if (c === 3) { const a = rnd(2, 9), b = rnd(2, 9); q = `${a} × ${b}`; r = a * b; }
      else { const b = rnd(2, 9), x = rnd(2, 9); q = `${b * x} : ${b}`; r = x; }
      if (!usados.has(r)) { usados.add(r); pares.push([q, String(r)]); }
    }
    return { pares };
  }

  /* ---------------- LENGUA ---------------- */
  const LETRA = {
    a: [['🐶', 'pe_o', 'rr', ['r']], ['🧀', '_eso', 'qu', ['c', 'k']], ['🐴', '_aballo', 'c', ['qu', 'k']], ['🌙', 'lu_a', 'n', ['m', 'ñ']], ['🎈', 'glo_o', 'b', ['v', 'p']],
      ['☂️', 'para_uas', 'g', ['j']], ['🦒', '_irafa', 'j', ['g']], ['🐑', 'ove_a', 'j', ['g']], ['🍇', 'u_as', 'v', ['b']], ['⭐', 'estre_a', 'll', ['y', 'l']],
      ['🐔', 'ga_ina', 'll', ['y']], ['🐭', 'ra_ón', 't', ['d']], ['🌸', '_lor', 'f', ['v', 'p']], ['🐸', 'ra_a', 'n', ['m', 'ñ']], ['🦷', 'die_te', 'n', ['m']]],
    b: [['⛵', 'nave_ar', 'g', ['j']], ['✍️', 'escri_ir', 'b', ['v']], ['🌱', 'hier_a', 'b', ['v']], ['🌺', 'cla_el', 'v', ['b']], ['🧳', 'via_e', 'j', ['g']],
      ['🦉', 'bú_o', 'h', ['j', 'g']], ['🏰', 'casti_o', 'll', ['y']], ['🌧️', 'llu_ia', 'v', ['b']], ['🔥', 'fue_o', 'g', ['j']], ['🦓', 'ce_ra', 'b', ['v']],
      ['🐝', 'a_eja', 'b', ['v']], ['🌋', 'vol_án', 'c', ['z', 's']], ['🍓', 'fre_a', 's', ['z']], ['🚲', '_icicleta', 'b', ['v']], ['🧭', 'brú_ula', 'j', ['g']]]
  };
  // 5º y 6º: «¿Cuál está bien escrita?» [la buena, las malas…]
  const ESCRITA = [['había', 'habia', 'avía'], ['canción', 'cancion', 'canzión'], ['examen', 'exámen', 'esamen'], ['jóvenes', 'jovenes', 'jóbenes'], ['árbol', 'arbol', 'árvol'],
    ['ahora', 'aora', 'ahóra'], ['bombilla', 'bonbilla', 'bombiya'], ['dirección', 'direción', 'dirreción'], ['murciélago', 'murcielago', 'murciélajo'], ['tranvía', 'tranvia', 'trambía'],
    ['vehículo', 'veículo', 'vehiculo'], ['inmenso', 'imenso', 'inmensso'], ['exhausto', 'exausto', 'exhaústo'], ['hierba', 'hierva (planta)', 'ierba'], ['difícil', 'dificil', 'difízil'], ['jirafa', 'girafa', 'jiráfa']];

  const CLASIF_LENGUA = {
    a: { cestas: [{ t: 'Nombre (una cosa)', e: '🏷️' }, { t: 'Acción', e: '🏃' }],
      items: [['mesa', 0], ['perro', 0], ['saltar', 1], ['comer', 1], ['lápiz', 0], ['correr', 1], ['casa', 0], ['dormir', 1], ['pelota', 0], ['cantar', 1], ['árbol', 0], ['leer', 1], ['nadar', 1], ['flor', 0]] },
    b: { cestas: [{ t: 'Sustantivo', e: '🏷️' }, { t: 'Adjetivo', e: '🎨' }],
      items: [['gato', 0], ['bonito', 1], ['ciudad', 0], ['alto', 1], ['libro', 0], ['feliz', 1], ['montaña', 0], ['rápido', 1], ['flor', 0], ['divertido', 1], ['nube', 0], ['azul', 1], ['amigo', 0], ['suave', 1]] },
    c: { cestas: [{ t: 'Aguda', e: '1️⃣' }, { t: 'Llana', e: '2️⃣' }, { t: 'Esdrújula', e: '3️⃣' }],
      items: [['canción', 0], ['reloj', 0], ['papel', 0], ['café', 0], ['camión', 0], ['árbol', 1], ['mesa', 1], ['lápiz', 1], ['examen', 1], ['azúcar', 1], ['música', 2], ['pájaro', 2], ['teléfono', 2], ['murciélago', 2], ['brújula', 2]] }
  };
  const ORDEN_LENGUA = {
    a: [['☀️', 'sol'], ['🐱', 'gato'], ['🌙', 'luna'], ['🦆', 'pato'], ['🌸', 'flor'], ['🏠', 'casa'], ['☁️', 'nube'], ['🐸', 'rana'], ['🍎', 'manzana'], ['🐻', 'oso'], ['🥛', 'leche'], ['⚽', 'pelota']],
    b: ['El perro juega en el parque.', 'Mi hermana lee un libro.', 'Los niños cantan en clase.', 'Hoy hace mucho sol.', 'Me gusta comer fruta.', 'La luna brilla de noche.', 'Mi abuelo cuida su huerto.', 'Las abejas hacen miel.'],
    c: ['Ayer fuimos al museo con nuestra profesora.', 'El agua del río estaba muy fría.', 'Cuando llueve, me pongo las botas.', 'Mi equipo ganó el partido del sábado.', 'Los astronautas viajan en una nave espacial.', 'Esta tarde visitaremos a mis abuelos.']
  };
  const PAREJAS_LENGUA = {
    a: { titulo: 'contrarios', pares: [['alto', 'bajo'], ['día', 'noche'], ['frío', 'calor'], ['grande', 'pequeño'], ['abrir', 'cerrar'], ['triste', 'contento'], ['arriba', 'abajo'], ['rápido', 'lento'], ['lleno', 'vacío']] },
    b: { titulo: 'sinónimos', pares: [['bonito', 'precioso'], ['contento', 'feliz'], ['empezar', 'comenzar'], ['rápido', 'veloz'], ['hablar', 'charlar'], ['mirar', 'observar'], ['enorme', 'gigante'], ['coche', 'automóvil'], ['listo', 'inteligente']] },
    c: { titulo: 'contrarios', pares: [['valiente', 'cobarde'], ['generoso', 'tacaño'], ['antiguo', 'moderno'], ['ancho', 'estrecho'], ['aumentar', 'disminuir'], ['aceptar', 'rechazar'], ['comprar', 'vender'], ['escaso', 'abundante'], ['ganar', 'perder']] }
  };
  const BURBUJAS_LENGUA = {
    a: { regla: 'Explota las palabras que empiezan por M', voz: 'Explota las palabras que empiezan por eme',
      si: ['mamá', 'mesa', 'mono', 'mar', 'moto', 'mano', 'miel', 'mago', 'mula', 'museo'], no: ['luna', 'sol', 'pato', 'casa', 'nube', 'pelo', 'sapo', 'dedo', 'lobo', 'taza'] },
    b: { regla: 'Explota los verbos (las acciones)', si: ['correr', 'saltar', 'escribir', 'pintar', 'nadar', 'jugar', 'reír', 'bailar', 'cocinar', 'dibujar'], no: ['mesa', 'azul', 'feliz', 'coche', 'rápido', 'nube', 'ventana', 'alto', 'perro', 'dulce'] },
    c: { regla: 'Explota los verbos en pasado', si: ['comí', 'corrió', 'saltaron', 'escribió', 'viajé', 'dibujaste', 'bailaron', 'subió', 'leímos', 'cantó'], no: ['como', 'corre', 'saltarán', 'escribe', 'viajaré', 'dibujas', 'bailan', 'sube', 'leeremos', 'canta'] }
  };

  /* ---------------- INGLÉS ---------------- */
  const VOC = {
    a: [['🐶', 'dog'], ['🐱', 'cat'], ['🐦', 'bird'], ['🐟', 'fish'], ['🐴', 'horse'], ['🐮', 'cow'], ['🐷', 'pig'], ['🦁', 'lion'], ['🐘', 'elephant'], ['🐵', 'monkey'],
      ['🍎', 'apple'], ['🍌', 'banana'], ['🍞', 'bread'], ['🥛', 'milk'], ['🥚', 'egg'], ['✏️', 'pencil'], ['📕', 'book'], ['☀️', 'sun'], ['🏠', 'house'], ['🚗', 'car']],
    b: [['👁️', 'eye'], ['👃', 'nose'], ['👂', 'ear'], ['👄', 'mouth'], ['✋', 'hand'], ['🦶', 'foot'], ['👕', 'T-shirt'], ['👖', 'trousers'], ['👟', 'trainers'], ['🧢', 'cap'],
      ['🧦', 'socks'], ['👗', 'dress'], ['🌧️', 'rainy'], ['❄️', 'snowy'], ['💨', 'windy'], ['☁️', 'cloudy'], ['🎒', 'schoolbag'], ['✂️', 'scissors'], ['📏', 'ruler'], ['🍓', 'strawberry']],
    c: [['🏃', 'run'], ['🏊', 'swim'], ['💃', 'dance'], ['🎤', 'sing'], ['📖', 'read'], ['✍️', 'write'], ['😴', 'sleep'], ['🍳', 'cook'], ['👩‍⚕️', 'doctor'], ['👩‍🏫', 'teacher'],
      ['👨‍🚒', 'firefighter'], ['👨‍🍳', 'chef'], ['🧑‍🌾', 'farmer'], ['👩‍🚀', 'astronaut'], ['🏥', 'hospital'], ['🏫', 'school'], ['🏦', 'bank'], ['🚂', 'train'], ['✈️', 'plane'], ['🚲', 'bike']]
  };
  const COLORES = [['#E5402D', 'red'], ['#1F6FEB', 'blue'], ['#1A9E5C', 'green'], ['#FFC83D', 'yellow'], ['#F97316', 'orange'], ['#8B5CF6', 'purple'], ['#F472B6', 'pink'], ['#1F2A44', 'black'], ['#8B5A2B', 'brown']];
  const NUM_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  // 5º y 6º: gramática [frase con ___, buena, malas…]
  const GRAMATICA = [['She ___ a teacher.', 'is', 'are', 'am'], ['They ___ football every Saturday.', 'play', 'plays', 'playing'], ['I ___ got a dog.', 'have', 'has', 'am'],
    ['He ___ to school by bus.', 'goes', 'go', 'going'], ['There ___ three apples on the table.', 'are', 'is', 'am'], ['___ you swim?', 'Can', 'Does', 'Are'],
    ['My brother ___ like fish.', "doesn't", "don't", "isn't"], ['We ___ watching TV now.', 'are', 'is', 'am'], ['___ is your birthday?', 'When', 'Who', 'What colour'],
    ['Yesterday I ___ to the park.', 'went', 'go', 'goes'], ['An elephant is ___ than a mouse.', 'bigger', 'big', 'biggest'], ['___ are you? I am fine, thank you.', 'How', 'Where', 'Who']];
  const ORDEN_INGLES = {
    a: ['cat', 'dog', 'sun', 'pig', 'red', 'cow', 'egg', 'car', 'book', 'fish'],
    b: ['horse', 'green', 'apple', 'mouth', 'snowy', 'pencil', 'monkey', 'yellow'],
    c: ['I have got a dog.', 'She is my sister.', 'We play football on Monday.', 'My favourite colour is blue.', 'What time is it?', 'He can swim very well.', 'Do you like pizza?']
  };
  const CLASIF_INGLES = {
    a: { cestas: [{ t: 'Animals', e: '🐾' }, { t: 'Food', e: '🍽️' }], items: [['dog', 0, '🐶'], ['cat', 0, '🐱'], ['lion', 0, '🦁'], ['pig', 0, '🐷'], ['fish', 0, '🐟'], ['horse', 0, '🐴'], ['apple', 1, '🍎'], ['bread', 1, '🍞'], ['milk', 1, '🥛'], ['banana', 1, '🍌'], ['egg', 1, '🥚'], ['cheese', 1, '🧀']] },
    b: { cestas: [{ t: 'Clothes', e: '👕' }, { t: 'Body', e: '🧍' }], items: [['T-shirt', 0], ['dress', 0], ['socks', 0], ['cap', 0], ['trousers', 0], ['coat', 0], ['nose', 1], ['hand', 1], ['eye', 1], ['foot', 1], ['ear', 1], ['mouth', 1]] },
    c: { cestas: [{ t: 'One (singular)', e: '1️⃣' }, { t: 'More than one (plural)', e: '🔢' }], items: [['child', 0], ['children', 1], ['mouse', 0], ['mice', 1], ['foot', 0], ['feet', 1], ['tooth', 0], ['teeth', 1], ['man', 0], ['women', 1], ['box', 0], ['buses', 1], ['person', 0], ['people', 1]] }
  };
  const BURBUJAS_INGLES = {
    a: { regla: 'Pop the colours! (los colores)', voz: 'Pop the colours!', si: ['red', 'blue', 'green', 'yellow', 'pink', 'orange', 'purple', 'black', 'brown', 'white'], no: ['dog', 'cat', 'sun', 'book', 'milk', 'car', 'pig', 'egg', 'tree', 'hat'] },
    b: { regla: 'Pop the body parts! (partes del cuerpo)', voz: 'Pop the body parts!', si: ['head', 'arm', 'leg', 'hand', 'foot', 'nose', 'eye', 'ear', 'mouth', 'hair'], no: ['shirt', 'rainy', 'ruler', 'apple', 'socks', 'cloudy', 'bag', 'cap', 'bread', 'dress'] },
    c: { regla: 'Pop the verbs! (acciones)', voz: 'Pop the verbs!', si: ['run', 'swim', 'eat', 'write', 'sing', 'jump', 'read', 'dance', 'sleep', 'cook'], no: ['table', 'happy', 'blue', 'tree', 'doctor', 'school', 'big', 'window', 'teacher', 'train'] }
  };

  /* ---------------- CIENCIAS (Naturales y Sociales) ---------------- */
  const CLASIF_CIENCIAS = {
    a: { cestas: [{ t: 'Ser vivo', e: '🌱' }, { t: 'No está vivo', e: '🧱' }], items: [['perro', 0, '🐶'], ['árbol', 0, '🌳'], ['girasol', 0, '🌻'], ['pez', 0, '🐟'], ['seta', 0, '🍄'], ['pájaro', 0, '🐦'], ['piedra', 1, '🪨'], ['coche', 1, '🚗'], ['peluche', 1, '🧸'], ['agua', 1, '💧'], ['móvil', 1, '📱'], ['silla', 1, '🪑']] },
    b: { cestas: [{ t: 'Vertebrado (con huesos)', e: '🦴' }, { t: 'Invertebrado', e: '🐚' }], items: [['perro', 0, '🐶'], ['águila', 0, '🦅'], ['serpiente', 0, '🐍'], ['rana', 0, '🐸'], ['pez', 0, '🐟'], ['caballo', 0, '🐴'], ['caracol', 1, '🐌'], ['mariposa', 1, '🦋'], ['araña', 1, '🕷️'], ['pulpo', 1, '🐙'], ['abeja', 1, '🐝'], ['lombriz', 1, '🪱']] },
    c: { cestas: [{ t: 'Sólido', e: '🧱' }, { t: 'Líquido', e: '🌊' }, { t: 'Gas', e: '☁️' }], items: [['piedra', 0, '🪨'], ['hielo', 0, '🧊'], ['madera', 0, '🪵'], ['moneda', 0, '🪙'], ['agua', 1, '💧'], ['leche', 1, '🥛'], ['aceite', 1, '🫗'], ['zumo', 1, '🧃'], ['aire', 2, '💨'], ['vapor de agua', 2, '♨️'], ['oxígeno', 2, '🫧'], ['helio del globo', 2, '🎈']] }
  };
  // [pregunta, buena, malas…]
  const QUIZ_CIENCIAS = {
    a: [['¿Con qué sentido notamos los olores?', 'El olfato', 'El oído', 'El tacto'], ['¿Qué necesita una planta para vivir?', 'Agua, aire y luz', 'Solo arena', 'Chocolate'], ['¿Cuántas patas tiene una araña?', '8', '6', '4'],
      ['¿En qué estación se caen las hojas de muchos árboles?', 'En otoño', 'En verano', 'En primavera'], ['¿Qué animal nace de un huevo?', 'La gallina', 'El perro', 'La vaca'], ['¿Con qué parte del cuerpo vemos?', 'Con los ojos', 'Con las orejas', 'Con la nariz'],
      ['¿Cuántos días tiene una semana?', '7', '5', '10'], ['¿Cuántos meses tiene un año?', '12', '10', '7'], ['¿Qué come una vaca?', 'Hierba', 'Carne', 'Peces'], ['¿Quién apaga los incendios?', 'Los bomberos', 'Los médicos', 'Los cocineros']],
    b: [['¿Qué órgano bombea la sangre por el cuerpo?', 'El corazón', 'El estómago', 'El pulmón'], ['¿Con qué órganos respiramos?', 'Con los pulmones', 'Con los riñones', 'Con el corazón'], ['¿Cuál es el planeta más cercano al Sol?', 'Mercurio', 'Marte', 'Júpiter'],
      ['Los animales que solo comen plantas se llaman…', 'Herbívoros', 'Carnívoros', 'Omnívoros'], ['¿Qué parte de la planta absorbe el agua del suelo?', 'La raíz', 'La flor', 'La hoja'], ['¿Cuánto tarda la Tierra en dar una vuelta al Sol?', 'Un año', 'Un día', 'Un mes'],
      ['¿Cuál es la capital de España?', 'Madrid', 'Barcelona', 'Sevilla'], ['¿Cuál es el océano más grande?', 'El Pacífico', 'El Atlántico', 'El Índico'], ['¿Cuánto tarda la Tierra en girar sobre sí misma?', 'Un día', 'Un año', 'Una semana'],
      ['¿Qué río pasa por Madrid?', 'El Manzanares', 'El Ebro', 'El Guadalquivir']],
    c: [['¿Cuál es la unidad más pequeña de los seres vivos?', 'La célula', 'El órgano', 'El átomo de oro'], ['¿Qué órgano filtra la sangre y fabrica la orina?', 'El riñón', 'El hígado', 'El corazón'], ['¿Qué parte de la célula guarda la información genética?', 'El núcleo', 'La membrana', 'El citoplasma'],
      ['¿Cuál de estas energías es renovable?', 'La eólica', 'El carbón', 'El petróleo'], ['¿Cuántas comunidades autónomas tiene España?', '17', '15', '20'], ['¿En qué año se aprobó la Constitución española?', '1978', '1492', '2000'],
      ['¿Cuál es el planeta más grande del sistema solar?', 'Júpiter', 'La Tierra', 'Marte'], ['¿En qué mar desemboca el río Ebro?', 'En el Mediterráneo', 'En el Cantábrico', 'En el Atlántico'], ['¿Qué órgano controla todo el cuerpo?', 'El cerebro', 'El estómago', 'El pulmón'],
      ['¿Cómo se llama la capa de aire que rodea la Tierra?', 'La atmósfera', 'La corteza', 'El núcleo']]
  };
  const ORDEN_CIENCIAS = {
    a: [{ instr: 'Ordena cómo crece una planta', items: ['semilla 🌰', 'brote 🌱', 'planta 🌿', 'flor 🌸'] }, { instr: 'Ordena la vida de la mariposa', items: ['huevo 🥚', 'oruga 🐛', 'crisálida', 'mariposa 🦋'] },
      { instr: 'Ordena las estaciones, empezando por la primavera', items: ['primavera 🌷', 'verano ☀️', 'otoño 🍂', 'invierno ❄️'] }, { instr: 'Ordena los días, empezando por el lunes', items: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'] },
      { instr: 'Ordena las partes del día', items: ['mañana 🌅', 'mediodía 🌞', 'tarde 🌇', 'noche 🌙'] }],
    b: [{ instr: 'Ordena los planetas desde el más cercano al Sol', items: ['Mercurio', 'Venus', 'Tierra', 'Marte'] }, { instr: 'Ordena el camino de la comida', items: ['boca', 'esófago', 'estómago', 'intestino'] },
      { instr: 'Ordena las etapas de la vida', items: ['bebé 👶', 'niño 🧒', 'adolescente', 'adulto 🧑', 'anciano 👴'] }, { instr: 'Ordena el ciclo del agua, empezando por el Sol que calienta el mar', items: ['evaporación', 'condensación (nubes)', 'precipitación (lluvia)', 'el agua vuelve al mar'] },
      { instr: 'Ordena de más pequeño a más grande', items: ['barrio', 'pueblo o ciudad', 'provincia', 'comunidad autónoma', 'país'] }],
    c: [{ instr: 'Ordena las etapas de la historia', items: ['Prehistoria', 'Edad Antigua', 'Edad Media', 'Edad Moderna', 'Edad Contemporánea'] }, { instr: 'Ordena de lo más simple a lo más complejo', items: ['célula', 'tejido', 'órgano', 'aparato', 'organismo'] },
      { instr: 'Ordena los planetas desde el Sol', items: ['Mercurio', 'Venus', 'Tierra', 'Marte', 'Júpiter'] }, { instr: 'Ordena los planetas exteriores desde el Sol', items: ['Júpiter', 'Saturno', 'Urano', 'Neptuno'] },
      { instr: 'Ordena el camino del aire al respirar', items: ['nariz', 'faringe', 'laringe', 'tráquea', 'pulmones'] }]
  };
  const PAREJAS_CIENCIAS = {
    a: { titulo: 'cada animal con su cría', pares: [['vaca 🐄', 'ternero'], ['gallina 🐔', 'pollito 🐤'], ['oveja 🐑', 'cordero'], ['caballo 🐴', 'potro'], ['perro 🐶', 'cachorro'], ['rana 🐸', 'renacuajo'], ['cerdo 🐷', 'cochinillo']] },
    b: { titulo: 'cada órgano con lo que hace', pares: [['corazón ❤️', 'bombea la sangre'], ['pulmones 🫁', 'respirar'], ['estómago', 'digerir la comida'], ['cerebro 🧠', 'pensar y mandar'], ['ojos 👀', 'ver'], ['huesos 🦴', 'sostener el cuerpo'], ['músculos 💪', 'movernos']] },
    c: { titulo: 'cada comunidad con su capital', pares: [['Andalucía', 'Sevilla'], ['Cataluña', 'Barcelona'], ['Galicia', 'Santiago de Compostela'], ['Aragón', 'Zaragoza'], ['País Vasco', 'Vitoria-Gasteiz'], ['Comunidad Valenciana', 'Valencia'], ['Asturias', 'Oviedo'], ['Cantabria', 'Santander'], ['La Rioja', 'Logroño'], ['Navarra', 'Pamplona']] }
  };
  const BURBUJAS_CIENCIAS = {
    a: { regla: 'Explota los animales que vuelan', si: [['pájaro', '🐦'], ['mariposa', '🦋'], ['abeja', '🐝'], ['águila', '🦅'], ['murciélago', '🦇'], ['pato', '🦆'], ['mosca', '🪰'], ['búho', '🦉']], no: [['perro', '🐶'], ['pez', '🐟'], ['caracol', '🐌'], ['tortuga', '🐢'], ['gato', '🐱'], ['caballo', '🐴'], ['serpiente', '🐍'], ['vaca', '🐄']] },
    b: { regla: 'Explota los mamíferos', si: [['perro', '🐶'], ['delfín', '🐬'], ['murciélago', '🦇'], ['vaca', '🐄'], ['ballena', '🐋'], ['elefante', '🐘'], ['conejo', '🐰'], ['oso', '🐻']], no: [['serpiente', '🐍'], ['rana', '🐸'], ['águila', '🦅'], ['pez', '🐟'], ['tortuga', '🐢'], ['gallina', '🐔'], ['cocodrilo', '🐊'], ['pulpo', '🐙']] },
    c: { regla: 'Explota las energías renovables', si: [['solar', '☀️'], ['eólica', '💨'], ['hidráulica', '💧'], ['mareomotriz', '🌊'], ['geotérmica', '🌋'], ['biomasa', '🌿']], no: [['petróleo', '🛢️'], ['carbón', '⚫'], ['gas natural', '🔥'], ['nuclear', '☢️']] }
  };

  /* ---------------- Las series: 5 juegos por asignatura ---------------- */
  const conPregunta = ([q, ok, ...malas]) => ({ q, ops: mezcla([ok, ...malas]), ok });
  const ASIGNATURAS = [
    { id: 'mat', nombre: 'Mates', e: '🔢', c: 'var(--k-cielo)', hola: '¡Números a la vista! Vamos a calcular, ordenar y resolver problemas.' },
    { id: 'len', nombre: 'Lengua', e: '📚', c: 'var(--k-coral)', hola: '¡Palabras mágicas! Hoy jugamos con letras, palabras y frases.' },
    { id: 'ing', nombre: 'Inglés', e: '🌍', c: 'var(--k-lila)', hola: "Hello! Let's play in English. ¡Toca las palabras para oír cómo suenan!" },
    { id: 'cie', nombre: 'Ciencias', e: '🔬', c: 'var(--k-menta)', hola: '¡Exploradores! Animales, plantas, el cuerpo y el mundo.' }
  ];

  function serie(asig, c) {
    const t = tramo(c);
    if (asig === 'mat') return [
      { titulo: 'Cálculo veloz', e: '⚡', tipo: 'quiz', intro: 'Resuelve cada cuenta. ¡Sin prisa, pero sin pausa!', crear: () => ({ preguntas: Array.from({ length: 8 }, () => { const [q, r] = cuenta(c); const o = opciones(r, cercaDe(c), fmtNum); return { q: '¿Cuánto es?', grande: q, ...o }; }) }) },
      { titulo: 'Burbujas de números', e: '🫧', tipo: 'burbujas', crear: () => { const b = burbujasMates(c); return { ...b, meta: 10, items: b.items }; } },
      { titulo: 'Fila de números', e: '📏', tipo: 'ordenar', intro: 'Pon los números en fila, del más pequeño al más grande.', crear: () => ordenarMates(c) },
      { titulo: 'Parejas de cuentas', e: '🃏', tipo: 'parejas', intro: c >= 5 ? 'Une cada carta con la que vale lo mismo.' : 'Une cada cuenta con su resultado. ¡Acuérdate de dónde está cada carta!', crear: () => parejasMates(c) },
      { titulo: 'Problemas de Uno', e: '🧩', tipo: 'quiz', intro: 'Lee bien cada problema. ¿Hay que sumar, restar, multiplicar o repartir?', crear: () => ({ preguntas: Array.from({ length: 6 }, () => { const [q, r] = problema(c); const o = opciones(r, cercaDe(c), fmtNum); return { q, ...o }; }) }) }
    ];
    if (asig === 'len') return [
      t === 'c'
        ? { titulo: '¿Cuál está bien escrita?', e: '✍️', tipo: 'quiz', intro: 'Elige la palabra que está bien escrita. ¡Ojo con las tildes y las haches!', crear: () => ({ preguntas: toma(ESCRITA, 8).map(([ok, ...m]) => ({ q: '¿Cuál está bien escrita?', ops: mezcla([ok, ...m]), ok })) }) }
        : { titulo: '¿Qué letra falta?', e: '🔤', tipo: 'quiz', intro: 'Mira el dibujo y elige la letra que falta.', crear: () => ({ preguntas: toma(LETRA[t], 8).map(([e, w, ok, m]) => ({ q: '¿Qué letra falta?', grande: `${e} ${w.replace('_', '__')}`, ops: mezcla([ok, ...m]), ok, voz: '¿Qué letra falta?', despues: w.replace('_', ok) })) }) },
      { titulo: 'Las cestas de palabras', e: '🧺', tipo: 'clasificar', intro: t === 'c' ? '¿Dónde lleva la fuerza la palabra? Al final: aguda. En la penúltima: llana. Antes: esdrújula.' : t === 'b' ? 'Los sustantivos nombran cosas, personas o animales. Los adjetivos dicen cómo son.' : 'Las cosas tienen nombre. Las acciones son lo que hacemos.', crear: () => { const d = CLASIF_LENGUA[t]; return { cestas: d.cestas, items: toma(d.items, 10).map(([x, k]) => ({ t: x, c: k })) }; } },
      { titulo: t === 'a' ? 'Forma la palabra' : 'Forma la frase', e: '🧱', tipo: 'ordenar', intro: t === 'a' ? 'Ordena las letras para escribir lo que ves en el dibujo.' : 'Ordena las palabras para que la frase tenga sentido. La mayúscula va al principio y el punto, al final.',
        crear: () => ({ rondas: t === 'a' ? toma(ORDEN_LENGUA.a, 5).map(([e, w]) => ({ instr: 'Ordena las letras', pista: e, items: [...w], unir: '' })) : toma(ORDEN_LENGUA[t], 5).map(f => ({ instr: 'Ordena la frase', items: f.split(' '), unir: ' ' })) }) },
      { titulo: `Parejas de ${PAREJAS_LENGUA[t].titulo}`, e: '🃏', tipo: 'parejas', intro: t === 'b' ? 'Busca las palabras que significan lo mismo.' : 'Busca cada palabra con su contraria.', crear: () => ({ pares: toma(PAREJAS_LENGUA[t].pares, 6) }) },
      { titulo: 'Burbujas de palabras', e: '🫧', tipo: 'burbujas', crear: () => { const b = BURBUJAS_LENGUA[t]; return { regla: b.regla, voz: b.voz, meta: 8, items: [...b.si.map(x => ({ t: x, ok: true })), ...b.no.map(x => ({ t: x, ok: false }))] }; } }
    ];
    if (asig === 'ing') {
      const voc = VOC[t];
      return [
        { titulo: 'Memory in English', e: '🃏', tipo: 'parejas', idioma: 'en', intro: 'Une cada dibujo con su palabra en inglés. Al tocar una palabra, la oyes.', crear: () => ({ idioma: 'en', pares: (t === 'a' && Math.random() < .5 ? toma(COLORES, 6).map(([col, w]) => [`<i class="jg-color" style="--c:${col}"></i>`, w]) : toma(voc, 6)) }) },
        t === 'c'
          ? { titulo: 'Grammar time', e: '📝', tipo: 'quiz', idioma: 'en', intro: 'Elige la palabra que completa la frase en inglés.', crear: () => ({ idioma: 'en', preguntas: toma(GRAMATICA, 8).map(([f, ok, ...m]) => ({ q: 'Complete the sentence', grande: f, ops: mezcla([ok, ...m]), ok, voz: f.replace('___', '...'), idioma: 'en', despues: f.replace('___', ok) })) }) }
          : { titulo: "What's this?", e: '❓', tipo: 'quiz', idioma: 'en', intro: '¿Cómo se dice en inglés? Elige la palabra.', crear: () => ({ idioma: 'en', preguntas: (t === 'a' ? [...toma(voc, 6), ...toma(Array.from({ length: 10 }, (_, i) => [String(i + 1), NUM_EN[i + 1]]), 2)] : [...toma(voc, 6), ...toma(Array.from({ length: 10 }, (_, i) => [String(i + 11), NUM_EN[i + 11]]), 2)])
              .map(([e, w], _, todos) => ({ q: "What's this?", grande: e, ops: mezcla([w, ...toma(todos.filter(x => x[1] !== w).map(x => x[1]), 2)]), ok: w, voz: "What's this?", idioma: 'en', despues: w })) }) },
        { titulo: t === 'c' ? 'Make the sentence' : 'Spell the word', e: '🧱', tipo: 'ordenar', idioma: 'en', intro: t === 'c' ? 'Ordena las palabras para formar la frase en inglés.' : 'Ordena las letras para escribir la palabra en inglés.',
          crear: () => ({ idioma: 'en', rondas: toma(ORDEN_INGLES[t], 5).map(w => {
            const v = [...VOC.a, ...VOC.b].find(x => x[1] === w); const col = COLORES.find(x => x[1] === w);
            return t === 'c' ? { instr: 'Make the sentence', items: w.split(' '), unir: ' ', voz: w } : { instr: 'Spell the word', pista: v ? v[0] : col ? `<i class="jg-color" style="--c:${col[0]}"></i>` : '', items: [...w], unir: '', voz: w };
          }) }) },
        { titulo: 'Sort it out!', e: '🧺', tipo: 'clasificar', idioma: 'en', intro: 'Lleva cada palabra a su cesta. Si no sabes qué es, tócala para oírla.', crear: () => { const d = CLASIF_INGLES[t]; return { idioma: 'en', cestas: d.cestas, items: toma(d.items, 10).map(([x, k, e]) => ({ t: x, c: k, e })) }; } },
        { titulo: 'Bubble pop', e: '🫧', tipo: 'burbujas', idioma: 'en', crear: () => { const b = BURBUJAS_INGLES[t]; return { idioma: 'en', regla: b.regla, voz: b.voz, meta: 8, items: [...b.si.map(x => ({ t: x, ok: true })), ...b.no.map(x => ({ t: x, ok: false }))] }; } }
      ];
    }
    return [
      { titulo: 'Las cestas de la ciencia', e: '🧺', tipo: 'clasificar', intro: t === 'a' ? 'Los seres vivos nacen, crecen, se alimentan y se reproducen. ¿Cuáles lo hacen?' : t === 'b' ? 'Los vertebrados tienen esqueleto con columna vertebral. Los invertebrados, no.' : 'La materia puede estar en estado sólido, líquido o gaseoso.', crear: () => { const d = CLASIF_CIENCIAS[t]; return { cestas: d.cestas, items: toma(d.items, 10).map(([x, k, e]) => ({ t: x, c: k, e })) }; } },
      { titulo: 'El gran concurso', e: '🏆', tipo: 'quiz', intro: '¡Bienvenido al concurso de Uno! Elige la respuesta correcta.', crear: () => ({ preguntas: toma(QUIZ_CIENCIAS[t], 8).map(conPregunta) }) },
      { titulo: 'Paso a paso', e: '🪜', tipo: 'ordenar', intro: 'Pon cada cosa en su orden.', crear: () => ({ rondas: toma(ORDEN_CIENCIAS[t], 4).map(r => ({ ...r, unir: '|' })) }) },
      { titulo: { a: 'Mamás y crías', b: 'El cuerpo en parejas', c: 'Comunidades y capitales' }[t], e: '🃏', tipo: 'parejas', intro: `Une ${PAREJAS_CIENCIAS[t].titulo}.`, crear: () => ({ pares: toma(PAREJAS_CIENCIAS[t].pares, 6) }) },
      { titulo: 'Burbujas de la naturaleza', e: '🫧', tipo: 'burbujas', crear: () => { const b = BURBUJAS_CIENCIAS[t]; return { regla: b.regla, meta: t === 'c' ? 6 : 8, items: [...b.si.map(([x, e]) => ({ t: x, e, ok: true })), ...b.no.map(([x, e]) => ({ t: x, e, ok: false }))] }; } }
    ];
  }

  return { ASIGNATURAS, serie, mezcla, toma, rnd, tramo };
})();
