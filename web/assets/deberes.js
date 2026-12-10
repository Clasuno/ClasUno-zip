/* Corrector de deberes: prepara las fotos, llama a la IA (función «corregir-deberes» de Supabase)
   y pinta la corrección. Lo usan la portada (resumen) y deberes.html (corrección completa).
   Si la función aún no está activada, enseña una hoja de ejemplo ya corregida y lo dice. */
window.Deberes = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const FUNCION = 'corregir-deberes';

  /* ---------- Hoja de ejemplo (assets/ejemplos/deberes-ejemplo.jpg), corregida a mano ---------- */
  const caja = (y, w) => ({ x: 6.2, y, w, h: 6.8 });
  const EJEMPLO = {
    es_tarea: true, mensaje: '', asignatura: 'Matemáticas', asig_id: 'mat', curso: '3º ESO', tema: 'Ecuaciones de primer y segundo grado',
    resumen: 'Sabe resolver ecuaciones y usa bien la fórmula general. Casi todos los fallos vienen de los signos: al pasar términos de un lado al otro y dentro de la fórmula.',
    ejercicios: [
      { numero: '1', imagen: 0, caja: caja(15.1, 61), enunciado: '2x + 6 = 14', respuesta_alumno: '2x = 14 + 6 → 2x = 20 → x = 10', estado: 'mal', solucion: 'x = 4',
        tipo_error: 'Signo al pasar términos', donde_falla: '2x = 14 + 6',
        por_que: 'El 6 está sumando a la izquierda. Al pasarlo a la derecha tiene que pasar restando, y lo has dejado sumando.',
        pista: 'Fíjate en el +6: si está sumando en un lado, ¿cómo pasa al otro lado del igual?',
        pasos: ['Queremos dejar la x sola. Primero quitamos el +6.', 'El +6 está sumando, así que pasa restando: 2x = 14 − 6', 'Restamos: 2x = 8', 'El 2 multiplica a la x, así que pasa dividiendo: x = 8 ÷ 2', 'x = 4. Comprobación: 2·4 + 6 = 14 ✓'], duda: '' },
      { numero: '2', imagen: 0, caja: caja(26.2, 61.3), enunciado: '3(x − 2) = 12', respuesta_alumno: '3x − 6 = 12 → 3x = 18 → x = 6', estado: 'bien', solucion: 'x = 6',
        tipo_error: '', donde_falla: '', por_que: 'Has multiplicado el 3 por los dos términos del paréntesis y el −6 ha pasado sumando. Perfecto.', pista: '',
        pasos: ['Quitamos el paréntesis: 3·x − 3·2 = 12 → 3x − 6 = 12', 'El −6 pasa sumando: 3x = 18', 'x = 18 ÷ 3 = 6. Comprobación: 3·(6 − 2) = 12 ✓'], duda: '' },
      { numero: '3', imagen: 0, caja: caja(37.3, 41), enunciado: 'x/4 + 1 = 3', respuesta_alumno: 'x/4 = 2 → x = 8', estado: 'bien', solucion: 'x = 8',
        tipo_error: '', donde_falla: '', por_que: 'Bien: el 1 pasa restando y el 4, que divide, pasa multiplicando.', pista: '',
        pasos: ['El +1 pasa restando: x/4 = 3 − 1 = 2', 'El 4 está dividiendo, así que pasa multiplicando: x = 2·4 = 8', 'Comprobación: 8/4 + 1 = 3 ✓'], duda: '' },
      { numero: '4', imagen: 0, caja: caja(48.4, 68.4), enunciado: '5x − 3 = 2x + 9', respuesta_alumno: '5x + 2x = 9 − 3 → 7x = 6 → x = 6/7', estado: 'mal', solucion: 'x = 4',
        tipo_error: 'Signo al pasar términos', donde_falla: '5x + 2x = 9 − 3',
        por_que: 'Has movido dos términos y a los dos les has dejado el signo como estaba: el +2x pasa a la izquierda restando (−2x) y el −3 pasa a la derecha sumando (+3).',
        pista: 'Cada término que cambia de lado cambia de signo. ¿Cómo queda el 2x al pasar a la izquierda? ¿Y el −3 al pasar a la derecha?',
        pasos: ['Juntamos las x a la izquierda y los números a la derecha.', 'El +2x pasa a la izquierda restando: 5x − 2x', 'El −3 pasa a la derecha sumando: 9 + 3', 'Queda 3x = 12', 'x = 12 ÷ 3 = 4. Comprobación: 5·4 − 3 = 17 y 2·4 + 9 = 17 ✓'], duda: '' },
      { numero: '5', imagen: 0, caja: caja(59.6, 71.3), enunciado: 'x² − 5x + 6 = 0', respuesta_alumno: 'x = (5 ± √(25 − 24)) / 2 → x = 3, x = 2', estado: 'bien', solucion: 'x = 3, x = 2',
        tipo_error: '', donde_falla: '', por_que: 'Has sacado bien a, b y c, y has puesto bien el −b (−(−5) = 5). Está perfecto.', pista: '',
        pasos: ['a = 1, b = −5, c = 6', 'Discriminante: b² − 4ac = 25 − 24 = 1', 'x = (5 ± 1) / 2 → x = 3 o x = 2', 'Comprobación: 3² − 5·3 + 6 = 0 ✓'], duda: '' },
      { numero: '6', imagen: 0, caja: caja(70.7, 77.2), enunciado: '2x² + 3x − 2 = 0', respuesta_alumno: 'x = (−3 ± √(9 − 16)) / 4 → no tiene solución', estado: 'mal', solucion: 'x = 1/2, x = −2',
        tipo_error: 'Signos en la fórmula general', donde_falla: '√(9 − 16)',
        por_que: 'c vale −2, es negativo. En la fórmula va −4·a·c = −4·2·(−2) = +16, así que dentro de la raíz queda 9 + 16, no 9 − 16. Por ese signo te salía una raíz negativa.',
        pista: 'Escribe a, b y c con su signo antes de usar la fórmula. ¿Cuánto vale c? ¿Qué pasa al multiplicar −4 por un número negativo?',
        pasos: ['a = 2, b = 3, c = −2 (con su signo)', 'Discriminante: b² − 4ac = 9 − 4·2·(−2) = 9 + 16 = 25', '√25 = 5', 'x = (−3 ± 5) / 4', 'x = 2/4 = 1/2  o  x = −8/4 = −2', 'Comprobación con x = −2: 2·4 + 3·(−2) − 2 = 0 ✓'], duda: '' },
      { numero: '7', imagen: 0, caja: caja(81.8, 64.7), enunciado: '4(x + 1) = 2x', respuesta_alumno: '4x + 1 = 2x → 2x = −1 → x = −1/2', estado: 'mal', solucion: 'x = −2',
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
  };
  const IMG_EJEMPLO = 'assets/ejemplos/deberes-ejemplo.jpg';

  /* ---------- Fotos: se reducen en el navegador antes de enviarlas ---------- */
  async function prepararFoto(archivo, lado = 1600) {
    if (!/^image\//.test(archivo.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(archivo.name)) throw new Error('Ese archivo no es una imagen.');
    const url = URL.createObjectURL(archivo);
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se puede abrir esa foto. Prueba con una JPG o PNG.')); i.src = url; });
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL('image/jpeg', 0.85);
    URL.revokeObjectURL(url);
    return { tipo: 'image/jpeg', datos: dataUrl.split(',')[1], url: dataUrl, ancho: c.width, alto: c.height };
  }

  /* ---------- Llamada a la IA ---------- */
  // Devuelve {ok, ...} o {sinIA: true} si la función no está desplegada / no hay conexión.
  async function llamar(cuerpo) {
    const sb = window.SUPA && SUPA.sb;
    if (!sb || !sb.functions) return { sinIA: true };
    try {
      const { data, error } = await sb.functions.invoke(FUNCION, { body: cuerpo });
      if (!error) return data;
      const r = error.context;
      if (r && typeof r.status === 'number') {
        if (r.status === 404 || r.status === 503) return { sinIA: true }; // no desplegada o sin clave
        try { const j = await r.json(); if (j && j.error) return { ok: false, error: j.error }; } catch (e) {}
        return { ok: false, error: 'El corrector ha fallado (' + r.status + '). Vuelve a intentarlo.' };
      }
      // Sin conexión no se enseña la hoja de ejemplo como si fuera la suya
      return navigator.onLine === false ? { ok: false, error: 'No hay conexión a internet. Vuelve a intentarlo cuando tengas.' } : { sinIA: true };
    } catch (e) { return navigator.onLine === false ? { ok: false, error: 'No hay conexión a internet. Vuelve a intentarlo cuando tengas.' } : { sinIA: true }; }
  }

  async function corregir({ imagenes = [], texto = '', curso = '', asignatura = '', enfoque = 'corregir' }) {
    const r = await llamar({ modo: 'corregir', imagenes: imagenes.map(i => ({ tipo: i.tipo, datos: i.datos })), texto, curso, asignatura, enfoque });
    if (window.medir) medir('corrector', (asignatura || '-') + '|' + (r.sinIA ? 'hoja de ejemplo' : r.ok ? 'corregido' : 'error'));
    if (r.sinIA) return { ...ejemplo(null, asignatura), aviso: 'La corrección automática todavía no está activada en esta versión de la web. Mientras tanto, así es como corrige una hoja de ejemplo.' };
    if (r.ok && r.resultado) return { ok: true, resultado: normalizar(r.resultado), ia: true };
    return { ok: false, error: r.error || 'No se ha podido corregir. Vuelve a intentarlo.' };
  }

  // Por si la IA devuelve algo incompleto: que la web nunca se rompa
  function normalizar(r) {
    const arr = x => Array.isArray(x) ? x : [];
    r.ejercicios = arr(r.ejercicios).map((e, i) => ({ numero: String(e.numero || i + 1), imagen: e.imagen | 0, caja: e.caja && isFinite(e.caja.x) ? e.caja : null,
      enunciado: e.enunciado || '', respuesta_alumno: e.respuesta_alumno || '', estado: e.estado || 'ilegible', solucion: e.solucion || '', tipo_error: e.tipo_error || '',
      donde_falla: e.donde_falla || '', por_que: e.por_que || '', pista: e.pista || '', pasos: arr(e.pasos), duda: e.duda || '' }));
    r.tipos_error = arr(r.tipos_error); r.practica = arr(r.practica);
    return r;
  }

  /* ---------- Chat de dudas sobre un ejercicio ---------- */
  async function preguntar({ resultado, ejercicio, historial, pregunta, ia }) {
    if (ia) {
      // Con «Solo pistas» el chat tampoco da la solución
      const r = await llamar({ modo: 'pregunta', pregunta, historial, ejercicio, enfoque: resultado.enfoque || (ejercicio.solucion ? 'corregir' : 'pistas'), contexto: { asignatura: resultado.asignatura, curso: resultado.curso, tema: resultado.tema } });
      if (r.ok) return { ok: true, respuesta: r.respuesta, ia: true };
      if (!r.sinIA) return { ok: false, error: r.error };
    }
    await espera(700);
    return { ok: true, respuesta: respuestaEjemplo(ejercicio, pregunta, resultado, historial), ia: false };
  }
  // Sin IA: respuestas sacadas de la propia corrección, según lo que pregunte
  function respuestaEjemplo(e, p, r = {}, h = []) {
    const t = (p || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const yaDicho = x => h.some(m => m.rol === 'tutor' && m.texto.includes(x));
    // «Otra pista»: si la pista ya salió, el primer paso (sin llegar a la solución)
    if (/otra pista|mas pistas?|sigo sin/.test(t) && e.pasos.length) return yaDicho(e.pasos[0]) && e.pasos[1] ? `Vamos un paso más: ${e.pasos[1]}` : `Otra pista: empieza así. ${e.pasos[0]}`;
    if (/otra forma|otra manera|de otro modo|mas facil|no lo pillo/.test(t) && e.pasos.length) return `Piénsalo así, paso a paso:\n${e.pasos.slice(0, Math.min(3, e.pasos.length)).map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n¿Te atreves con el resto?`;
    if (/parecid|ponme uno|otro igual|otro ejercicio|practicar/.test(t) && r.practica && r.practica.length) { const x = r.practica[h.length / 2 % r.practica.length | 0]; return `Prueba este: ${x.enunciado}\n\nCuando lo tengas, compáralo con la solución: ${x.solucion}`; }
    if (/comprueb|compruebo|verific/.test(t)) { const c = e.pasos.find(s => /comprobaci/i.test(s)); return c || 'Sustituye tu resultado en el enunciado: si los dos lados dan lo mismo, está bien.'; }
    if (/pista|ayuda|empez|no se como/.test(t) && e.pista) return e.pista;
    if (/solucion|resultado|cuanto (da|sale)|respuesta/.test(t)) return `Sale ${e.solucion}. Así:\n${e.pasos.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
    if (/paso\s*(\d)/.test(t)) { const n = +t.match(/paso\s*(\d)/)[1]; const s = e.pasos[n - 1]; if (s) return `Paso ${n}: ${s}\n\n${e.pasos[n] ? 'Después: ' + e.pasos[n] : 'Y con eso ya está.'}`; }
    if (/por ?que|no entiendo|explica/.test(t)) return e.por_que + (e.pista ? `\n\nPrueba esto: ${e.pista}` : '');
    if (/otro|parecid|practic/.test(t)) return 'Prueba con los ejercicios de práctica que hay al final de la corrección: son del mismo tipo y llevan la solución para comprobarlo.';
    return `${e.por_que || 'Este ejercicio está bien.'}${e.pista ? '\n\nPista: ' + e.pista : ''}\n\n(En el ejemplo respondo con lo que ya está en la corrección. Con el corrector activado, aquí te contesta a cualquier duda.)`;
  }

  /* ---------- Hojas de ejemplo (assets/ejemplos/deberes-ejemplos.js; si no está, la de ecuaciones) ---------- */
  function ejemplos() {
    const lista = (Array.isArray(window.DEBERES_EJEMPLOS) ? window.DEBERES_EJEMPLOS : []).filter(x => x && x.resultado && Array.isArray(x.resultado.ejercicios) && Array.isArray(x.lineas));
    if (lista.length) return lista.map(x => ({ ...x, resultado: normalizar(JSON.parse(JSON.stringify(x.resultado))) }));
    const r = normalizar(JSON.parse(JSON.stringify(EJEMPLO)));
    return [{ id: 'mates-3eso', etiqueta: 'Mates · 3º ESO', asignatura: r.asignatura, curso: r.curso, titulo: 'Ecuaciones — ejercicios para el jueves',
      lineas: r.ejercicios.map(e => ({ numero: e.numero, texto: `${e.enunciado} → ${e.respuesta_alumno}` })), resultado: r }];
  }
  // Una hoja de ejemplo ya corregida (por id; si no, la primera, o la de la asignatura pedida)
  function ejemplo(id, asignatura) {
    const l = ejemplos(), h = l.find(x => x.id === id) || (asignatura && l.find(x => x.asignatura === asignatura)) || l[0];
    return { ok: true, resultado: h.resultado, ia: false, hoja: h, imagenesEjemplo: h.id === 'mates-3eso' ? [IMG_EJEMPLO] : [] };
  }

  /* ---------- ¿Ahora está bien? Compara una respuesta con la solución ---------- */
  // Subíndices y superíndices (H₂O, x¹⁰, m/s²) se pasan a cifras normales
  const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const cifras = s => String(s ?? '').replace(/[₀-₉]/g, c => SUB.indexOf(c)).replace(/[⁰¹²³⁴-⁹]/g, c => SUP.indexOf(c));
  const norm = s => cifras(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[−–—]/g, '-').replace(/[·×]/g, '*').replace(/\s+/g, ' ').trim();
  // De «3x = 20 − 5 = 15 → x = 5» se queda con lo último: «x = 5»
  const finalDe = s => { const p = String(s ?? '').split(/→|=>/); return p[p.length - 1].trim(); };
  // Los números «pegados» a una letra (el 2 de m/s², el 2 de H₂O, el 10 de x¹⁰) son parte de una unidad o de una fórmula, no un resultado
  // (sin «(?<!…)», que los iPhone con iOS 16.3 o anterior no entienden: el carácter de antes se captura aparte)
  const numeros = s => [...norm(s).replace(/(\d),(\d)/g, '$1.$2').matchAll(/(^|[^a-z\d.^])(-?\d+(?:\.\d+)?(?:\s*\/\s*-?\d+(?:\.\d+)?)?)/g)].map(m => m[2])
    .map(x => x.includes('/') ? (+x.split('/')[0]) / (+x.split('/')[1]) : +x).filter(isFinite);
  // En las respuestas de texto las tildes cuentan («exámen» no es «examen»): aquí no se quitan
  const palabras = s => cifras(s).normalize('NFC').toLowerCase().replace(/[−–—]/g, '-').replace(/[^\p{L}\p{N}' ]/gu, ' ').replace(/\s+/g, ' ').trim();
  function comprobar(resp, sol) {
    if (!String(resp || '').trim() || !sol) return null;
    const fin = finalDe(sol), nS = numeros(fin), nR = numeros(resp);
    if (nS.length) {
      const a = [...nS].sort((x, y) => x - y), b = [...nR].sort((x, y) => x - y);
      const ok = a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6 * Math.max(1, Math.abs(v)));
      // Unidades: si la solución las lleva y la respuesta no, se avisa
      const unidad = (norm(fin).match(/\d\s*([a-z][a-z/²³·*^0-9]*)\s*$/) || [])[1];
      const comoSeEscribe = (String(fin).match(/([^\s\d.,=−-][^\s]*)\s*(?:\([^)]*\))?\s*$/) || [])[1] || unidad;
      return { ok, aviso: ok && unidad && !norm(resp).includes(unidad) ? `Está bien, pero pon también las unidades (${comoSeEscribe}).` : '' };
    }
    const a = palabras(fin), b = palabras(resp);
    return { ok: !!a && (a === b || a.replace(/^(el|la|los|las) /, '') === b.replace(/^(el|la|los|las) /, '')), aviso: '' };
  }
  // Solo se ofrece «Inténtalo otra vez» cuando la solución es corta y comparable
  const reintentable = e => !!e.solucion && finalDe(e.solucion).length <= 60;

  /* ---------- Pintar ---------- */
  const ESTADO = {
    bien: { txt: 'Bien', icono: '✓', cls: 'bien' }, mal: { txt: 'Revisar', icono: '✗', cls: 'mal' }, incompleto: { txt: 'A medias', icono: '½', cls: 'medio' },
    sin_hacer: { txt: 'Sin hacer', icono: '○', cls: 'medio' }, ilegible: { txt: 'No se lee', icono: '?', cls: 'medio' }
  };
  const cuenta = r => { const n = r.ejercicios.length, b = r.ejercicios.filter(e => e.estado === 'bien').length; return { n, b, mal: r.ejercicios.filter(e => e.estado === 'mal' || e.estado === 'incompleto').length }; };
  const ICO = {
    pista: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z"/></svg>',
    lapiz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4"/></svg>',
    pasos: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/></svg>',
    flecha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
  };

  // Recuadros sobre la foto (rojo = revisar, verde = bien). Devuelve los elementos por número de ejercicio.
  async function pintarMarcas(contenedor, r, imagen = 0, { animar = true, alPulsar } = {}) {
    contenedor.querySelectorAll('.corr-marca').forEach(m => m.remove());
    const marcas = {};
    for (const e of r.ejercicios.filter(e => e.caja && (e.imagen | 0) === imagen)) {
      const est = ESTADO[e.estado] || ESTADO.ilegible, m = document.createElement('button');
      m.type = 'button'; m.className = 'corr-marca ' + est.cls; m.dataset.ej = e.numero;
      const c = e.caja; m.style.cssText = `left:${c.x}%;top:${c.y}%;width:${Math.min(c.w, 100 - c.x)}%;height:${Math.min(c.h, 100 - c.y)}%`;
      m.setAttribute('aria-label', `Ejercicio ${e.numero}: ${est.txt}`);
      m.innerHTML = `<span>${est.icono} ${esc(e.numero)}${e.estado === 'mal' && e.tipo_error ? `<em> · ${esc(e.tipo_error)}</em>` : ''}</span>`;
      if (alPulsar) m.onclick = () => alPulsar(e.numero);
      contenedor.appendChild(m); marcas[e.numero] = m;
      if (animar) { await espera(30); m.classList.add('ver'); await espera(160); } else m.classList.add('ver');
    }
    return marcas;
  }

  // Subraya en la respuesta del alumno el trozo donde falla
  function marcarFallo(resp, fallo) {
    const r = esc(resp); if (!fallo) return r;
    const f = esc(fallo), i = r.indexOf(f);
    return i < 0 ? r : r.slice(0, i) + `<mark>${f}</mark>` + r.slice(i + f.length);
  }

  // Marcador redondo: cuántos bien de cuántos
  const anillo = (b, n) => `<div class="cx-anillo" style="--p:${n ? b / n : 0}" role="img" aria-label="${b} de ${n} bien a la primera"><div class="cx-anillo-c"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="cx-anillo-v" cx="60" cy="60" r="52" pathLength="1"/></svg><b>${b}<small>/${n}</small></b></div><span>bien a la primera</span></div>`;

  // Resumen corto (portada)
  function htmlResumen(r) {
    const { n, b } = cuenta(r);
    return `<div class="cx-res-cab">${anillo(b, n)}<div><p class="cx-meta">${esc(r.asignatura)} · ${esc(r.curso)}${r.tema ? ' · ' + esc(r.tema) : ''}</p><p class="cx-res-txt">${esc(r.resumen)}</p></div></div>`;
  }

  // Tarjeta de un ejercicio
  function htmlEjercicio(e, abierto) {
    const est = ESTADO[e.estado] || ESTADO.ilegible, revisar = est.cls !== 'bien', n = esc(e.numero);
    return `<article class="cx-ej ${est.cls}${abierto ? ' abierto' : ''}" id="ej-${n}" data-ej="${n}">
      <button type="button" class="cx-ej-cab" aria-expanded="${!!abierto}" aria-controls="ejc-${n}">
        <span class="cx-ej-num">${n}</span>
        <span class="cx-ej-enun">${esc(e.enunciado || 'Ejercicio ' + e.numero)}</span>
        <span class="cx-estado ${est.cls}"><i aria-hidden="true">${est.icono}</i> ${est.txt}</span>
        <span class="cx-flecha">${ICO.flecha}</span>
      </button>
      <div class="cx-ej-cuerpo" id="ejc-${n}"><div class="cx-ej-dentro">
        ${e.respuesta_alumno ? `<div class="cx-resp"><small>Lo que has puesto</small><p>${marcarFallo(e.respuesta_alumno, e.donde_falla)}</p></div>` : ''}
        ${revisar && e.por_que ? `<div class="cx-porque"><small>${esc(e.tipo_error || 'Dónde está el fallo')}</small><p>${esc(e.por_que)}</p></div>` : ''}
        ${!revisar && e.por_que ? `<p class="cx-ok">${esc(e.por_que)}</p>` : ''}
        ${e.duda ? `<p class="cx-duda">${esc(e.duda)}</p>` : ''}
        <div class="cx-acciones">
          ${e.pista ? `<button type="button" class="cx-btn" data-accion="pista" aria-expanded="false">${ICO.pista}Pista</button>` : ''}
          ${revisar && reintentable(e) ? `<button type="button" class="cx-btn" data-accion="reintentar" aria-expanded="false">${ICO.lapiz}Inténtalo otra vez</button>` : ''}
          ${e.pasos.length ? `<button type="button" class="cx-btn" data-accion="pasos" aria-expanded="false">${ICO.pasos}${revisar ? 'Paso a paso' : 'Cómo se hace'}</button>` : ''}
          <button type="button" class="cx-btn" data-accion="duda">${ICO.chat}Pregúntale</button>
        </div>
        ${e.pista ? `<div class="cx-pista" hidden><b>Pista</b><p>${esc(e.pista)}</p></div>` : ''}
        ${revisar && reintentable(e) ? `<form class="cx-reintento" hidden><label for="re-${n}">Tu nueva respuesta</label><div class="cx-fila-resp"><input class="entrada" id="re-${n}" autocomplete="off" placeholder="Escríbela aquí" maxlength="200"><button class="boton peq">Comprobar</button></div><p class="cx-feedback" role="status"></p></form>` : ''}
        ${e.pasos.length ? `<div class="cx-pasos" hidden><ol>${e.pasos.map((p, i) => `<li${i ? ' hidden' : ''}>${esc(p)}</li>`).join('')}</ol>
          <div class="cx-pasos-pie">${e.pasos.length > 1 ? `<button type="button" class="boton sec peq" data-accion="siguiente">Siguiente paso</button><button type="button" class="enlace-btn" data-accion="todos">Verlos todos</button><span class="cx-cuantos">1 de ${e.pasos.length}</span>` : ''}</div>
          ${e.solucion ? `<p class="cx-sol"${e.pasos.length > 1 ? ' hidden' : ''}>Solución: <b>${esc(e.solucion)}</b></p>` : ''}</div>` : ''}
      </div></div>
    </article>`;
  }

  /* ---------- Pregúntale: el chat de dudas de cada ejercicio, en un panel lateral ---------- */
  let chat = null;
  function abrirChat({ resultado, ejercicio, ia, historiales }) {
    if (!chat) {
      chat = document.createElement('dialog'); chat.className = 'cx-chat'; chat.setAttribute('aria-label', 'Preguntas sobre el ejercicio');
      document.body.append(chat);
      chat.addEventListener('click', ev => { if (ev.target === chat) chat.close(); });
    }
    const e = ejercicio, revisar = e.estado !== 'bien', h = historiales[e.numero] = historiales[e.numero] || [];
    const sugerencias = revisar ? ['No entiendo por qué está mal', 'Dame otra pista', 'Explícamelo de otra forma', '¿Cuál es la solución?'] : ['¿Hay otra forma de hacerlo?', '¿Cómo lo compruebo?', 'Ponme uno parecido'];
    const burbuja = (rol, t) => `<div class="cx-msj ${rol}">${esc(t).replace(/\n/g, '<br>')}</div>`;
    chat.innerHTML = `<div class="cx-chat-caja">
      <header class="cx-chat-cab"><div><small>Pregúntale · ejercicio ${esc(e.numero)}</small><b>${esc(e.enunciado || '')}</b></div><button type="button" class="cx-chat-x" aria-label="Cerrar">×</button></header>
      <div class="cx-chat-msjs" aria-live="polite">${burbuja('tutor', revisar ? `¿Qué no te cuadra del ejercicio ${e.numero}? Pregúntame lo que quieras: por qué está mal, otra pista o que te lo explique de otra forma. No te doy la solución a la primera: primero lo pensamos juntos.` : `Este lo tienes bien. Si quieres, te enseño otra forma de hacerlo o cómo comprobarlo.`)}${h.map(m => burbuja(m.rol === 'alumno' ? 'yo' : 'tutor', m.texto)).join('')}</div>
      <div class="cx-chat-sug">${sugerencias.map(s => `<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <form class="cx-chat-form"><input class="entrada" placeholder="Escribe tu duda…" aria-label="Tu duda" maxlength="500" autocomplete="off"><button class="boton">Enviar</button></form>
    </div>`;
    const msjs = chat.querySelector('.cx-chat-msjs'), inp = chat.querySelector('input'), btn = chat.querySelector('.cx-chat-form .boton');
    chat.querySelector('.cx-chat-x').onclick = () => chat.close();
    let ocupado = false;
    async function enviar(texto) {
      if (ocupado || !texto) return; ocupado = true; btn.disabled = true;
      msjs.insertAdjacentHTML('beforeend', burbuja('yo', texto) + '<div class="cx-msj tutor escribiendo"><i></i><i></i><i></i></div>');
      msjs.scrollTop = msjs.scrollHeight;
      const out = await preguntar({ resultado, ejercicio: e, historial: h, pregunta: texto, ia });
      msjs.querySelector('.escribiendo').remove();
      const resp = out.ok ? out.respuesta : (out.error || 'No he podido responder. Prueba otra vez.');
      msjs.insertAdjacentHTML('beforeend', out.ok ? burbuja('tutor', resp) : `<div class="cx-msj tutor error">${esc(resp)}</div>`);
      if (out.ok) h.push({ rol: 'alumno', texto }, { rol: 'tutor', texto: resp });
      msjs.scrollTop = msjs.scrollHeight; ocupado = false; btn.disabled = false; inp.focus();
    }
    chat.querySelector('.cx-chat-sug').onclick = ev => { const b = ev.target.closest('[data-sug]'); if (b) enviar(b.dataset.sug); };
    chat.querySelector('.cx-chat-form').onsubmit = ev => { ev.preventDefault(); const t = inp.value.trim(); inp.value = ''; enviar(t); };
    chat.showModal(); msjs.scrollTop = msjs.scrollHeight;
    setTimeout(() => inp.focus({ preventScroll: true }), 60);
  }

  // Corrección completa: resumen + ejercicios + práctica. Devuelve { abrir(n) } para ir a un ejercicio desde la hoja.
  function pintarCorreccion(cont, res, { alElegir } = {}) {
    const r = res.resultado;
    if (!r.es_tarea) { cont.innerHTML = `<div class="hoja cx-vacio"><h3>Eso no parecen deberes</h3><p class="suave">${esc(r.mensaje || 'Haz una foto a la hoja de ejercicios, con buena luz y de frente.')}</p></div>`; return { abrir() {} }; }
    const { n, b, mal } = cuenta(r);
    // Siguientes pasos, sin ventanas: el plan hasta el examen, la cuenta de la familia y, en Primaria, los juegos de Uno
    const siguientes = r => {
      const conCuenta = !!(window.SUPA && SUPA.usuario && SUPA.usuario());
      const nPrim = (/(\d)º\s*Primaria/i.exec(r.curso || '') || [])[1];
      const pasos = [
        conCuenta
          ? ['panel.html#plan', 'Plan hasta el examen', 'Apunta la fecha y te repartimos el estudio día a día, con un simulacro y el repaso de la víspera.']
          : ['index.html#plan', 'Plan hasta el examen, gratis', 'Pon la fecha del examen y te repartimos el estudio día a día. Sin cuenta.'],
        conCuenta ? null : ['entrar.html?alta=familia', 'La cuenta de la familia', 'Apuntas sus exámenes, el plan se va marcando día a día y, con profe, recibes el informe de cada clase. Gratis.'],
        nPrim ? [`juegos.html?curso=${nPrim}${['mat', 'len', 'ing'].includes(r.asig_id) ? '&asig=' + r.asig_id : ''}`, 'Practicar jugando', `Los juegos de Uno para ${nPrim}º de Primaria: mates, lengua, inglés y ciencias. Gratis y sin cuenta.`] : null
      ].filter(Boolean);
      return `<section class="cx-siguiente"><p class="cx-sig-t">Y ahora</p><div>${pasos.map(([href, t, d]) => `<a class="hoja cx-sig" href="${href}"><b>${esc(t)} <span aria-hidden="true">→</span></b><span>${esc(d)}</span></a>`).join('')}</div></section>`;
    };
    const primeroMal = (r.ejercicios.find(e => e.estado !== 'bien') || {}).numero;
    const familia = r.para_la_familia || '';
    cont.innerHTML = `
      ${res.aviso ? `<div class="caja-aviso atencion cx-aviso">${esc(res.aviso)}</div>` : ''}
      <section class="cx-resumen">
        <div class="cx-res-cab">${anillo(b, n)}
          <div><p class="cx-meta">${res.ia ? '<span class="cx-chip">Corregido</span>' : '<span class="cx-chip ej">Ejemplo</span>'} ${esc(r.asignatura)} · ${esc(r.curso)}${r.tema ? ' · ' + esc(r.tema) : ''}</p>
            <p class="cx-res-txt">${esc(r.resumen)}</p>
            ${r.nivel_dominio || r.tiempo_estimado ? `<p class="cx-dominio">${r.nivel_dominio ? `Dominio del tema <span aria-label="${+r.nivel_dominio} de 5">${'●'.repeat(Math.max(0, Math.min(5, +r.nivel_dominio)))}${'○'.repeat(5 - Math.max(0, Math.min(5, +r.nivel_dominio)))}</span>` : ''}${r.nivel_dominio && r.tiempo_estimado ? ' · ' : ''}${r.tiempo_estimado ? `Práctica recomendada: ${+r.tiempo_estimado} min` : ''}</p>` : ''}</div></div>
        ${r.tipos_error.length ? `<div class="cx-fallos"><h4>Lo que más se repite</h4>${r.tipos_error.map(t => `<div class="cx-fallo"><div><b>${esc(t.tipo)}</b><span>${(t.ejercicios || []).map(x => `<button type="button" class="cx-ir" data-ir="${esc(x)}" aria-label="Ir al ejercicio ${esc(x)}">${esc(x)}</button>`).join('')}</span></div>${t.explicacion ? `<p>${esc(t.explicacion)}</p>` : ''}</div>`).join('')}</div>` : ''}
        ${r.por_donde_empezar ? `<div class="cx-empezar"><b>Por dónde empezar</b><p>${esc(r.por_donde_empezar)}</p></div>` : ''}
        ${r.lo_que_hace_bien ? `<div class="cx-bien"><b>Lo que haces bien</b><p>${esc(r.lo_que_hace_bien)}</p></div>` : ''}
      </section>
      <div class="cx-filtro" role="group" aria-label="Qué ejercicios ver">
        <button type="button" data-f="todos" aria-pressed="true">Todos <span>${n}</span></button>
        <button type="button" data-f="revisar" aria-pressed="false">Para revisar <span>${n - b}</span></button>
        <button type="button" data-f="bien" aria-pressed="false">Bien <span>${b}</span></button>
      </div>
      <div class="cx-lista">${r.ejercicios.map(e => htmlEjercicio(e, e.numero === primeroMal)).join('')}</div>
      ${r.practica.length ? `<section class="cx-practica"><h3>Practica ${mal ? 'lo que ha fallado' : 'un poco más'}</h3><p class="suave">Ejercicios parecidos. Hazlos en un papel, escribe el resultado y compruébalo.</p>
        <div class="cx-prac">${r.practica.map((p, i) => `<form class="cx-prac-item" data-p="${i}"><small>Ejercicio ${i + 1}</small><p class="cx-prac-enun">${esc(p.enunciado)}</p>
          <div class="cx-fila-resp"><input class="entrada" placeholder="Tu resultado" aria-label="Tu resultado del ejercicio ${i + 1}" autocomplete="off" maxlength="200"><button class="boton sec peq">Comprobar</button></div>
          <p class="cx-feedback" role="status"></p><button type="button" class="enlace-btn" data-sol>Ver solución</button><p class="cx-sol" hidden>${esc(p.solucion)}</p></form>`).join('')}</div></section>` : ''}
      ${familia ? `<section class="cx-familia"><div><b>Para la familia</b><p>${esc(familia)}</p></div><button type="button" class="boton sec peq" data-copiar-familia>Copiar para mandarlo</button></section>` : ''}
      <section class="cx-cta"><div><h3>¿Le cuesta ${esc((r.tipos_error[0] && r.tipos_error[0].tipo || r.tema || 'esto').toLowerCase())}?</h3><p class="suave">Un profe de tu barrio lo trabaja contigo en un par de clases. La primera, a prueba, gratis o con descuento según el profe.</p></div><a class="boton" href="buscar.html${r.asig_id && r.asig_id !== 'otra' ? '?asig=' + esc(r.asig_id) : ''}">Ver profes</a></section>
      ${siguientes(r)}`;

    const historiales = {};
    const art = num => cont.querySelector(`.cx-ej[data-ej="${CSS.escape(String(num))}"]`);
    function abrir(num, { desplazar = true } = {}) {
      const a = art(num); if (!a) return;
      if (a.hidden) { cont.querySelector('.cx-filtro [data-f="todos"]').click(); }
      a.classList.add('abierto'); a.querySelector('.cx-ej-cab').setAttribute('aria-expanded', 'true');
      cont.querySelectorAll('.cx-ej.foco').forEach(x => x.classList.remove('foco')); a.classList.add('foco');
      if (desplazar) a.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    cont.querySelector('.cx-filtro').onclick = ev => {
      const bt = ev.target.closest('[data-f]'); if (!bt) return;
      cont.querySelectorAll('.cx-filtro button').forEach(x => x.setAttribute('aria-pressed', x === bt));
      cont.querySelectorAll('.cx-ej').forEach(a => a.hidden = bt.dataset.f === 'revisar' ? a.classList.contains('bien') : bt.dataset.f === 'bien' ? !a.classList.contains('bien') : false);
    };
    const comprobarEn = (form, sol, okTxt) => {
      const inp = form.querySelector('input'), fb = form.querySelector('.cx-feedback'), c = comprobar(inp.value, sol);
      if (!c) { fb.className = 'cx-feedback'; fb.textContent = 'Escribe tu respuesta.'; inp.focus(); return null; }
      fb.className = 'cx-feedback ' + (c.ok ? 'si' : 'no');
      fb.textContent = c.ok ? (c.aviso || okTxt) : 'Todavía no. Mira la pista o el paso a paso y vuelve a probar.';
      if (c.ok) { form.classList.add('resuelto'); inp.blur(); }
      return c.ok;
    };
    // Con onclick/onsubmit (y no addEventListener): al corregir otra hoja se cambian, no se suman, y no se abre y cierra todo dos veces
    cont.onclick = ev => {
      const ir = ev.target.closest('[data-ir]'); if (ir) { abrir(ir.dataset.ir); if (alElegir) alElegir(ir.dataset.ir); return; }
      const sol = ev.target.closest('[data-sol]');
      if (sol) { const p = sol.nextElementSibling; p.hidden = !p.hidden; sol.textContent = p.hidden ? 'Ver solución' : 'Ocultar solución'; return; }
      const cf = ev.target.closest('[data-copiar-familia]');
      if (cf) { navigator.clipboard && navigator.clipboard.writeText(`${r.asignatura} · ${r.tema || ''}\n${familia}`).then(() => window.U && U.tostada('Copiado: pégalo donde quieras'), () => {}); return; }
      const a = ev.target.closest('.cx-ej'); if (!a) return;
      const e = r.ejercicios.find(x => x.numero === a.dataset.ej);
      const cab = ev.target.closest('.cx-ej-cab');
      if (cab) { const ab = !a.classList.contains('abierto'); a.classList.toggle('abierto', ab); cab.setAttribute('aria-expanded', ab); if (ab && alElegir) alElegir(e.numero); return; }
      const acc = ev.target.closest('[data-accion]'); if (!acc) return;
      const que = acc.dataset.accion;
      const alternar = (sel, boton) => { const x = a.querySelector(sel); x.hidden = !x.hidden; if (boton) boton.setAttribute('aria-expanded', !x.hidden); return !x.hidden; };
      if (que === 'pista') alternar('.cx-pista', acc);
      if (que === 'reintentar') { if (alternar('.cx-reintento', acc)) a.querySelector('.cx-reintento input').focus(); }
      if (que === 'pasos') alternar('.cx-pasos', acc);
      if (que === 'siguiente' || que === 'todos') {
        const ocultos = [...a.querySelectorAll('.cx-pasos li[hidden]')];
        (que === 'todos' ? ocultos : ocultos.slice(0, 1)).forEach(li => { li.hidden = false; li.classList.add('nuevo'); });
        const quedan = a.querySelectorAll('.cx-pasos li[hidden]').length, total = a.querySelectorAll('.cx-pasos li').length;
        const cu = a.querySelector('.cx-cuantos'); if (cu) cu.textContent = `${total - quedan} de ${total}`;
        if (!quedan) { a.querySelector('.cx-pasos-pie').hidden = true; const s = a.querySelector('.cx-sol'); if (s) s.hidden = false; }
      }
      if (que === 'duda') abrirChat({ resultado: r, ejercicio: e, ia: res.ia, historiales });
      if (alElegir) alElegir(e.numero);
    };
    cont.onsubmit = ev => {
      ev.preventDefault();
      const re = ev.target.closest('.cx-reintento');
      if (re) { const a = re.closest('.cx-ej'), e = r.ejercicios.find(x => x.numero === a.dataset.ej); if (comprobarEn(re, e.solucion, '¡Ahora sí! Está bien.')) a.classList.add('arreglado'); return; }
      const pr = ev.target.closest('.cx-prac-item');
      if (pr) comprobarEn(pr, r.practica[+pr.dataset.p].solucion, '¡Bien! Es correcto.');
    };
    return { abrir };
  }

  // Mensajes mientras corrige (la IA tarda 20–60 s en una hoja)
  const FASES = ['Leyendo la hoja…', 'Separando los ejercicios…', 'Resolviendo cada ejercicio desde cero…', 'Comparando con tus respuestas…', 'Buscando en qué paso está cada fallo…', 'Preparando las explicaciones…', 'Inventando ejercicios para practicar…', 'Repasando que todo cuadre…'];
  function progreso(el) {
    let i = 0, t0 = Date.now();
    const pinta = () => { el.innerHTML = `<span class="corr-cargando"><i></i></span> ${FASES[Math.min(i, FASES.length - 1)]} <small>${Math.round((Date.now() - t0) / 1000)} s</small>`; };
    pinta(); const a = setInterval(() => { i++; pinta(); }, 5500), b = setInterval(pinta, 1000);
    return () => { clearInterval(a); clearInterval(b); };
  }


  return { EJEMPLO, IMG_EJEMPLO, ejemplos, ejemplo, prepararFoto, corregir, preguntar, comprobar, pintarMarcas, htmlResumen, pintarCorreccion, abrirChat, progreso, ESTADO, cuenta, esc, llamarIA: llamar };
})();
