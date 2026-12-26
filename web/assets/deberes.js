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
  // 1568 px de lado: el tamaño que Claude lee entero sin volver a reducirla (más grande solo tarda más en subir)
  async function prepararFoto(archivo, lado = 1568) {
    if (!/^image\//.test(archivo.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(archivo.name)) throw new Error('Ese archivo no es una imagen.');
    return conImagen(archivo, img => {
      const foto = aJPEG(img, img.naturalWidth, img.naturalHeight, lado, 0);
      foto.avisos = revisarFoto(img); foto.archivo = archivo; foto.giro = 0; foto.recorte = null;
      return foto;
    });
  }
  // Abre la imagen, hace algo con ella y suelta la memoria pase lo que pase (en un móvil, cada foto abierta ocupa decenas de MB)
  async function conImagen(archivo, hacer) {
    const url = URL.createObjectURL(archivo), img = new Image();
    try {
      await new Promise((ok, mal) => { img.onload = ok; img.onerror = () => mal(new Error('No se puede abrir esa foto. Prueba con una JPG o PNG.')); img.src = url; });
      return hacer(img);
    } finally { URL.revokeObjectURL(url); img.src = ''; }
  }
  // Girar y recortar desde la foto original (no desde la reducida): al recortar un ejercicio, sus letras llegan más grandes y nítidas.
  // giro: 0, 90, 180 o 270 · recorte: { x, y, w, h } de 0 a 1, sobre la foto ya girada (null = entera)
  function ajustarFoto(foto, giro, recorte, lado = 1568) {
    return conImagen(foto.archivo, img => {
      const an = img.naturalWidth, al = img.naturalHeight, deLado = giro % 180 !== 0, W = deLado ? al : an, H = deLado ? an : al;
      const r = recorte || { x: 0, y: 0, w: 1, h: 1 }, rw = r.w * W, rh = r.h * H, k = Math.min(1, lado / Math.max(rw, rh));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(rw * k)); c.height = Math.max(1, Math.round(rh * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.scale(k, k); g.translate(W / 2 - r.x * W, H / 2 - r.y * H); g.rotate(giro * Math.PI / 180); g.drawImage(img, -an / 2, -al / 2);
      const out = { tipo: 'image/jpeg', url: c.toDataURL('image/jpeg', 0.85), ancho: c.width, alto: c.height, archivo: foto.archivo, giro, recorte: recorte || null, avisos: foto.avisos || [] };
      c.width = c.height = 0;
      return out;
    });
  }
  // Dibuja la imagen (girada 0, 90, 180 o 270 grados) en JPEG con fondo blanco
  function aJPEG(img, an, al, lado, giro) {
    const k = Math.min(1, lado / Math.max(an, al)), w = Math.round(an * k), h = Math.round(al * k), deLado = giro % 180 !== 0;
    const c = document.createElement('canvas'); c.width = deLado ? h : w; c.height = deLado ? w : h;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.translate(c.width / 2, c.height / 2); g.rotate(giro * Math.PI / 180); g.drawImage(img, -w / 2, -h / 2, w, h);
    const out = { tipo: 'image/jpeg', url: c.toDataURL('image/jpeg', 0.85), ancho: c.width, alto: c.height };
    c.width = c.height = 0; // el iPhone guarda la memoria de los lienzos hasta que se vacían
    return out;
  }
  // Lo que se manda a la IA: los datos salen de la propia miniatura (así no se guarda cada foto dos veces)
  const soloDatos = foto => foto.url.slice(foto.url.indexOf(',') + 1);
  // Antes de mandarla: ¿está oscura, movida o muy lejos? Se avisa (no se impide): repetirla ahorra esperar para nada.
  // Nitidez = los bordes más marcados de la hoja (las letras): en una foto movida, ni las letras tienen bordes nítidos.
  function revisarFoto(img) {
    const avisos = [];
    try {
      if (Math.max(img.naturalWidth, img.naturalHeight) < 700) avisos.push({ id: 'pequena', corto: 'Pequeña', txt: 'se ve muy pequeña: acércate más a la hoja' });
      const k = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(3, Math.round(img.naturalWidth * k)), h = Math.max(3, Math.round(img.naturalHeight * k));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
      const p = g.getImageData(0, 0, w, h).data, gris = new Float32Array(w * h);
      const luz = new Uint32Array(256);
      for (let i = 0, j = 0; j < gris.length; i += 4, j++) { gris[j] = .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2]; luz[gris[j] | 0]++; }
      const hist = new Uint32Array(256); let n = 0;
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const j = y * w + x, gx = gris[j + 1] - gris[j - 1], gy = gris[j + w] - gris[j - w];
        hist[Math.min(255, Math.sqrt(gx * gx + gy * gy) / 2 | 0)]++; n++;
      }
      // Percentil alto: el valor que solo supera esa parte de los píxeles
      const percentil = (h, total, parte) => { let a = 0; for (let v = 255; v >= 0; v--) { a += h[v]; if (a >= total * parte) return v; } return 0; };
      const bordes = percentil(hist, n, .005);
      // La luz se mide en el papel (la parte más clara), no en la media: una mesa oscura alrededor no es una foto oscura
      const papel = percentil(luz, gris.length, .1);
      if (papel < 110) avisos.push({ id: 'oscura', corto: 'Oscura', txt: 'está oscura: busca más luz o enciende la del móvil' });
      else if (bordes < UMBRAL_NITIDEZ) avisos.push({ id: 'movida', corto: 'Movida', txt: 'parece movida o desenfocada: apoya los codos y toca la hoja en la pantalla para enfocar' });
      if (window.DEBUG_FOTO) console.log('foto', { papel, bordes });
    } catch (e) { /* si el navegador no deja leerla, no se avisa */ }
    return avisos;
  }
  const UMBRAL_NITIDEZ = 24;

  /* ---------- Llamada a la IA ---------- */
  // Devuelve {ok, ...} o {sinIA: true} si la función no está desplegada / no hay conexión.
  // «senal» (AbortSignal) la corta: al pulsar «Cancelar», o sola al pasar el tiempo máximo, para no pagar dos correcciones a la vez.
  async function llamar(cuerpo, senal) {
    const sb = window.SUPA && SUPA.sb;
    const SIN_RED = { ok: false, error: 'No hemos podido conectar. Lo que has puesto sigue aquí: vuelve a intentarlo.' };
    if (!sb || !SUPA.funcion) return navigator.onLine === false ? SIN_RED : { sinIA: true };
    const corte = new AbortController(), cortar = () => corte.abort(); let tarde = false, reloj;
    if (senal) { if (senal.aborted) return { ok: false, cancelado: true }; senal.addEventListener('abort', cortar, { once: true }); }
    try {
      // Tiempo máximo: si la conexión se queda colgada, se avisa (antes se quedaba «corrigiendo» para siempre).
      // Una hoja tarda 20–60 s; con margen, 150 s. Lo demás, 60 s.
      const max = cuerpo.modo === 'corregir' ? 150000 : 60000;
      reloj = setTimeout(() => { tarde = true; cortar(); }, max);
      const r = await SUPA.funcion(FUNCION, cuerpo, corte.signal);
      if (r.ok) return await r.json();
      if (r.status === 404) return { sinIA: true }; // no desplegada
      let j = null; try { j = await r.json(); } catch (e) { if (corte.signal.aborted) throw e; }
      if (j && j.error) return r.status === 503 && /Falta configurar|no está bien configurado/.test(j.error) ? { sinIA: true } : { ok: false, error: j.error };
      return { ok: false, error: 'El corrector ha fallado (' + r.status + '). Vuelve a intentarlo.' };
    } catch (e) {
      if (tarde) return { ok: false, error: 'Está tardando demasiado. Revisa la conexión y vuelve a intentarlo.' };
      if (senal && senal.aborted) return { ok: false, cancelado: true };
      return SIN_RED; // sin conexión no se enseña la hoja de ejemplo como si fuera la suya
    } finally { clearTimeout(reloj); if (senal) senal.removeEventListener('abort', cortar); }
  }

  async function corregir({ imagenes = [], texto = '', curso = '', asignatura = '', enfoque = 'corregir', senal }) {
    const r = await llamar({ modo: 'corregir', imagenes: imagenes.map(i => ({ tipo: i.tipo, datos: soloDatos(i) })), texto, curso, asignatura, enfoque }, senal);
    if (r.cancelado) return r;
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

  /* ---------- «Dame otro parecido»: ejercicios nuevos como uno que ha fallado (modo «practica» de la función) ---------- */
  async function masPractica({ resultado, ejercicio, cuantos = 2, ya = [] }) {
    const e = ejercicio || {};
    const r = await llamar({ modo: 'practica', cuantos, ya_tiene: ya.slice(0, 8),
      ejercicio: { enunciado: e.enunciado, tipo_error: e.tipo_error, por_que: e.estado === 'bien' ? '' : e.por_que },
      contexto: { asignatura: resultado.asignatura, curso: resultado.curso, tema: resultado.tema } });
    if (r.sinIA) return { ok: false, sinIA: true };
    if (r.ok && Array.isArray(r.ejercicios) && r.ejercicios.length)
      return { ok: true, ejercicios: r.ejercicios.map(p => ({ enunciado: p.enunciado || '', solucion: p.solucion || '', pista: p.pista || '', pasos: Array.isArray(p.pasos) ? p.pasos : [] })).filter(p => p.enunciado && p.solucion) };
    return { ok: false, error: r.error || 'No he podido preparar ejercicios. Vuelve a intentarlo.' };
  }

  /* ---------- Escúchalo: lee la explicación en voz alta (para los pequeños, o para estudiar sin mirar) ---------- */
  const hayVoz = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
  let hablando = null;
  // Lo escrito con símbolos, como se dice: «2x − 6 = 14» → «2x menos 6 igual a 14»
  const paraLeer = t => String(t || '').replace(/→/g, '. ').replace(/[−–]/g, ' menos ').replace(/\s=\s?/g, ' igual a ').replace(/·|×/g, ' por ')
    .replace(/÷/g, ' entre ').replace(/²/g, ' al cuadrado').replace(/³/g, ' al cubo').replace(/√/g, 'raíz de ').replace(/✓/g, '').replace(/\s+/g, ' ');
  function leer(texto, alAcabar) {
    if (!hayVoz) return false;
    callar();
    const u = new SpeechSynthesisUtterance(paraLeer(texto));
    u.lang = 'es-ES'; u.rate = .95;
    const voz = speechSynthesis.getVoices().find(v => /^es(-ES)?$/i.test(v.lang) || /^es[-_]ES/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^es/i.test(v.lang));
    if (voz) u.voice = voz;
    u.onend = u.onerror = () => { if (hablando === u) { hablando = null; alFin = null; if (alAcabar) alAcabar(); } };
    hablando = u; alFin = alAcabar; speechSynthesis.speak(u);
    return true;
  }
  let alFin = null;
  // Para la voz y avisa al botón que la había puesto (para que vuelva a «Escúchalo»)
  function callar() {
    if (!hayVoz) return;
    const fin = alFin; hablando = null; alFin = null;
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    if (fin) fin();
  }

  /* ---------- Imprimir (o guardar en PDF): la hoja de práctica o la corrección ---------- */
  function imprimir(html) {
    let d = document.getElementById('cx-imprimir');
    if (!d) { d = document.createElement('div'); d.id = 'cx-imprimir'; document.body.append(d); }
    d.innerHTML = html; document.documentElement.classList.add('cx-imprimiendo');
    const fin = () => { document.documentElement.classList.remove('cx-imprimiendo'); d.innerHTML = ''; removeEventListener('afterprint', fin); };
    addEventListener('afterprint', fin);
    // En la app no hay impresora: la hoja sale como archivo, para imprimirla, guardarla o mandarla desde la hoja del sistema
    if (window.ClasNativo && ClasNativo.guardar) {
      const css = [...document.styleSheets].flatMap(h => { try { return [...h.cssRules]; } catch (e) { return []; } }).filter(x => x.media && /print/.test(x.media.mediaText)).flatMap(x => [...x.cssRules]).map(x => x.cssText).filter(x => /#cx-imprimir \./.test(x) || /#cx-imprimir h2/.test(x)).join('');
      const doc = `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ClasUno</title><style>body{margin:24px;color:#000;font:16px/1.45 -apple-system,Roboto,Arial,sans-serif}${css}</style><body><div id="cx-imprimir">${html}</div></body></html>`;
      fin(); ClasNativo.guardar(new Blob([doc], { type: 'text/html' }), 'hoja-clasuno.html').catch(e => U.tostada(e.message)); return;
    }
    window.print();
  }
  const lineasEnBlanco = n => `<div class="ci-hueco" style="--n:${n}"></div>`;
  function htmlHojaPractica(r, extras = []) {
    const fallados = r.ejercicios.filter(e => ['mal', 'incompleto'].includes(e.estado) && e.enunciado);
    const nuevos = [...r.practica, ...extras];
    let k = 0;
    const item = (enun, sol) => { k++; return { k, enun, sol }; };
    const a = fallados.map(e => item(e.enunciado, e.solucion)), b = nuevos.map(p => item(p.enunciado, p.solucion));
    const bloque = (tit, l) => l.length ? `<h2>${tit}</h2>${l.map(x => `<div class="ci-ej"><p><b>${x.k}.</b> ${esc(x.enun)}</p>${lineasEnBlanco(4)}</div>`).join('')}` : '';
    const sols = [...a, ...b].filter(x => x.sol);
    return `<div class="ci-hoja">
      <header class="ci-cab"><b>ClasUno</b><span>Hoja de práctica · ${esc(r.asignatura)}${r.curso ? ' · ' + esc(r.curso) : ''}${r.tema ? ' · ' + esc(r.tema) : ''}</span></header>
      <p class="ci-nombre">Nombre: <i></i> Fecha: <i></i></p>
      ${bloque('Vuelve a hacer los que fallaste', a)}${bloque('Ejercicios nuevos para practicar', b)}
      ${!a.length && !b.length ? '<p>No hay ejercicios para practicar en esta corrección.</p>' : ''}
      ${sols.length ? `<section class="ci-sols"><h2>Soluciones</h2><p class="ci-nota">Mira solo después de hacerlos.</p><ol>${sols.map(x => `<li value="${x.k}">${esc(finalDe(x.sol))}</li>`).join('')}</ol></section>` : ''}
    </div>`;
  }
  function htmlCorreccionImprimir(r) {
    const { n, b } = cuenta(r);
    return `<div class="ci-hoja">
      <header class="ci-cab"><b>ClasUno</b><span>Corrección · ${esc(r.asignatura)}${r.curso ? ' · ' + esc(r.curso) : ''}${r.tema ? ' · ' + esc(r.tema) : ''}</span></header>
      <p class="ci-res"><b>${b} de ${n} bien a la primera.</b> ${esc(r.resumen)}</p>
      ${r.por_donde_empezar ? `<p><b>Por dónde empezar:</b> ${esc(r.por_donde_empezar)}</p>` : ''}
      ${r.ejercicios.map(e => { const est = ESTADO[e.estado] || ESTADO.ilegible; return `<div class="ci-ej"><p><b>${esc(e.numero)}. ${esc(e.enunciado)}</b> <span class="ci-est ${est.cls}">${est.icono} ${est.txt}</span></p>
        ${e.respuesta_alumno ? `<p class="ci-suya">Lo que pusiste: ${esc(e.respuesta_alumno)}</p>` : ''}
        ${e.por_que ? `<p>${esc(e.por_que)}</p>` : ''}
        ${est.cls !== 'bien' && e.pasos.length ? `<ol>${e.pasos.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}
        ${est.cls !== 'bien' && e.solucion ? `<p>Solución: <b>${esc(e.solucion)}</b></p>` : ''}</div>`; }).join('')}
      ${r.para_la_familia ? `<p class="ci-fam"><b>Para la familia:</b> ${esc(r.para_la_familia)}</p>` : ''}
    </div>`;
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
    const fin = finalDe(sol);
    // Si la solución trae la cuenta delante del resultado («a = (0 − 10) / 2 = −5 m/s²»), también vale lo que va tras el último «=»
    // (solo con un resultado: en «x = 1/2, x = −2» hay que escribir los dos)
    if ((fin.match(/=/g) || []).length >= 2 && !/[,;]| y | o /.test(fin)) {
      const c = comprobarCon(resp, fin.slice(fin.lastIndexOf('=') + 1).trim());
      if (c && c.ok) return c;
    }
    return comprobarCon(resp, fin);
  }
  // ---- Resultados de mates y ciencias: se calcula lo que vale cada uno, no solo qué cifras lleva ----
  // Así «3x + 2» no vale por «2x + 3», ni «√5» por «5», ni «x > 3» por «x < 3»; y «0,5» sí vale por «1/2», o «3 + 2x» por «2x + 3».
  const UNIDAD = /^(-?\d+(?:\.\d+)?(?:\/\d+)?)\s*((?:mm|cm|dm|dam|hm|km|m|mg|cg|kg|g|ml|cl|dl|l|ms|min|seg|s|h|n|j|kj|w|kw|pa|v|ohm|mol|hz|cal|kcal|ºc|°c|ºf|º|°|€|euros?|%)(?:[\^/*·]?.*)?)$/;
  const limpia = s => String(s ?? '').normalize('NFC').toLowerCase().replace(/[−–—]/g, '-').replace(/[·×]/g, '*').replace(/÷/g, '/').replace(/≤/g, '<=').replace(/≥/g, '>=')
    .replace(/[⁰¹²³⁴-⁹]+/g, m => '^' + [...m].map(c => SUP.indexOf(c)).join('')).replace(/(\d),(\d)/g, '$1.$2').replace(/\s+/g, ' ').trim().replace(/[.;,]$/, '');
  // Valor de una expresión con números, letras sueltas (x, y…), paréntesis, potencias y raíces. null si no es una cuenta.
  function valor(txt, vars) {
    const s = txt.replace(/\s+/g, ''); if (!s || /[^\d.a-z+\-*/^()√π]/.test(s) || /[a-z]{3}/.test(s)) return null;
    let i = 0; const come = c => s[i] === c && ++i;
    const suma = () => { let v = producto(); while (i < s.length) { if (come('+')) v += producto(); else if (come('-')) v -= producto(); else break; } return v; };
    const producto = () => { let v = signo(); while (i < s.length) { if (come('*')) v *= signo(); else if (come('/')) v /= signo(); else if (/[\d.a-z(√π]/.test(s[i])) v *= potencia(); else break; } return v; };
    const signo = () => come('-') ? -signo() : come('+') ? signo() : potencia();
    const potencia = () => { const b = atomo(); return come('^') ? Math.pow(b, signo()) : b; };
    const atomo = () => {
      if (come('(')) { const v = suma(); if (!come(')')) throw 0; return v; }
      if (come('√')) return Math.sqrt(atomo()); if (come('π')) return Math.PI;
      const n = /^\d+(\.\d+)?|^\.\d+/.exec(s.slice(i)); if (n) { i += n[0].length; return +n[0]; }
      if (/[a-z]/.test(s[i] || '')) return vars(s[i++]); throw 0;
    };
    try { const v = suma(); return i === s.length ? v : null; } catch (e) { return null; }
  }
  const PUNTOS = [l => 1.31 + l.charCodeAt(0) % 11 * .37, l => 2.17 + l.charCodeAt(0) % 7 * .53];
  // «x = 3», «25 m», «x ≥ 2», «(3, −2)»… en piezas: etiqueta, comparación, valores y unidad. null si hay algo que no es una cuenta.
  function piezas(txt) {
    const t = limpia(txt); if (!t || !/\d|√|π|^[a-z]$/.test(t)) return null;
    const punto = /^(?:([a-z]) ?=? ?)?\(([^(),;]+)[,;]([^(),;]+)\)$/.exec(t.replace(/(\d)\.(\d)/g, '$1.$2')) || /^()\((-?\d+)\.(-?\d+)\)$/.exec(t);
    if (punto) { const v = [punto[2], punto[3]].map(x => PUNTOS.map(p => valor(x, p))); return v.flat().some(x => x === null) ? null : [{ punto: true, v }]; }
    const out = [];
    // «x = 1, x = −2», «x = 3 y = 2», «2 y 3», «2 o 3»
    for (let p of t.replace(/(\d)\.(?=[a-z] ?=)/g, '$1;').replace(/ (?=[a-z] ?=)/g, ' ;').split(/;|,| y (?!=)| e | o | ó /)) {
      p = p.trim().replace(/^y$/, ''); if (!p) continue;
      const cmp = /^(.+?)(<=|>=|<|>)([^<>=]+)$/.exec(p);
      if (cmp) {
        let [, a, op, b] = cmp; if (!/[a-z]/.test(a) && /[a-z]/.test(b)) { [a, b] = [b, a]; op = op.replace(/[<>]/, c => c === '<' ? '>' : '<'); }
        const v = [a, b].map(x => PUNTOS.map(q => valor(x, q))); if (v.flat().some(x => x === null)) return null; out.push({ op, v }); continue;
      }
      const l = p.split('='), et = l.length > 1 && /^ ?[a-z][a-z0-9_']{0,2} ?$/.test(l[0]) ? l[0].trim() : ''; let q = l[l.length - 1].trim(), u = '';
      const mu = UNIDAD.exec(q); if (mu) { q = mu[1]; u = mu[2].replace(/\s/g, ''); }
      const v = PUNTOS.map(x => valor(q, x)); if (v.some(x => x === null || !isFinite(x))) return null;
      out.push({ et, u, v: [v] });
    }
    return out.length ? out : null;
  }
  const iguales = (a, b) => (a.op || '') === (b.op || '') && !a.punto === !b.punto && a.v.length === b.v.length && a.v.every((l, i) => l.every((x, j) => Math.abs(x - b.v[i][j]) < 1e-6 * Math.max(1, Math.abs(x))));
  function mismasPiezas(a, b) { // a: solución; b: respuesta
    if (a.length !== b.length) return false;
    const ets = a.map(x => x.et), distintas = new Set(ets).size === ets.length && ets.every(Boolean);
    if (a.length > 1 && distintas) return b.every(x => x.et) ? a.every(x => { const y = b.find(z => z.et === x.et); return y && iguales(x, y); }) : a.every((x, i) => iguales(x, b[i]));
    if (a.length === 1 && a[0].et && b[0].et && a[0].et !== b[0].et && a[0].et.length === 1 && 'xyz'.includes(a[0].et)) return false;
    const quedan = b.slice(); // sin etiquetas, o todas la misma («x = 2, x = 3»): da igual el orden
    return a.every(x => { const i = quedan.findIndex(y => iguales(x, y)); return i >= 0 && quedan.splice(i, 1); });
  }
  // «12.345» y «12 345» son doce mil trescientos cuarenta y cinco; «0.125», no
  const sinMiles = s => String(s ?? '').replace(/(^|[^\d.,])([1-9]\d{0,2}(?:[. ]\d{3})+)(?![\d.])/g, (m, a, n) => a + n.replace(/[. ]/g, ''));
  function comprobarCon(resp, fin) {
    const suya = finalDe(resp), S = piezas(sinMiles(fin));
    // Unidades: si la solución las lleva y la respuesta no, se avisa; si pone otras, no está bien
    const comoSeEscribe = (String(fin).match(/([^\s\d.,=−-][^\s]*)\s*(?:\([^)]*\))?\s*$/) || [])[1];
    const avisoU = u => u ? `Está bien, pero pon también las unidades (${comoSeEscribe || u}).` : '';
    if (S) {
      const Rs = [piezas(sinMiles(suya)), piezas(suya)].filter(Boolean);
      const R = Rs.find(x => mismasPiezas(S, x));
      if (R) {
        const u = S.length === 1 && S[0].u, ur = R[0].u; if (u && ur && u !== ur && !/^(euros?|€)$/.test(ur)) return { ok: /^[a-z]{4,}/.test(ur), aviso: '' };
        return { ok: true, aviso: u && !ur ? avisoU(u) : '' };
      }
      if (Rs.length) return { ok: false, aviso: '' };
    }
    const plano = s => norm(s).replace(/\s/g, '').replace(/[.]$/, ''); if (/[\d₀-₉⁰-⁹√<>]/.test(fin) && plano(suya) === plano(fin)) return { ok: true, aviso: '' };
    const nS = numeros(sinMiles(fin)), nR = numeros(sinMiles(suya));
    if (nS.length) {
      // Con letras o signos que cambian el resultado (3x, √5, x < 3) no basta con que estén los mismos números
      if (/[<>≤≥√]|\d[xyz]\b|[xyz][²³⁴]/i.test(fin)) return { ok: false, aviso: '' };
      const a = [...nS].sort((x, y) => x - y), b = [...nR].sort((x, y) => x - y);
      const ok = a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6 * Math.max(1, Math.abs(v)));
      const unidad = (norm(fin).match(/\d\s*([a-z][a-z/²³·*^0-9]*)\s*$/) || [])[1];
      return { ok, aviso: ok && unidad && !norm(suya).includes(unidad) ? avisoU(unidad) : '' };
    }
    const a = palabras(fin), b = palabras(suya);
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
    flecha: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    mas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7-5.6-1.9L10.1 9z"/><path d="M19 3v4M17 5h4"/></svg>',
    voz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    micro: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>'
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
          ${revisar && e.enunciado ? `<button type="button" class="cx-btn" data-accion="parecido">${ICO.mas}Otro parecido</button>` : ''}
          ${hayVoz ? `<button type="button" class="cx-btn" data-accion="escuchar" aria-pressed="false">${ICO.voz}<span>Escúchalo</span></button>` : ''}
        </div>
        ${e.pista ? `<div class="cx-pista" hidden><b>Pista</b><p>${esc(e.pista)}</p></div>` : ''}
        ${revisar && reintentable(e) ? `<form class="cx-reintento" hidden><label for="re-${n}">Tu nueva respuesta</label><div class="cx-fila-resp"><input class="entrada" id="re-${n}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Escríbela aquí" maxlength="200"><button class="boton peq">Comprobar</button></div><p class="cx-feedback" role="status"></p></form>` : ''}
        ${e.pasos.length ? `<div class="cx-pasos" hidden><ol>${e.pasos.map((p, i) => `<li${i ? ' hidden' : ''}>${esc(p)}</li>`).join('')}</ol>
          <div class="cx-pasos-pie">${e.pasos.length > 1 ? `<button type="button" class="boton sec peq" data-accion="siguiente">Siguiente paso</button><button type="button" class="enlace-btn" data-accion="todos">Verlos todos</button><span class="cx-cuantos">1 de ${e.pasos.length}</span>` : ''}</div>
          ${e.solucion ? `<p class="cx-sol"${e.pasos.length > 1 ? ' hidden' : ''}>Solución: <b>${esc(e.solucion)}</b></p>` : ''}</div>` : ''}
        <div class="cx-parecidos" hidden></div>
      </div></div>
    </article>`;
  }

  /* ---------- Pregúntale: el chat de dudas de cada ejercicio, en un panel lateral ---------- */
  let chat = null;
  const Dictado = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let dictado = null;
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
      <form class="cx-chat-form"><input class="entrada" placeholder="Escribe tu duda…" aria-label="Tu duda" maxlength="500" autocomplete="off" enterkeyhint="send">${Dictado ? `<button type="button" class="cx-micro" data-micro aria-label="Preguntar hablando" aria-pressed="false">${ICO.micro}</button>` : ''}<button class="boton">Enviar</button></form>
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
    // Preguntar hablando: el navegador pasa la voz a texto y se manda sola al terminar de hablar
    const mic = chat.querySelector('[data-micro]');
    if (mic) mic.onclick = () => {
      if (dictado) { dictado.stop(); return; }
      const rec = dictado = new Dictado(); rec.lang = 'es-ES'; rec.interimResults = true; rec.maxAlternatives = 1;
      let txt = ''; mic.setAttribute('aria-pressed', 'true'); inp.placeholder = 'Te escucho…';
      rec.onresult = ev => { txt = [...ev.results].map(x => x[0].transcript).join(''); inp.value = txt; };
      rec.onerror = ev => { if (ev.error === 'not-allowed') window.U && U.tostada('Deja usar el micrófono en el navegador para preguntar hablando.'); };
      rec.onend = () => {
        dictado = null; mic.setAttribute('aria-pressed', 'false'); inp.placeholder = 'Escribe tu duda…';
        const t = txt.trim(); if (t) { inp.value = ''; enviar(t.charAt(0).toUpperCase() + t.slice(1)); }
      };
      try { rec.start(); } catch (x) { dictado = null; mic.setAttribute('aria-pressed', 'false'); }
    };
    chat.onclose = () => { if (dictado) dictado.abort(); };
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
    // Ejercicios para practicar: los de la corrección y los que se piden después («Dame 3 más», «Otro parecido»)
    const prac = r.practica.map(p => ({ ...p }));
    const htmlPrac = (p, i) => `<form class="cx-prac-item" data-p="${i}"><small>Ejercicio ${i + 1}${p.de ? ` · como el ${esc(p.de)}` : ''}</small><p class="cx-prac-enun">${esc(p.enunciado)}</p>
          <div class="cx-fila-resp"><input class="entrada" placeholder="Tu resultado" aria-label="Tu resultado del ejercicio ${i + 1}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="200"><button class="boton sec peq">Comprobar</button></div>
          <p class="cx-feedback" role="status"></p>
          <div class="cx-prac-pie">${p.pista ? '<button type="button" class="enlace-btn" data-prac-pista>Pista</button>' : ''}<button type="button" class="enlace-btn" data-sol>Ver solución</button></div>
          ${p.pista ? `<p class="cx-prac-pista" hidden>${esc(p.pista)}</p>` : ''}
          <div class="cx-sol" hidden>${p.pasos && p.pasos.length ? `<ol>${p.pasos.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}<p>${esc(p.solucion)}</p></div></form>`;
    // Pide ejercicios nuevos a la función y los pone en «donde»
    async function pedirPractica({ ejercicio, cuantos, donde, boton }) {
      const txt = boton.innerHTML; boton.disabled = true; boton.innerHTML = '<span class="corr-cargando"><i></i></span> Preparando ejercicios…';
      const out = await masPractica({ resultado: r, ejercicio, cuantos, ya: prac.map(p => p.enunciado) });
      boton.disabled = false; boton.innerHTML = txt;
      if (!out.ok) {
        if (out.sinIA) { window.U && U.tostada('En los ejemplos no se inventan ejercicios nuevos. Con tus deberes, sí.'); const s = cont.querySelector('.cx-prac'); if (s && s.children.length) s.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        else window.U && U.tostada(out.error);
        return;
      }
      const html = out.ejercicios.map(p => { prac.push({ ...p, de: ejercicio && ejercicio.estado !== 'bien' ? ejercicio.numero : '' }); return htmlPrac(prac[prac.length - 1], prac.length - 1); }).join('');
      donde.hidden = false; donde.insertAdjacentHTML('beforeend', html);
      const primero = donde.querySelectorAll('.cx-prac-item')[donde.querySelectorAll('.cx-prac-item').length - out.ejercicios.length];
      if (primero) { primero.classList.add('nuevo'); primero.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }
    const avisar = detalle => cont.dispatchEvent(new CustomEvent('cx-intento', { detail: detalle }));
    const textoCompartir = () => `${r.asignatura}${r.tema ? ' · ' + r.tema : ''}: ${b} de ${n} bien a la primera.\n${familia || r.resumen}\n\nCorregido con ClasUno: https://clasuno.com/deberes.html`;
    async function compartir(texto) {
      if (navigator.share) { try { await navigator.share({ title: 'Corrección de deberes · ClasUno', text: texto }); return; } catch (x) { if (x && x.name === 'AbortError') return; } }
      if (navigator.clipboard) navigator.clipboard.writeText(texto).then(() => window.U && U.tostada('Copiado: pégalo donde quieras'), () => {});
    }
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
      ${prac.length || mal ? `<section class="cx-practica"><h3>Practica ${mal ? 'lo que ha fallado' : 'un poco más'}</h3><p class="suave">Hazlos en un papel, escribe el resultado y compruébalo.${res.ia && window.Repaso ? ' Los que falles vuelven en tu repaso.' : ''}</p>
        <div class="cx-prac">${prac.map(htmlPrac).join('')}</div>
        <button type="button" class="boton sec peq cx-mas" data-mas-practica>${ICO.mas}Dame 3 más</button></section>` : ''}
      ${familia ? `<section class="cx-familia"><div><b>Para la familia</b><p>${esc(familia)}</p></div><button type="button" class="boton sec peq" data-copiar-familia>${navigator.share ? 'Mandar' : 'Copiar para mandarlo'}</button></section>` : ''}
      <section class="cx-llevar"><p class="cx-sig-t">Llévatelo</p><div>
        <button type="button" class="cx-btn" data-imprimir="practica">${ICO.lapiz}Imprimir hoja de práctica</button>
        <button type="button" class="cx-btn" data-imprimir="correccion">${ICO.pasos}Guardar la corrección en PDF</button>
        ${navigator.share ? `<button type="button" class="cx-btn" data-compartir>${ICO.chat}Compartir</button>` : ''}</div></section>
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
      if (sol) {
        const f = sol.closest('.cx-prac-item'), p = f.querySelector('.cx-sol'); p.hidden = !p.hidden; sol.textContent = p.hidden ? 'Ver solución' : 'Ocultar solución';
        // Ver la solución antes de acertar cuenta como fallo (para el repaso)
        if (!p.hidden && !f.classList.contains('resuelto') && !f.dataset.avisado) { f.dataset.avisado = 1; avisar({ tipo: 'practica', ok: false, item: prac[+f.dataset.p], i: +f.dataset.p }); }
        return;
      }
      const pp = ev.target.closest('[data-prac-pista]'); if (pp) { const x = pp.closest('.cx-prac-item').querySelector('.cx-prac-pista'); x.hidden = !x.hidden; return; }
      const cf = ev.target.closest('[data-copiar-familia]');
      if (cf) { compartir(`${r.asignatura} · ${r.tema || ''}\n${familia}`); return; }
      if (ev.target.closest('[data-compartir]')) { compartir(textoCompartir()); return; }
      const im = ev.target.closest('[data-imprimir]');
      if (im) { imprimir(im.dataset.imprimir === 'practica' ? htmlHojaPractica(r, prac.slice(r.practica.length)) : htmlCorreccionImprimir(r)); return; }
      const mp = ev.target.closest('[data-mas-practica]');
      if (mp) { pedirPractica({ ejercicio: r.ejercicios.find(e => e.estado === 'mal' || e.estado === 'incompleto') || r.ejercicios[0], cuantos: 3, donde: cont.querySelector('.cx-prac'), boton: mp }); return; }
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
      if (que === 'parecido') pedirPractica({ ejercicio: e, cuantos: 2, donde: a.querySelector('.cx-parecidos'), boton: acc });
      if (que === 'escuchar') {
        if (acc.getAttribute('aria-pressed') === 'true') callar();
        else {
          cont.querySelectorAll('[data-accion="escuchar"][aria-pressed="true"]').forEach(x => { x.setAttribute('aria-pressed', 'false'); x.querySelector('span').textContent = 'Escúchalo'; });
          const revisar = e.estado !== 'bien';
          const t = [`Ejercicio ${e.numero}. ${e.enunciado}.`, e.por_que, revisar && e.pasos.length ? 'Paso a paso. ' + e.pasos.join('. ') : '', revisar && e.solucion ? 'Solución: ' + e.solucion : ''].filter(Boolean).join(' ');
          if (leer(t, () => { acc.setAttribute('aria-pressed', 'false'); acc.querySelector('span').textContent = 'Escúchalo'; })) { acc.setAttribute('aria-pressed', 'true'); acc.querySelector('span').textContent = 'Parar'; }
        }
      }
      if (alElegir) alElegir(e.numero);
    };
    cont.onsubmit = ev => {
      ev.preventDefault();
      const re = ev.target.closest('.cx-reintento');
      if (re) { const a = re.closest('.cx-ej'), e = r.ejercicios.find(x => x.numero === a.dataset.ej), ok = comprobarEn(re, e.solucion, '¡Ahora sí! Está bien.'); if (ok) a.classList.add('arreglado'); if (ok !== null) avisar({ tipo: 'ejercicio', ok, numero: e.numero }); return; }
      const pr = ev.target.closest('.cx-prac-item');
      if (pr && !pr.classList.contains('resuelto')) {
        const i = +pr.dataset.p, ok = comprobarEn(pr, prac[i].solucion, '¡Bien! Es correcto.');
        // Al repaso va si falla (una vez); si acierta a la primera, no hace falta
        if (ok === false && !pr.dataset.avisado) { pr.dataset.avisado = 1; avisar({ tipo: 'practica', ok: false, item: prac[i], i }); }
      }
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


  return { EJEMPLO, IMG_EJEMPLO, ejemplos, ejemplo, prepararFoto, ajustarFoto, soloDatos, corregir, masPractica, leer, callar, hayVoz, imprimir, htmlHojaPractica, preguntar, comprobar, pintarMarcas, htmlResumen, pintarCorreccion, abrirChat, progreso, ESTADO, cuenta, esc, llamarIA: llamar };
})();
