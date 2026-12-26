/* El buscador de profes: lo mismo en la portada y en buscar.html. Los estilos, en buscador.css.
   La página pone #campos (la barra de cuatro desplegables) y #panelF, y llama a crearBuscador(op) cuando los datos están listos:
     pintar(moverMapa)  se ha cambiado algo: la página vuelve a pintar lo suyo
     profe(id)          se ha elegido un profe en las sugerencias
     ver()              «Ver N profes» (opcional: si la lista está en otra página)
     guiado             los cuatro pasos siempre a la vista, sin nada puesto al empezar y sin números hasta que se filtra (la portada)
     ahora(), casis()   los profes de la lista y los que casi encajan (solo buscar.html)
     lista(), cumple(x, f, cuadra), nombre  para buscar otra cosa con los mismos campos: de dónde sale, si encaja y cómo se llama, en uno y en varios (grupos.html) */
window.crearBuscador = op => {
  const D = window.D, $ = s => document.querySelector(s), MAX_ASIG = 4, TOPE = 30; // TOPE: el precio de arriba del todo quiere decir «cualquier precio»
  const pintar = mover => op.pintar(mover);
  const juntar = l => l.length > 1 ? l.slice(0, -1).join(', ') + (/^h?i/i.test(l[l.length - 1]) ? ' e ' : ' y ') + l[l.length - 1] : l.join('');
  const quieto = !!(window.MOV && MOV.quieto) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esMovil = () => innerWidth <= 860;
  const normal = IA.normal, esc = U.esc, [UNO, VARIOS] = op.nombre || ['profe', 'profes'], profes = n => `${n} ${n === 1 ? UNO : VARIOS}`;

  // ---------- Los filtros (salen de la dirección, y se vuelven a escribir en ella) ----------
  const P = U.param, lista = k => [...new Set((P(k) || '').split(','))];
  const f = {
    texto: '', asigs: lista('asig').filter(a => D.asig(a)).slice(0, MAX_ASIG), // con varias, salen los profes que las dan todas
    nivel: D.NIVELES.includes(P('nivel')) ? P('nivel') : '',
    zona: D.zona(P('zona')) ? P('zona') : '', ciudad: '', // sin zona ni ciudad: toda España
    ids: null, // ids: los profes que se ven en el plano al pulsar «Buscar en esta zona»
    modo: ['online', 'presencial', 'ambas'].includes(P('modo')) ? P('modo') : '', // ambas: los que dan clase de las dos formas
    dias: lista('dias').map(d => d.toUpperCase()).filter(d => 'LMXJVS'.includes(d) && d.length === 1), horas: lista('horas').filter(h => 'mtn'.includes(h) && h.length === 1),
    precio: +P('precio') >= 10 && +P('precio') < TOPE ? +P('precio') : TOPE,
    grupos: P('grupos') === '1', promo: P('promo') === '1', favs: P('favs') === '1',
    orden: ['antes', 'nota', 'precio', 'clases'].includes(P('orden')) ? P('orden') : 'cerca'
  };
  f.ciudad = f.zona ? D.zona(f.zona).ciudad : D.ciudad(P('ciudad')) && !op.guiado ? P('ciudad') : ''; // sin elegir sitio, toda España
  const VACIO = { texto: '', asigs: [], nivel: '', zona: '', ids: null, modo: '', dias: [], horas: [], precio: TOPE, grupos: false, promo: false, favs: false };
  const puesto = k => Array.isArray(VACIO[k]) ? f[k].length > 0 : f[k] !== VACIO[k];
  // ¿Se ha filtrado algo? En la portada, hasta entonces no se dice cuántos profes hay
  const hayAlgo = () => Object.keys(VACIO).some(puesto) || !!f.ciudad, conNumeros = () => !op.guiado || hayAlgo();
  // El curso del perfil se pone solo al entrar en la lista (se quita en «Curso»)
  const perfil = U.cursoPerfil();
  if (perfil && perfil.nivel && !P('nivel') && !op.guiado) f.nivel = perfil.nivel;

  // Desde dónde se mide «Más cerca»: la zona elegida; si no, su ubicación o su zona (si son de esta ciudad) o el centro
  const desde = () => { if (f.zona) return f.zona; const u = U.miUbicacion(); if (u && (!f.ciudad || U.ciudadDeRef(u) === f.ciudad)) return u; const z = U.miZona(); return z && (!f.ciudad || D.zona(z).ciudad === f.ciudad) ? z : D.ciudad(f.ciudad); };
  const lejos = p => f.ciudad && p.zona && D.zona(p.zona) && D.zona(p.zona).ciudad !== f.ciudad;
  const franja = h => h < 15 ? 'm' : h < 20 ? 't' : 'n';
  const cuadra = h => (!f.dias.length || f.dias.includes(h[0])) && (!f.horas.length || f.horas.includes(franja(+h.slice(1)))); // h: 'L17'

  // «En persona» y «Online» se marcan por separado; con las dos, solo los profes que dan de las dos formas
  const enModo = k => f.modo === k || f.modo === 'ambas';
  const conModo = k => { const otro = k === 'online' ? 'presencial' : 'online'; return enModo(k) ? (enModo(otro) ? otro : '') : enModo(otro) ? 'ambas' : k; };

  const cumpleTodo = p => {
    if (f.asigs.some(a => !p.asig.includes(a))) return false;
    if (f.nivel && !p.niveles.includes(f.nivel)) return false;
    if (f.precio < TOPE && p.precio > f.precio) return false;
    if (enModo('presencial') && p.modo === 'online') return false;
    if (enModo('online') && p.modo === 'presencial') return false;
    if ((f.dias.length || f.horas.length) && (p.completo || !(p.libre || []).some(cuadra))) return false;
    if (f.grupos && !p.grupos) return false;
    if (f.promo && !['gratis', 'descuento'].includes(D.primera(p).tipo)) return false;
    if (f.favs && !U.favs().includes(p.id)) return false;
    if (f.texto) {
      const t = normal([p.nombre, p.estudios, p.corta, p.bio, p.asig.map(a => D.asig(a).nombre).join(' ')].join(' '));
      if (!normal(f.texto).split(/\s+/).every(w => t.includes(w))) return false;
    }
    if (f.ids) return true; // en el plano manda lo que se ve, no la distancia
    // En persona: que no esté demasiado lejos (≈ 9 km) si se ha elegido barrio, ni en otra ciudad
    if (f.zona && p.zona && f.modo !== 'online' && D.distancia(f.zona, p.zona) > 120 && (p.modo === 'presencial' || enModo('presencial'))) return false;
    if (lejos(p) && (p.modo === 'presencial' || enModo('presencial'))) return false;
    return true;
  };
  const cumple = p => op.cumple ? op.cumple(p, f, cuadra) : (!f.ids || f.ids.includes(p.id)) && cumpleTodo(p);
  // Cuántos saldrían cambiando algo, sin cambiarlo: es el número que sale en cada opción
  const cuantos = cambio => { const a = {}; for (const k in cambio) { a[k] = f[k]; f[k] = cambio[k]; } const n = (op.lista ? op.lista() : D.PROFES).filter(cumple).length; Object.assign(f, a); return n; };

  // ---------- Asignaturas (en su desplegable) ----------
  const CORTA = { eco: 'Economía' };
  const asigsHtml = () => D.ASIG.map(a => { const si = f.asigs.includes(a.id), n = cuantos({ asigs: si ? f.asigs : [...f.asigs, a.id] }), num = conNumeros();
    return `<button type="button" data-asig="${a.id}" class="${n || !num ? '' : 'cero'}" aria-pressed="${si}" aria-label="${esc(a.nombre)}${num ? ': ' + profes(n) : ''}${!si && f.asigs.length && !op.lista ? ' que también la dan' : ''}" style="--c:${esc(a.c)}">${U.iconoAsig(a.id)}<span>${esc(CORTA[a.id] || a.nombre)}</span>${num ? `<small>${n}</small>` : ''}</button>`; }).join('');

  // ---------- Los desplegables y los filtros: cada uno dice lo que hay puesto ----------
  const DIA = { L: 'Lun', M: 'Mar', X: 'Mié', J: 'Jue', V: 'Vie', S: 'Sáb' }, ORDEN = { cerca: 'Más cerca', antes: 'Antes libre', nota: 'Mejor nota', precio: 'Más barato', clases: 'Más clases dadas' };
  const HORA = { m: ['Mañana', 'hasta las 15 h'], t: ['Tarde', '15 a 20 h'], n: ['Noche', 'desde las 20 h'] };
  const FL = '<i class="fl" aria-hidden="true"></i>', LUPA = '<svg class="lupa" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>';
  const ordenTxt = k => k === 'cerca' && !desde() ? 'Recomendados' : ORDEN[k]; // sin saber dónde está, no hay «más cerca»
  const sitio = () => f.zona ? D.lugar(f.zona) : f.ciudad ? D.ciudad(f.ciudad).nombre : 'Toda España';
  const cuandoTxt = () => [f.dias.map(d => DIA[d]).join(', '), f.horas.map(h => HORA[h][0].toLowerCase()).join(' o ')].filter(Boolean).join(' · ');
  // Lo que dice cada desplegable
  let campos = {};
  function pintarCampos() {
    const que = f.texto ? `«${f.texto}»` : f.asigs.length ? D.asig(f.asigs[0]).nombre + (f.asigs.length > 1 ? ` +${f.asigs.length - 1}` : '') : '';
    campos = { que: [que || 'Todas', !!que], curso: [f.nivel || 'Todos', !!f.nivel], donde: [f.ids ? 'Zona del mapa' : sitio(), !!(f.zona || f.ids || f.ciudad)], cuando: [cuandoTxt() || 'Cualquier día', !!cuandoTxt()] };
    for (const k in campos) { const b = $(`#campos [data-panel="${k}"]`); b.querySelector('b').textContent = campos[k][0]; b.classList.toggle('puesto', campos[k][1]); b.classList.toggle('quitable', campos[k][1]); $(`#campos [data-limpia="${k}"]`).hidden = !campos[k][1]; }
  }
  const quitarTodo = () => { Object.assign(f, VACIO, { asigs: [], dias: [], horas: [] }); f.ciudad = ''; pintar(true); };

  // ---------- El panel de cada botón ----------
  const dlg = $('#panelF'), cuerpo = $('#panelCuerpo'), VOZ = window.SpeechRecognition || window.webkitSpeechRecognition;
  // Decirlo en vez de escribirlo («mates de tercero de la ESO en Chamberí»): se va viendo lo que entiende y, al callar, se busca
  let oyendo = null;
  function dictar(b) {
    if (oyendo) return oyendo.stop();
    const r = oyendo = new VOZ(), i = $('#textoIA'), antes = i.placeholder; r.lang = 'es-ES'; r.interimResults = true;
    b.classList.add('oye'); b.setAttribute('aria-label', 'Parar'); i.placeholder = 'Te escucho…';
    r.onresult = ev => { i.value = [...ev.results].map(x => x[0].transcript).join(' '); sugerir(i.value); };
    r.onerror = ev => { if (ev.error !== 'aborted') U.tostada(/not-allowed/.test(ev.error) ? 'Para dictar, permite el micrófono en los ajustes del navegador' : ev.error === 'no-speech' ? 'No te hemos oído. Prueba otra vez.' : 'Ahora no se puede dictar. Escríbelo.'); };
    r.onend = () => { oyendo = null; b.classList.remove('oye'); b.setAttribute('aria-label', 'Decirlo con la voz'); i.placeholder = antes; const t = i.value.trim(); if (dlg.open && i.isConnected && t && t !== f.texto) buscar(t); };
    try { r.start(); } catch (e) { r.onend(); }
  }
  let panel = '', ancla = null, desdeBarra = false, seguido = false; // seguido: va paso a paso, así que al elegir se pasa al siguiente
  const PASOS = { que: 'Asignatura', curso: 'Curso', donde: 'Dónde', cuando: 'Cuándo' }, ORDEN_P = Object.keys(PASOS), hojaAbajo = () => innerWidth <= 640;
  const siguiente = () => ORDEN_P[ORDEN_P.indexOf(panel) + 1], conPasos = () => panel in PASOS && (hojaAbajo() || desdeBarra);
  const corto = k => k === 'que' && f.asigs[0] === 'mat' ? 'Mates' + campos.que[0].slice(11) : k === 'cuando' && !campos.cuando[1] ? 'Da igual' : campos[k][0]; // caben cuatro en el móvil
  const pasos = () => `<div class="pasos-b" role="group" aria-label="Tu búsqueda">${ORDEN_P.map(k => `<button type="button" data-paso="${k}"${k === panel ? ' aria-current="step"' : ''} class="${campos[k][1] ? 'puesto' : ''}"><small>${PASOS[k]}</small><b>${esc(corto(k))}</b></button>`).join('')}</div>`;
  const limpiar = k => { PANEL[k].claves.forEach(c => { f[c] = Array.isArray(VACIO[c]) ? [] : VACIO[c]; }); if (k === 'donde') { f.ids = null; ponerSitio('', ''); } pintar(k === 'donde'); };
  // En gris lo que no tiene profes, pero se puede elegir: en la lista sale «Avisadme cuando haya»
  const fila = (k, v, si, txt, n, sub) => { if (!conNumeros()) n = null; return `<button type="button" data-${k}="${esc(v)}" aria-pressed="${si}"${n === 0 && !si ? ' class="cero"' : ''}><span>${esc(txt)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${n == null ? '' : `<small>${n}</small>`}</button>`; };
  const pie = () => `<div class="pf-pie">${(panel in campos ? campos[panel][1] : PANEL[panel].claves.some(puesto)) ? '<button type="button" class="pf-quita" data-quita-esto>Quitar</button>' : ''}${panel in PASOS && siguiente() ? `<button type="button" class="boton sec sig" data-paso="${siguiente()}" aria-label="Siguiente: ${PASOS[siguiente()]}">Siguiente</button>` : ''}<button type="button" class="boton" data-ver>${(n => !conNumeros() ? 'Buscar ' + UNO : n ? `Ver ${profes(n)}` : op.casis && op.casis().length ? 'Ver parecidos' : op.lista ? 'Ningún grupo así' : op.guiado ? 'Buscar profe' : 'Ningún profe así')(cuantos({}))}</button></div>`;
  const PANEL = {
    que: { tit: '¿Qué asignatura?', claves: ['asigs', 'texto'], alto: () => `<div class="donde-busca" style="margin-top:0">${U.icono('buscar')}<input id="textoIA" type="search" autocomplete="off" enterkeyhint="search" placeholder="${op.lista ? 'Mates 3º ESO' : hojaAbajo() ? 'Mates 3º ESO o un nombre' : 'Mates 3º ESO, PAU o un nombre'}" aria-label="${op.lista ? 'Escribe una asignatura o un curso' : 'Escribe una asignatura, un curso, un tema o el nombre de un profe'}" role="combobox" aria-expanded="false" aria-controls="sugiere" aria-autocomplete="list" value="${esc(f.texto)}">${VOZ ? '<button type="button" class="dicta" data-dictar aria-label="Decirlo con la voz"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg></button>' : ''}</div>`,
      html: () => `<ul class="sugiere" id="sugiere" role="listbox" aria-label="Sugerencias" hidden></ul>
        <div id="queAsigs">${recientesHtml()}<div class="asigs" role="group" aria-label="Asignaturas (puedes elegir varias)">${asigsHtml()}</div></div>` },
    curso: { tit: '¿Qué curso?', claves: ['nivel'], html: () => `<div class="ops">${fila('nivel', '', !f.nivel, 'Todos los cursos', cuantos({ nivel: '' }))}${D.NIVELES.map(n => fila('nivel', n, f.nivel === n, n, cuantos({ nivel: n }))).join('')}</div>` },
    cuando: { tit: '¿Cuándo os viene bien?', claves: ['dias', 'horas'], html: () => {
      const uno = (k, v, t, sub, si, n) => `<button type="button" data-${k}="${v}" aria-pressed="${si}" aria-label="${sub}${conNumeros() ? `: ${profes(n)}${op.lista ? '' : ' con hueco'}` : ''}">${t}${k === 'hora' ? `<small>${sub.split(', ')[1]}</small>` : conNumeros() ? `<small>${n}</small>` : ''}</button>`;
      return `<div class="dias-f" role="group" aria-label="Días">${Object.keys(DIA).map(d => uno('dia', d, DIA[d], IA.DIA_TXT[d], f.dias.includes(d), cuantos({ dias: [d] }))).join('')}</div>
        <h3>A qué hora</h3><div class="dias-f tres" role="group" aria-label="A qué hora">${Object.entries(HORA).map(([h, [t, s]]) => uno('hora', h, t, t + ', ' + s, f.horas.includes(h), cuantos({ horas: [h] }))).join('')}</div>`; } },
    precio: { tit: 'Precio por hora', claves: ['precio'], html: () => {
      const todos = f.precio; f.precio = TOPE; const ps = D.PROFES.filter(p => cumple(p)).map(p => Math.min(TOPE, Math.max(10, p.precio))); f.precio = todos;
      const n = Array.from({ length: TOPE - 9 }, (_, i) => ps.filter(x => x === i + 10).length), max = Math.max(1, ...n);
      return `<p class="pr-txt" id="precioTxt"></p><div class="pr-barras" aria-hidden="true">${n.map((x, i) => `<i data-e="${i + 10}" style="height:${x ? 14 + x / max * 86 : 3}%"></i>`).join('')}</div>
        <input type="range" id="precio" min="10" max="${TOPE}" value="${f.precio}" aria-label="Precio máximo por hora"><p class="pr-pie"><span>10 €</span><span>${TOPE} € o más</span></p>
        <div class="dias-f tres pr-rap" role="group" aria-label="Precios a un toque">${[15, 20, 25].map(t => `<button type="button" data-tope="${t}" aria-pressed="${f.precio === t}">Hasta ${t} €<small>${profes(ps.filter(x => x <= t).length)}</small></button>`).join('')}</div>`; }, al: pintarPrecio },
    // Móvil: todo lo que no está en los cuatro campos, junto y de un vistazo. Se queda abierto mientras se toca; «Ver N profes» lo cierra
    filtros: { tit: 'Filtros', claves: ['modo', 'precio', 'promo', 'grupos', 'favs'], html: () => {
      const si = (k, t, on, cambio, sub) => { const n = on ? null : cuantos(cambio); return `<button type="button" role="switch" data-toque="${k}" aria-checked="${on}"${n === 0 ? ' class="cero"' : ''}><span>${t}${sub ? `<small>${sub}</small>` : ''}</span><i class="llave" aria-hidden="true"></i></button>`; }, nF = U.favs().filter(id => D.profe(id)).length;
      return `<h3>Cómo es la clase</h3><div class="dias-f dos-f" role="group" aria-label="Cómo es la clase">${[['presencial', 'En persona'], ['online', 'Online']].map(([k, t]) => `<button type="button" data-toque="${k}" aria-pressed="${enModo(k)}">${t}<small>${profes(cuantos({ modo: enModo(k) ? f.modo : conModo(k) }))}</small></button>`).join('')}</div>
        <h3>Precio por hora</h3>${PANEL.precio.html()}
        <h3>Solo quiero ver</h3><div class="llaves">${si('promo', 'Primera clase rebajada', f.promo, { promo: true }, 'Gratis o con descuento')}${si('grupos', 'Clases en grupo', f.grupos, { grupos: true }, 'Con amigos sale más barato')}${nF || f.favs ? si('favs', 'Mis guardados', f.favs, { favs: true }, nF === 1 ? '1 profe' : nF + ' profes') : ''}</div>
        <h3>Ordenar por</h3><div class="dias-f dos-f" role="group" aria-label="Ordenar por">${Object.keys(ORDEN).map(k => `<button type="button" data-orden="${k}" aria-pressed="${f.orden === k}">${ordenTxt(k)}</button>`).join('')}</div>`; }, al: pintarPrecio },
    orden: { tit: 'Ordenar', claves: [], html: () => `<div class="ops">${Object.entries(ORDEN).map(([k, t]) => fila('orden', k, f.orden === k, ordenTxt(k), null, op.ahora().length > 1 ? { nota: (x => x ? 'Hasta ' + U.coma(x) : '')(Math.max(...op.ahora().map(p => p.nResenas ? p.nota : 0))), precio: `Desde ${Math.min(...op.ahora().map(p => p.precio))} €` }[k] : '')).join('')}</div>` },
    donde: { tit: '¿Dónde?', claves: ['zona'], alto: () => `<div class="donde-busca" style="margin-top:0">${U.icono('buscar')}<input type="search" id="dondeTxt" autocomplete="off" placeholder="Barrio, municipio o ciudad" aria-label="Escribe tu barrio, municipio o ciudad"></div>
        <button type="button" class="donde-aqui" data-aqui title="La ubicación no sale de este navegador">${U.icono('pin')}<span>Usar mi ubicación</span></button>`,
      html: () => '<div class="ops" id="dondeLista"></div>', al: () => listaDonde('') }
  };
  const pintarPie = () => { const v = panel && $('#pieVivo'); if (v) v.innerHTML = pie(); const p = panel && cuerpo.querySelector('.pasos-b'); if (p) p.outerHTML = pasos(); };
  function pintarPrecio() {
    $('#precioTxt').textContent = f.precio >= TOPE ? 'Cualquier precio' : `Hasta ${f.precio} €`;
    $('#precio').style.setProperty('--p', (f.precio - 10) / (TOPE - 10) * 100 + '%');
    $('#precio').setAttribute('aria-valuetext', $('#precioTxt').textContent);
    cuerpo.querySelectorAll('.pr-barras i').forEach(i => i.classList.toggle('si', +i.dataset.e <= f.precio));
    cuerpo.querySelectorAll('[data-tope]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.tope === f.precio));
  }
  // Sin ciudad, la lista de ciudades; con ella, sus barrios y, debajo, las demás. Al escribir, los de toda España
  function listaDonde(q) {
    const az = (a, b) => a.nombre.localeCompare(b.nombre, 'es'), n = normal(q).trim();
    const barrio = (z, sub) => fila('zona', z.id, f.zona === z.id, z.nombre, cuantos({ zona: z.id, ciudad: z.ciudad }), sub), ciudad = c => fila('ciudad', c.id, !f.zona && f.ciudad === c.id, 'Toda ' + c.nombre, cuantos({ zona: '', ciudad: c.id }));
    let h;
    if (!n) {
      const c = D.ciudad(f.ciudad), esp = fila('ciudad', '', !c, 'Toda España', cuantos({ zona: '', ciudad: '' }));
      const otras = [...D.CIUDADES].filter(x => x !== c).sort(az).map(x => fila('abre', x.id, false, x.nombre)).join('');
      h = c ? ciudad(c) + D.zonasDe(c.id).sort(az).map(z => barrio(z)).join('') + '<h3>Otras ciudades</h3>' + esp + otras : esp + '<h3>Ciudades</h3>' + otras;
    } else {
      const va = x => { const t = normal(x.nombre); return t.startsWith(n) ? 0 : t.split(/[\s-]+/).some(w => w.startsWith(n)) ? 1 : t.includes(n) ? 2 : 9; }, mejor = l => l.filter(x => va(x) < 9).sort((a, b) => va(a) - va(b) || (b.ciudad === f.ciudad) - (a.ciudad === f.ciudad) || az(a, b));
      h = mejor(D.CIUDADES).slice(0, 6).map(ciudad).join('') + mejor(D.CIUDADES.flatMap(c => D.zonasDe(c.id))).slice(0, 25).map(z => barrio(z, D.ciudad(z.ciudad).nombre)).join('');
    }
    $('#dondeLista').innerHTML = (h || '<h3>No encontramos ese sitio. Prueba con el municipio.</h3>').replace(/ class="cero"/g, '');
    // Al abrir se ve lo elegido; al escribir, desde el principio
    const z = zona(), a = !n && $('#dondeLista [aria-pressed="true"]'); z.scrollTop = 0; if (a) z.scrollTop = Math.max(0, a.getBoundingClientRect().top - z.getBoundingClientRect().top - 90); bordes();
  }
  const ponerSitio = (zona, ciudad) => {
    f.zona = zona; f.ciudad = zona ? D.zona(zona).ciudad : ciudad; f.ids = null;
    if (zona) U.recordarZona(zona); else { const mia = U.miZona(); U.recordarZona(mia && D.zona(mia).ciudad === ciudad ? undefined : '', ciudad); }
  };
  // medir: al abrir o cambiar de tamaño se calcula el alto; al mover la página solo se recoloca
  function colocar(medir) {
    if (innerWidth <= 640 || !ancla) { dlg.style.cssText = ''; return bordes(); }
    if (op.guiado) { // en la portada, justo encima de la caja y con su ancho: parece que se despliega
      const c = $('#campos').parentElement.parentElement.getBoundingClientRect(); dlg.style.maxWidth = 'none'; dlg.style.width = c.width + 'px'; if (medir) dlg.style.maxHeight = Math.min(innerHeight - 24, 660) + 'px';
      dlg.style.left = c.left + 'px'; dlg.style.top = Math.max(12, Math.min(c.top, innerHeight - dlg.offsetHeight - 12)) + 'px'; return bordes();
    }
    if (!ancla.isConnected || !ancla.offsetParent) ancla = (desdeBarra && $('.pegada .past.arriba')) || $(`[data-panel="${panel}"]`);
    const r = ancla.getBoundingClientRect(), w = dlg.offsetWidth;
    if (medir) dlg.style.maxHeight = Math.min(innerHeight - 24, Math.max(innerHeight - r.bottom - 20, 460), 660) + 'px'; // debajo del botón si cabe
    dlg.style.left = Math.max(12, Math.min(panel === 'orden' ? r.right - w : r.left, document.documentElement.clientWidth - w - 12)) + 'px';
    dlg.style.top = Math.max(12, Math.min(r.bottom + 8, innerHeight - dlg.offsetHeight - 12)) + 'px'; bordes();
  }
  // ---------- El scroll del panel: una sola zona se mueve; el título, el buscador y los botones se quedan ----------
  const zona = () => cuerpo.querySelector('.pb-zona');
  // Una línea arriba o abajo dice que hay más
  const bordes = () => { const z = zona(); if (!z) return; cuerpo.classList.toggle('mas-arriba', z.scrollTop > 2); cuerpo.classList.toggle('mas-abajo', z.scrollTop + z.clientHeight < z.scrollHeight - 2); };
  cuerpo.addEventListener('scroll', bordes, true);
  // Con el ratón o el dedo en cualquier parte de la ventana se mueve su lista, no la página de detrás
  function moverDesde(caja, z) {
    const vale = e => { const x = z(); if (!x || x.scrollHeight <= x.clientHeight || x.contains(e.target)) return null; const r = caja.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; return p.clientX >= r.left && p.clientX <= r.right && p.clientY >= r.top && p.clientY <= r.bottom ? x : null; };
    caja.addEventListener('wheel', e => { const x = !e.ctrlKey && vale(e); if (!x) return;
      if (!caja.matches(':modal') && (e.deltaY > 0 ? x.scrollTop + x.clientHeight >= x.scrollHeight - 1 : x.scrollTop <= 0)) return; // la ficha rápida, al llegar al final, deja seguir a la página
      e.preventDefault(); x.scrollTop += e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? x.clientHeight : 1); }, { passive: false });
    let y = null, x = null;
    caja.addEventListener('touchstart', e => { x = vale(e); y = e.touches[0].clientY; if (y - caja.getBoundingClientRect().top < 64) x = null; }, { passive: true }); // de arriba se tira para cerrar
    caja.addEventListener('touchmove', e => { if (!x) return; const n = e.touches[0].clientY; x.scrollTop += y - n; y = n; }, { passive: true });
  }
  moverDesde(dlg, zona);
  const rellenar = entra => { const y = dlg.open && dlg.dataset.p === panel && zona() ? zona().scrollTop : 0, P = PANEL[panel]; dlg.dataset.p = panel; cuerpo.innerHTML = `<div class="pf-cab"><h2 id="panelTit" tabindex="-1" autofocus>${PANEL[panel].tit}</h2></div>${conPasos() ? pasos() : ''}${P.alto ? P.alto() : ''}<div class="pb-zona${entra ? ' paso-entra' : ''}">${P.html()}</div>${panel === 'orden' ? '' : '<div id="pieVivo"></div>'}`; if (P.al) P.al(); pintarPie(); if (y) zona().scrollTop = y; bordes(); };
  const marcarCampo = () => document.querySelectorAll('#campos .campo').forEach(b => b.setAttribute('aria-expanded', b.dataset.panel === panel));
  function abrirPanel(k, b, sigue) {
    const entra = dlg.open; if (!entra) { desdeBarra = !!op.guiado || !!b && 'pasos' in b.dataset; seguido = !!op.guiado || k === 'que'; } if (sigue) seguido = true;
    panel = k; rellenar(entra); if (!entra) dlg.showModal(); else $('#panelTit').focus({ preventScroll: true });
    ancla = b; colocar(true); marcarCampo(); if (k === 'donde') listaDonde('');
    if (innerWidth > 640 && (k === 'donde' || k === 'que')) { const i = $(k === 'donde' ? '#dondeTxt' : '#textoIA'); i.focus(); i.select(); }
  }
  const irPaso = k => abrirPanel(k, desdeBarra ? ancla : $(`#campos [data-panel="${k}"]`), true);
  // Al elegir una opción: si va paso a paso, al siguiente; si solo cambiaba esto, se cierra
  const elegido = () => { const s = siguiente(); if (seguido && s) irPaso(s); else dlg.close(); };
  dlg.addEventListener('close', () => { if (oyendo) oyendo.abort(); if (dlg.open) return; panel = ''; ops = []; marcarCampo(); const b = ancla && (ancla.isConnected ? ancla : $(`[data-panel="${ancla.dataset.panel}"]`)); ancla = null; if (b && !$('dialog.vista[open]')) b.focus({ preventScroll: true }); });
  // Pulsar fuera lo cierra; si se pulsa otro desplegable, se abre ese directamente
  dlg.addEventListener('click', e => {
    if (e.target !== dlg) return; const r = dlg.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
    const de = panel; dlg.close(); const o = document.elementFromPoint(e.clientX, e.clientY), b = o && o.closest('[data-panel]');
    if (b && b.dataset.panel !== de) abrirPanel(b.dataset.panel, b);
  });
  const reanclar = () => { if (dlg.open && innerWidth > 640) colocar(); };
  addEventListener('scroll', reanclar, { passive: true }); addEventListener('resize', () => { if (dlg.open) colocar(true); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-panel]'); if (b) return abrirPanel(b.dataset.panel, b);
    if (e.target.closest('[data-quitar-todo]')) return quitarTodo();
    const x = e.target.closest('[data-limpia]'); if (x) { limpiar(x.dataset.limpia); return $(`#campos [data-panel="${x.dataset.limpia}"]`).focus({ preventScroll: true }); }
    const t = e.target.closest('[data-toque]'); if (!t) return; const k = t.dataset.toque;
    if (k === 'presencial' || k === 'online') f.modo = conModo(k); else f[k] = !f[k];
    pintar(); if (panel === 'filtros' && dlg.contains(t)) repasar(`[data-toque="${k}"]`);
  });
  // Tras tocar algo dentro de «Filtros»: se repinta en el sitio, sin cerrarlo ni perder el foco
  const repasar = foco => { rellenar(); const b = cuerpo.querySelector(foco); if (b) b.focus({ preventScroll: true }); };
  cuerpo.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('ver' in d) { dlg.close(); if (op.ver) op.ver(); return; }
    if ('paso' in d) return irPaso(d.paso);
    if ('reciente' in d) return aplicar({ ...VACIO, ...recientes()[+d.reciente].c });
    if ('olvidar' in d) { try { localStorage.removeItem(REC); } catch (x) {} return b.closest('.recientes').remove(); }
    if ('tope' in d) { f.precio = +d.tope; $('#precio').value = f.precio; pintarPrecio(); return pintar(); }
    if ('quitaEsto' in d) { limpiar(panel); if (panel === 'filtros') return repasar('#panelTit') || $('#panelTit').focus({ preventScroll: true }); return dlg.close(); }
    if ('dictar' in d) return dictar(b);
    if ('asig' in d) {
      const id = d.asig; if (!f.asigs.includes(id) && f.asigs.length >= MAX_ASIG) return U.tostada(`Puedes elegir hasta ${MAX_ASIG} asignaturas: quita una para añadir otra`);
      f.texto = ''; f.asigs = f.asigs.includes(id) ? f.asigs.filter(a => a !== id) : [...f.asigs, id]; pintar();
      cuerpo.querySelector('.asigs').innerHTML = asigsHtml(); return cuerpo.querySelector(`[data-asig="${id}"]`).focus({ preventScroll: true });
    }
    if ('nivel' in d) { f.nivel = d.nivel; pintar(); return elegido(); }
    if ('orden' in d) { f.orden = d.orden; pintar(); return panel === 'filtros' ? repasar(`[data-orden="${d.orden}"]`) : dlg.close(); }
    if ('zona' in d) { ponerSitio(d.zona); if (f.modo === 'online') f.modo = ''; pintar(true); return elegido(); }
    if ('ciudad' in d) { ponerSitio('', d.ciudad); pintar(true); return elegido(); }
    // Una ciudad de la lista: se queda puesta y salen sus barrios, por si quiere afinar
    if ('abre' in d) { ponerSitio('', d.abre); pintar(true); $('#dondeTxt').value = ''; listaDonde(''); reanclar(); return cuerpo.querySelector('#dondeLista button').focus({ preventScroll: true }); }
    if ('dia' in d || 'hora' in d) {
      const k = 'dia' in d ? 'dias' : 'horas', v = d.dia || d.hora; f[k] = Object.keys(k === 'dias' ? DIA : HORA).filter(x => (x === v) !== f[k].includes(x));
      pintar(); rellenar(); return cuerpo.querySelector(k === 'dias' ? `[data-dia="${v}"]` : `[data-hora="${v}"]`).focus();
    }
    if ('aqui' in d) {
      const t = b.querySelector('span'); b.disabled = true; t.textContent = 'Buscando dónde estás…';
      try {
        const u = await U.usarUbicacion();
        if (u.zona) { ponerSitio(u.zona); U.tostada('Cerca de ' + D.lugar(u.zona) + '. Los km son aproximados.'); }
        else { f.modo = 'online'; U.tostada('Aún no tenemos zonas cerca de ti: te enseñamos los profes online'); }
        f.orden = 'cerca'; pintar(true); elegido();
      } catch (err) { U.tostada(err.message); b.disabled = false; t.textContent = 'Usar mi ubicación'; }
    }
  });
  cuerpo.addEventListener('input', e => {
    if (e.target.id === 'precio') { f.precio = +e.target.value; pintarPrecio(); pintar(); }
    if (e.target.id === 'dondeTxt') listaDonde(e.target.value);
    if (e.target.id === 'textoIA') { if (e.target.value.trim()) sugerir(e.target.value); else { cerrarSug(); if (f.texto) { f.texto = ''; pintar(); cuerpo.querySelector('.asigs').innerHTML = asigsHtml(); } } reanclar(); }
  });
  cuerpo.addEventListener('keydown', e => {
    // Con las flechas se recorren las opciones
    const op1 = e.target.closest('.ops button'), fl = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (fl && (op1 || e.target.id === 'dondeTxt')) { e.preventDefault(); const l = [...cuerpo.querySelectorAll('.ops button')], i = l.indexOf(op1) + fl; if (i < 0) { const t = $('#dondeTxt'); if (t) t.focus(); } else if (l[i]) l[i].focus(); return; }
    if (e.key === 'Enter' && e.target.id === 'dondeTxt') { e.preventDefault(); const b = $('#dondeLista button'); if (b && e.target.value.trim()) b.click(); }
    if (e.target.id !== 'textoIA') return;
    if (e.key === 'Enter') { e.preventDefault(); const t = e.target.value.trim(); if (activa >= 0) elegirSug(ops[activa]); else if (t) buscar(t); else { dlg.close(); if (op.ver) op.ver(); } }
    if (e.key === 'Escape' && ops.length) { e.preventDefault(); e.target.value = f.texto; cerrarSug(); }
    if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !ops.length) return;
    e.preventDefault(); activa = (activa + (e.key === 'ArrowDown' ? 1 : activa < 0 ? 0 : -1) + ops.length) % ops.length;
    [...$('#sugiere').children].forEach((li, i) => { li.classList.toggle('activo', i === activa); li.setAttribute('aria-selected', i === activa); if (i === activa) li.scrollIntoView({ block: 'nearest' }); });
    e.target.setAttribute('aria-activedescendant', 'sg' + activa);
  });
  cuerpo.addEventListener('click', e => { const li = e.target.closest('#sugiere [data-i]'); if (li) elegirSug(ops[+li.dataset.i]); });

  // ---------- Búsquedas recientes: las tres últimas, solo en este navegador ----------
  const REC = op.lista ? 'busquedas-' + VARIOS : 'busquedas', CLAVES_R = ['texto', 'asigs', 'nivel', 'zona', 'ciudad', 'modo', 'dias', 'horas', 'precio', 'grupos', 'promo'];
  const recientes = () => { try { return (JSON.parse(localStorage.getItem(REC)) || []).filter(x => x && x.c && (x.c.ciudad === '' || D.ciudad(x.c.ciudad)) && (x.c.asigs || []).every(a => D.asig(a))); } catch (e) { return []; } };
  const textoDe = () => [f.texto ? `«${f.texto}»` : juntar(f.asigs.map(a => D.asig(a).nombre)), f.nivel, f.zona ? D.zona(f.zona).nombre : f.ciudad && D.ciudad(f.ciudad).nombre, cuandoTxt()].filter(Boolean).join(' · ');
  function apuntarBusqueda() {
    if (!f.asigs.length && !f.texto) return;
    const c = {}; CLAVES_R.forEach(k => { c[k] = f[k]; });
    // La misma asignatura y curso (o antes de poner el curso) es la misma búsqueda, afinada: se cambia por la nueva
    const igual = o => (o.asigs || []).join() === f.asigs.join() && (o.texto || '') === f.texto && (!o.nivel || o.nivel === f.nivel);
    try { localStorage.setItem(REC, JSON.stringify([{ t: textoDe(), c }, ...recientes().filter(x => !igual(x.c))].slice(0, 3))); } catch (e) {}
  }
  // «Sigue donde lo dejaste» (portada del móvil e inicio de la app): sus últimas búsquedas y los profes que ha mirado o guardado
  function sigueHtml() {
    const r = recientes().slice(0, 2), a = { ...f }, favs = U.favs();
    const ps = [...new Set([...U.ultimosVistos(), ...favs])].map(id => D.PROFES.find(p => p.id === id)).filter(Boolean).slice(0, 8);
    if (!r.length && !ps.length) return '';
    const ir = c => { Object.assign(f, VACIO, { asigs: [], dias: [], horas: [], ciudad: '' }, c); const d = direccion(); Object.assign(f, a); return d; };
    return `<h2>Sigue donde lo dejaste</h2>${r.length ? `<div class="sg-busq">${r.map(x => `<a href="${esc(ir(x.c))}">${U.icono('reloj')}<span>${esc(x.t)}</span>${U.icono('flecha', 'ico-app chev')}</a>`).join('')}</div>` : ''}
      ${ps.length ? `<div class="sg-profes">${ps.map(p => `<a href="profe.html?id=${p.id}">${U.cara(p)}<b>${p.nombre.split(' ')[0]}</b><span>${esc((D.asig(p.asig[0]) || { nombre: '' }).nombre)}</span><span><strong>${p.precio} €</strong> la hora${favs.includes(p.id) ? ` <i role="img" aria-label="Guardado">${U.icoCorazon(true)}</i>` : ''}</span></a>`).join('')}</div>` : ''}`;
  }
  const recientesHtml = () => { const l = f.asigs.length || f.texto ? [] : recientes(); return l.length ? `<div class="recientes"><p>Recientes<button type="button" data-olvidar>Borrar</button></p>${l.map((x, i) => `<button type="button" data-reciente="${i}">${U.icono('reloj')}<span>${esc(x.t)}</span>${conNumeros() ? `<small>${profes(cuantos({ ...VACIO, ...x.c }))}</small>` : ''}</button>`).join('')}</div>` : ''; };

  // ---------- Escribir lo que se busca: sugerencias al momento ----------
  let ops = [], activa = -1;
  // Lo que se entiende de la frase, como cambios en los filtros («mates 3º ESO en Chamberí por menos de 20»)
  const entender = txt => cambioDe(IA.interpretar(txt));
  function cambioDe(n) {
    const c = {}, t = [];
    const as = [...new Set(n.asig)].filter(a => D.asig(a)).slice(0, MAX_ASIG);
    if (as.length) { c.asigs = as; t.push(as.map(a => D.asig(a).nombre).join(' y ')); }
    if (n.nivel) { c.nivel = n.nivel; t.push(n.nivel); }
    if (n.zona && D.zona(n.zona)) { c.zona = n.zona; c.ciudad = D.zona(n.zona).ciudad; t.push(D.lugar(n.zona)); }
    if (n.precioMax && n.precioMax < TOPE) { c.precio = Math.max(10, n.precioMax); t.push(`hasta ${c.precio} €`); }
    if (n.modo) { c.modo = n.modo; t.push(n.modo === 'online' ? 'online' : 'en persona'); }
    if (n.dias && n.dias.length) { c.dias = Object.keys(DIA).filter(d => n.dias.includes(d)); if (c.dias.length) t.push(c.dias.map(d => DIA[d]).join(', ')); }
    if (n.franja) { c.horas = [n.franja[0]]; if (HORA[c.horas[0]]) t.push(HORA[c.horas[0]][0].toLowerCase()); else delete c.horas; }
    if (n.grupo) { c.grupos = true; t.push('en grupo'); }
    return { cambio: c, t };
  }
  const aplicar = c => { Object.assign(f, { texto: '' }, c); if ('zona' in c || 'ciudad' in c) f.ids = null; if (c.zona) U.recordarZona(c.zona); if (dlg.open) dlg.close(); pintar('zona' in c || 'ciudad' in c); if (op.ver) op.ver(); };
  function buscar(txt) {
    const { cambio, t } = entender(txt);
    // Si no son filtros (un nombre, un tema, «PAU»…), se busca ese texto en los perfiles
    aplicar(t.length ? cambio : { texto: txt });
  }
  const empiezaPor = (s, n) => normal(s).startsWith(n) || normal(s).split(/[\s-]+/).some(w => w.startsWith(n));
  function sugerir(q) {
    const n = normal(q).trim(); if (n.length < 2) return cerrarSug();
    const empieza = s => empiezaPor(s, n), l = [], { cambio, t } = entender(q);
    if (t.length > 1) l.push({ ico: U.icono('buscar'), t: t.join(' · '), n: cuantos({ texto: '', ...cambio }), c: cambio });
    // El barrio a medio escribir («mates 3º eso cham») también cuenta
    const pal = n.split(/\s+/), ult = pal[pal.length - 1], zm = t.length && !cambio.zona && pal.length > 1 && ult.length > 2 && !D.ASIG.some(a => empiezaPor(a.nombre, ult)) && (f.ciudad ? D.zonasDe(f.ciudad) : D.ZONAS).find(z => empiezaPor(z.nombre, ult));
    if (zm) l.unshift({ ico: U.icono('buscar'), t: [...t, D.lugar(zm.id)].join(' · '), n: cuantos({ texto: '', ...cambio, zona: zm.id }), c: { ...cambio, zona: zm.id, ciudad: zm.ciudad } });
    const as = D.ASIG.filter(a => empieza(a.nombre) || (t.length === 1 && cambio.asigs && cambio.asigs.includes(a.id)));
    as.forEach(a => l.push({ ico: `<svg style="color:${esc(a.c)}"${U.iconoAsig(a.id).slice(4)}`, t: a.nombre, n: cuantos({ texto: '', asigs: [a.id] }), c: { asigs: [a.id] } }));
    D.NIVELES.filter(x => empieza(x) || (t.length === 1 && cambio.nivel === x)).forEach(x => l.push({ ico: U.icono('clases'), t: x, n: cuantos({ texto: '', nivel: x }), c: { nivel: x } }));
    if (!op.lista) D.PROFES.filter(p => empieza(p.nombre)).slice(0, 4).forEach(p => l.push({ ico: U.cara(p), t: p.nombre, sub: p.asig.map(a => D.asig(a).nombre).join(', '), n: null, der: p.precio + ' €', ir: p.id, crudo: true }));
    const zs = D.CIUDADES.flatMap(c => [{ ...c, esCiudad: true }, ...D.zonasDe(c.id)]).filter(z => empieza(z.nombre)).sort((a, b) => (b.ciudad === f.ciudad) - (a.ciudad === f.ciudad) || !!b.esCiudad - !!a.esCiudad);
    zs.slice(0, 4).forEach(z => { const c = z.esCiudad ? { zona: '', ciudad: z.id } : { zona: z.id, ciudad: z.ciudad }; l.push({ ico: U.icono('pin'), t: z.nombre, sub: z.esCiudad ? 'Ciudad' : D.ciudad(z.ciudad).nombre, n: cuantos({ texto: '', ...c }), c }); });
    if (!l.length) l.push({ ico: U.icono('buscar'), t: `Buscar «${q.trim()}»`, sub: 'En nombres, temas y presentaciones', n: cuantos({ texto: q.trim() }), c: { texto: q.trim() } });
    ops = l.slice(0, 9); activa = -1;
    const s = $('#sugiere'), i = $('#textoIA'); s.innerHTML = ops.map((o, n) => `<li role="option" id="sg${n}" data-i="${n}" aria-selected="false">${o.ico}<span class="sg-t">${o.crudo ? o.t : esc(o.t)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span><span class="sg-n">${o.der || profes(o.n)}</span></li>`).join('');
    s.hidden = false; $('#queAsigs').hidden = $('#pieVivo').hidden = true; zona().scrollTop = 0; bordes(); i.setAttribute('aria-expanded', 'true'); i.removeAttribute('aria-activedescendant');
  }
  function cerrarSug() { ops = []; activa = -1; const s = $('#sugiere'), i = $('#textoIA'); if (!s) return; s.hidden = true; $('#queAsigs').hidden = $('#pieVivo').hidden = false; bordes(); i.setAttribute('aria-expanded', 'false'); i.removeAttribute('aria-activedescendant'); }
  const elegirSug = o => { if (o.ir) { dlg.close(); op.profe(o.ir); } else aplicar(o.c); };

  // ---------- Tarjeta del profe ----------
  // Sus próximas horas libres: desde hoy o, antes de abrir, desde el primer día con reservas (las mismas que enseña su ficha).
  // Las fechas de la semana se calculan una vez por huso y valen para todos los profes.
  const inicio = new Date(LANZA.puedeReservar() ? Date.now() : Math.max(+LANZA.ANTICIPADO, Date.now())), semanas = {};
  const semana = p => semanas[U.husoDe(p)] || (semanas[U.husoDe(p)] = U.semanaHuecos({ zona: p.zona, libre: D.DIAS.flatMap(d => Array.from({ length: 16 }, (_, i) => d + (i + 7))) }, inicio));
  function proximas(p, todas) {
    if (p.completo) return [];
    const suyas = new Set(p.libre || []), l = semana(p).map(d => d.horas.filter(h => h.libre && suyas.has(d.letra + h.h) && (todas || cuadra(d.letra + h.h))).map(h => ({ d, h }))).filter(x => x.length);
    // Una hora de cada día (así se ve cuándo puede); si no llegan a tres, más horas de esos días
    return [...l.map(x => x[0]), ...l.flatMap(x => x.slice(1))].slice(0, 3).sort((a, b) => a.h.fecha - b.h.fecha);
  }
  const enlaceDe = p => `profe.html?id=${p.id}${f.asigs.length ? '&asig=' + f.asigs.join(',') : ''}`;
  const diaMes = (d, tz) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'numeric', timeZone: tz });
  const vistos = new Set((() => { try { return JSON.parse(sessionStorage.getItem('vistos')) || []; } catch (e) { return []; } })());
  // motivo: en «Casi encajan», lo que no cumple. destaca: en qué gana a los demás de la lista
  function tarjeta(p, motivo, destaca) {
    const z = p.zona ? D.zona(p.zona) : null, fuera = z && f.ciudad && z.ciudad !== f.ciudad, ref = U.refKm(f.zona), km = z && !fuera && ref ? U.kmDeTi(ref, p.zona) : '';
    const donde = !z ? 'Online' : fuera ? `Online, desde ${D.ciudad(z.ciudad).nombre}` : `${D.lugar(p.zona, f.ciudad)}${km ? ' · ' + km : ''} · ${U.modoTxt(p.modo).toLowerCase()}`;
    const enlace = enlaceDe(p), nom = p.nombre.split(' ')[0], fav = U.favs().includes(p.id), pr = D.primera(p), tz = U.husoDe(p);
    const rapido = p.responde && (p.respondeMin != null ? p.respondeMin < 120 : /^(1 h|menos de una hora|una o dos horas)$/.test(p.responde));
    const hoy = diaMes(new Date(), tz), man = diaMes(new Date(Date.now() + 864e5), tz);
    const horas = proximas(p, !!motivo).map(({ d, h }) => { const x = diaMes(h.fecha, tz), dia = x === hoy ? 'hoy' : x === man ? 'mañana' : `${d.nombre} ${d.num}`;
      return `<a class="pf-h" href="${enlace}" data-id="${p.id}" data-h="${d.letra + h.h}" data-f="${+h.fecha}" aria-label="${dia} a las ${h.h}:00 con ${nom}"><small>${dia}</small><b>${h.h}:00</b></a>`; }).join('');
    // .pf-cab agrupa foto y nombre: en el móvil es la franja del color de su asignatura (movil.css); en el ordenador no se nota
    return `<article class="hoja tarjeta-profe compacta pf" data-id="${p.id}" style="--ca:${(D.asig((p.asig || [])[0]) || { c: '#0B6B4C' }).c}">${motivo ? `<p class="pf-casi">${esc(motivo)}</p>` : ''}
      <div class="pf-cab"><span class="tp-foto">${U.cara(p)}</span>
      <div class="tp-cuerpo">
        ${destaca ? `<p class="pf-dest">${destaca}</p>` : ''}<h2 class="tp-nombre"><a class="enlace-tarjeta" href="${enlace}">${p.nombre}</a><small class="pf-visto"${vistos.has(p.id) ? '' : ' hidden'}>Visto</small></h2>
        <p class="pf-linea">${p.nota && p.nResenas ? `<span><span class="estrellas" aria-hidden="true">★</span> <b>${U.coma(p.nota)}</b> <span class="suave">(${p.nResenas})</span></span>` : '<b>Nuevo</b>'}${p.ranking && f.zona === p.zona ? `<span class="oro" title="Entre los 3 mejor valorados de ${z.nombre} en los últimos 30 días">${U.icono('trofeo')}Nº ${p.ranking.puesto} del barrio</span>` : rapido ? `<span class="rapido">${U.icono('rayo')}Responde en ${p.responde}</span>` : ''}</p>
        <p class="tp-estudios">${p.estudios}</p>
      </div></div>
      <div class="pf-dcha"><p class="pf-precio">${p.precio} €<small>la hora</small></p>
        <button class="pf-fav" type="button" aria-label="Guardar a ${nom}" data-fav="${p.id}" aria-pressed="${fav}">${U.icoCorazon(fav)}</button></div>
      <ul class="pf-datos">${p.asig.map(a => D.asig(a)).filter(Boolean).map(a => `<li style="--c:${a.c}">${U.iconoAsig(a.id)}${esc(a.nombre)}</li>`).join('')}
        ${p.niveles && p.niveles.length ? `<li class="menos">${p.niveles.join(', ')}</li>` : ''}<li class="menos">${U.icono(z && !fuera ? 'pin' : 'portatil')}${donde}</li></ul>
      ${pr.tipo === 'gratis' || pr.tipo === 'descuento' ? `<p class="pf-promo">${U.icono('regalo')}${pr.tipo === 'gratis' ? 'Primera clase gratis' : `Primera clase, ${pr.pct} % menos`}</p>` : ''}
      <div class="pf-horas">${horas || (p.completo ? '<span class="sin">Sin huecos ahora</span>' : '')}<a class="boton" href="${enlace}" aria-label="Ver a ${nom} y sus horarios">Ver profe</a></div>
    </article>`;
  }
  // Pulsar una hora: se apunta y la ficha se abre con ella ya elegida
  document.addEventListener('click', e => {
    const h = e.target.closest('a[data-h][data-f]'); if (!h) return;
    try { localStorage.setItem('huecoPrevio', JSON.stringify({ id: h.dataset.id, hueco: h.dataset.h, f: +h.dataset.f, de: 'buscar' })); } catch (x) {}
  }, true);

  // ---------- La búsqueda, en una dirección ----------
  function direccion() {
    // Todo en la dirección: al volver de un perfil o al compartir el enlace, sale igual
    const qs = new URLSearchParams(); if (f.asigs.length) qs.set('asig', f.asigs.join(',')); if (f.zona) qs.set('zona', f.zona); else qs.set('ciudad', f.ciudad || 'todas'); if (f.modo) qs.set('modo', f.modo);
    if (f.nivel) qs.set('nivel', f.nivel); else if (perfil && perfil.nivel) qs.set('nivel', 'todos'); // si ha quitado el curso de su perfil, que no vuelva a salir
    if (f.precio < TOPE) qs.set('precio', f.precio); if (f.orden !== 'cerca') qs.set('orden', f.orden); if (f.dias.length) qs.set('dias', f.dias.join(',')); if (f.horas.length) qs.set('horas', f.horas.join(','));
    if (f.promo) qs.set('promo', '1'); if (f.grupos) qs.set('grupos', '1'); if (f.favs) qs.set('favs', '1'); if (f.texto) qs.set('q', f.texto);
    return 'buscar.html?' + qs;
  }
  // La misma dirección con otros filtros, sin tocar los puestos (las respuestas de «con tus palabras»)
  function direccionCon(n) { const a = { ...f }; Object.assign(f, VACIO, { ciudad: '' }, cambioDe(n).cambio); const d = direccion(); Object.assign(f, a); return d; }

  return { f, VACIO, TOPE, quitarTodo, DIA, HORA, ordenTxt, sitio, hayAlgo, FL, LUPA, juntar, quieto, esMovil, esc, profes, puesto, desde, lejos, cumple, cumpleTodo, enModo, conModo, cuantos, pintarCampos, pintarPie, ponerSitio, reanclar, buscar, apuntarBusqueda, semana, proximas, enlaceDe, vistos, tarjeta, direccion, direccionCon, moverDesde, dlg, sigueHtml };
};
