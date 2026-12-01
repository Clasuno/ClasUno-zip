/* Prelanzamiento: franja con la cuenta atrás, hoja «Apúntate» (lista de espera) y cifras.
   La fecha y las reglas están en LANZA (assets/supa.js). Lo carga comun.js en todas las páginas.
   Después de la apertura no pinta nada (salvo la hoja, por si alguien la abre). */
(() => {
  const L = window.LANZA, D = window.D, U = window.U;
  if (!L || !U) return;
  const pagina = location.pathname.split('/').pop() || 'index.html';
  const esc = U.esc;
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const poner = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const ses = () => U.sesion();
  const n = (x, uno, varios) => `${x} ${x === 1 ? uno : varios}`;

  // ---------- Hoja «Apúntate» ----------
  // Primero dos caminos: «Quiero dar clases» (va directo a crear el perfil) y «Busco profe» (un formulario corto).
  // Si se abre desde un sitio que ya dice quién eres (la ficha de un profe, «Soy familia», un grupo…), va directo al formulario.
  let dlg;
  const ICO_PROFE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5 12 5l9 4.5-9 4.5z"/><path d="M7 11.5V16c1.4 1.3 3.1 2 5 2s3.6-.7 5-2v-4.5M21 9.5V15"/></svg>';
  const ICO_FAMILIA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.5" cy="7.5" r="2.8"/><circle cx="16.5" cy="9" r="2.2"/><path d="M3.5 19c.4-3 2.4-5 5-5s4.6 2 5 5M13.5 19c.3-2.3 1.5-3.8 3-3.8s2.7 1.5 3 3.8"/></svg>';
  const FLECHA = '<svg class="lz-op-flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function abrirDlg() {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'dlg-lanza'; document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); }
    return dlg;
  }
  function apuntarme(o = {}) {
    abrirDlg();
    if (o.elegir && !o.tipo && !o.profe) return elegir(o);
    return formulario(o);
  }
  function elegir(o) {
    const altas = L.altasAbiertas();
    dlg.innerHTML = `<button class="dlg-cerrar" type="button" aria-label="Cerrar">×</button>
      <div class="dlg-cuerpo lz-elegir">
        <p class="kicker">Abrimos el ${esc(L.fecha)}</p>
        <h2>¿Qué buscas en ClasUno?</h2>
        <a class="lz-op profe" href="alta-profe.html"><span class="lz-op-ico">${ICO_PROFE}</span>
          <span><b>Quiero dar clases</b><small>${altas ? 'Crea tu perfil en 5 minutos. Si entras antes de abrir, eres <b>profe fundador</b>: 5 % de comisión hasta el 30 de junio.' : `Las altas abren el ${esc(L.altas)}. Si entras antes de abrir, eres <b>profe fundador</b>.`}</small></span>${FLECHA}</a>
        <button class="lz-op familia" type="button" data-familia><span class="lz-op-ico">${ICO_FAMILIA}</span>
          <span><b>Busco profe</b><small>Para mi hijo o para mí. Te avisamos y reservas antes que nadie, desde el ${esc(L.anticipadoCorto)}.</small></span>${FLECHA}</button>
      </div>`;
    dlg.querySelector('.dlg-cerrar').onclick = () => dlg.close();
    dlg.querySelector('[data-familia]').onclick = () => formulario(o);
    if (!dlg.open) dlg.showModal();
  }
  function formulario(o = {}) {
    const s = ses() || {};
    const yaEmail = leer('clasuno-apuntado');
    const hijo = (s.hijos || []).find(h => h && h.curso) || {};
    const profe = o.profe && D.profe(o.profe);
    const zonas = D.ZONAS.filter(z => z.id !== 'online').sort((a, b) => a.nombre.localeCompare(b.nombre));
    const asigSel = new Set(o.asig ? [o.asig] : profe ? profe.asig.slice(0, 1) : []);
    // Profes que llegan antes de que abran las altas: solo correo, barrio y lo que dan
    const esProfe = o.tipo === 'profe';
    const zonaIni = o.zona || s.zona || (profe && profe.zona) || '';
    dlg.innerHTML = `<button class="dlg-cerrar" type="button" aria-label="Cerrar">×</button>
      <form class="dlg-cuerpo lanza-form" novalidate>
        ${esProfe || ses() ? '' : `<a class="lz-tira-profe" href="alta-profe.html">${ICO_PROFE}<span>¿Das clases? <b>Crea tu perfil de profe fundador</b></span>${FLECHA}</a>`}
        <p class="kicker">${esProfe ? `Altas de profes: ${esc(L.altasCorto)}` : `Abrimos el ${esc(L.fecha)}`}</p>
        <h2>${esProfe ? 'Te avisamos en cuanto abran las altas.' : profe ? `Te avisamos para reservar con ${esc(profe.nombre.split(' ')[0])}.` : 'Te avisamos antes que a nadie.'}</h2>
        <p class="lz-sub-dlg">${esProfe ? `Abren el <b>${esc(L.altas)}</b>.` : L.abierto() ? 'Te escribimos cuando haya un profe así en tu barrio.' : `Reservas desde el <b>${esc(L.anticipadoCorto)}</b>, tres días antes que el resto. La primera clase es a prueba.`}</p>
        ${esProfe ? '<input type="hidden" name="tipo" value="profe">' : `<div class="lz-seg" role="radiogroup" aria-label="Para quién es">
          ${[['familia', 'Para mi hijo o hija'], ['alumno', 'Para mí'], ['kids', 'Primaria (Kids)']].map(([v, t]) => `<label><input type="radio" name="tipo" value="${v}" ${(s.rol === 'alumno' ? v === 'alumno' : (o.tipo || 'familia') === v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}
        </div>`}
        <label class="campo"><span>Tu correo</span><input class="entrada" type="email" name="email" autocomplete="email" inputmode="email" required value="${esc(s.email || yaEmail || '')}" placeholder="nombre@correo.com"></label>
        <div class="lanza-2">
          <label class="campo"><span>Barrio</span><select class="entrada" name="zona" data-nativo><option value="">Elige tu zona</option>${zonas.map(z => `<option value="${z.id}" ${zonaIni === z.id ? 'selected' : ''}>${esc(z.nombre)}</option>`).join('')}<option value="online">Me vale online</option></select></label>
          ${esProfe ? '' : `<label class="campo"><span>Curso</span><select class="entrada" name="curso" data-nativo><option value="">Elige el curso</option>${U.CURSOS.map(c => `<option ${hijo.curso === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`}
        </div>
        <details class="lz-mas" ${asigSel.size ? 'open' : ''}><summary>${esProfe ? 'Qué das' : 'Asignaturas'} <small>(opcional)</small></summary>
          <div class="lanza-asig">${D.ASIG.map(a => `<button type="button" class="placa-calle" style="--c:${a.c}" data-a="${a.id}" aria-pressed="${asigSel.has(a.id)}">${esc(a.nombre)}</button>`).join('')}</div></details>
        <label class="lz-acepto"><input type="checkbox" name="acepto" required><span class="lz-casilla" aria-hidden="true"></span><span>Acepto que ClasUno me escriba para avisarme. <a href="legal.html#privacidad" target="_blank">Privacidad</a> · me puedo borrar cuando quiera.</span></label>
        <p class="error" role="alert"></p>
        <button class="boton lz-enviar" type="submit">${esProfe ? 'Avisadme' : 'Apuntarme'}</button>
      </form>`;
    const f = dlg.querySelector('form'), err = f.querySelector('.error');
    dlg.querySelector('.dlg-cerrar').onclick = () => dlg.close();
    f.querySelector('.lanza-asig').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); on ? asigSel.add(b.dataset.a) : asigSel.delete(b.dataset.a); };
    f.onsubmit = async e => {
      e.preventDefault(); err.textContent = '';
      const email = f.email.value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'Escribe un correo válido.'; f.email.focus(); return; }
      if (!f.acepto.checked) { err.textContent = 'Marca la casilla para que podamos escribirte.'; return; }
      if (!window.SUPA) { err.textContent = 'No hay conexión con el servidor. Inténtalo en un rato.'; return; }
      const btn = f.querySelector('[type=submit]'), txt = btn.textContent; btn.disabled = true; btn.textContent = 'Un momento…';
      try {
        await SUPA.apuntarme({ email, nombre: s.nombre || '', tipo: f.tipo.value, zona: f.zona.value === 'online' ? 'Online' : f.zona.value ? SUPA.nombreZonaBD(f.zona.value) : null,
          curso: f.curso ? f.curso.value : null, asignaturas: [...asigSel].map(id => D.asig(id).nombre), profe: profe && profe.real ? profe.id : null, origen: o.origen || pagina });
      } catch (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = txt; return; }
      const zonaTxt = f.zona.value && f.zona.value !== 'online' ? D.zona(f.zona.value).nombre : '';
      if (esProfe) {
        dlg.querySelector('.dlg-cuerpo').outerHTML = `<div class="dlg-cuerpo lanza-hecho"><div class="sello-ok">✓</div><h2>¡Hecho!</h2>
          <p style="margin-top:10px">Te escribimos a <b>${esc(email)}</b> cuando abran las altas, el ${esc(L.altas)}. Crear el perfil te llevará 5 minutos.</p>
          <p style="margin-top:20px"><button class="boton sec" type="button" data-compartir>Pasárselo a otro profe</button></p></div>`;
        dlg.querySelector('[data-compartir]').onclick = () => compartir('profe');
        return;
      }
      poner('clasuno-apuntado', email);
      dlg.querySelector('.dlg-cuerpo').outerHTML = `<div class="dlg-cuerpo lanza-hecho">
        <div class="sello-ok">✓</div>
        <h2>¡Apuntado!</h2>
        <p style="margin-top:10px">Te escribiremos a <b>${esc(email)}</b> antes del ${esc(L.anticipadoCorto)} para que reserves antes que nadie${zonaTxt ? ` con profes de ${esc(zonaTxt)}` : ''}.</p>
        <ol class="lanza-pasos">
          ${ses() ? '' : '<li><b>Crea tu cuenta ya</b> (un minuto): el día que abramos solo tendrás que elegir hueco.</li>'}
          <li><b>Mientras tanto, gratis:</b> el <a href="deberes.html">corrector de deberes</a> y el plan de estudio para los exámenes.</li>
          <li><b>Pásaselo a otra familia</b> del cole: en grupo de estudio (2–4 del mismo curso) sale hasta un 50 % más barato.</li>
        </ol>
        <p style="margin-top:20px;display:flex;gap:10px;flex-wrap:wrap">${ses() ? '' : '<a class="boton" href="entrar.html?alta=familia">Crear mi cuenta</a>'}
          <button class="boton sec" type="button" data-compartir>Pasárselo a otra familia</button></p>
      </div>`;
      dlg.querySelector('[data-compartir]').onclick = () => compartir('familia');
      pintarFranja();
    };
    if (!dlg.open) dlg.showModal();
    if (!f.email.value) setTimeout(() => f.email.focus(), 30);
  }

  // Compartir: invitar a otra familia o a otro profe (con el código de quien invita)
  async function compartir(para) {
    const s = ses();
    if (para === 'profe') poner('clasuno-invito-profe', '1');
    const ref = s && s.id ? '?ref=' + String(s.id).slice(0, 8) : '';
    const url = urlWeb((para === 'profe' ? 'dar-clases.html' : 'lanzamiento.html') + ref);
    const texto = para === 'profe'
      ? `Me he apuntado como profe en ClasUno, clases particulares en tu barrio en Madrid. Abren el ${L.fechaCorta} y los que entran antes son profes fundadores (comisión mínima los primeros meses). Te dejo el enlace:`
      : `Mira esto: ClasUno, profes comprobados en tu barrio y la primera clase a prueba. Abren el ${L.fechaCorta}; si te apuntas, te avisan antes:`;
    try { if (navigator.share) { await navigator.share({ title: 'ClasUno', text: texto, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(texto + ' ' + url); U.tostada('Enlace copiado: pégalo en WhatsApp'); }
    catch (e) { open('https://wa.me/?text=' + encodeURIComponent(texto + ' ' + url), '_blank'); }
  }

  // ---------- Cuenta atrás ----------
  function cuentaAtras(nodo) {
    if (!nodo) return;
    const pintar = () => {
      const ms = Math.max(0, L.APERTURA - Date.now());
      const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
      nodo.innerHTML = [[d, 'días'], [h, 'horas'], [m, 'min'], [s, 'seg']].map(([v, t]) => `<div><b>${String(v).padStart(2, '0')}</b><span>${t}</span></div>`).join('');
    };
    pintar(); setInterval(pintar, 1000);
  }

  // ---------- Cifras (si ya están el SQL 9 y hay números que enseñar) ----------
  async function cifras() {
    const nodos = document.querySelectorAll('[data-cifra]');
    if (!nodos.length || !window.SUPA) return;
    const c = await SUPA.cifras();
    nodos.forEach(x => {
      const v = c && Number(c[x.dataset.cifra]);
      const min = Number(x.dataset.minimo || 10);
      const caja = x.closest('[data-cifras]') || x;
      if (!v || v < min) { x.closest('.cifra-lz') && (x.closest('.cifra-lz').hidden = true); return; }
      caja.hidden = false; U.contar ? U.contar(x, v, 900) : (x.textContent = v);
    });
  }

  // ---------- Franja de arriba ----------
  const SIN_FRANJA = ['lanzamiento.html', 'admin.html', 'panel.html', 'alta-profe.html', 'sin-conexion.html', 'vista-app.html', 'confirmar.html'];
  let franja;
  function pintarFranja() {
    if (L.abierto() || SIN_FRANJA.includes(pagina)) { if (franja) franja.remove(); return; }
    try { if (sessionStorage.getItem('franja-fuera')) return; } catch (e) {}
    const s = ses(), dias = L.dias();
    const cuando = dias <= 1 ? (dias === 1 ? 'mañana' : 'hoy') : `en ${dias} días`;
    // Altas de profes: «mañana a las 12:00» o «el 2 de diciembre a las 12:00»
    const hoyM = new Date(); hoyM.setHours(0, 0, 0, 0);
    const diasAltas = Math.round((new Date(L.ALTA_PROFES).setHours(0, 0, 0, 0) - hoyM) / 864e5);
    const altasTxt = diasAltas === 0 ? `hoy a las ${L.horaAltas}` : diasAltas === 1 ? `mañana a las ${L.horaAltas}` : `el ${esc(L.altasCorto)}`;
    const flecha = '<span aria-hidden="true">→</span>';
    // En el móvil la fecha va corta («6 ene») para que quepa entera
    const fechaLz = `<span class="lz-fl">el ${esc(L.fechaCorta)}</span><span class="lz-fc">el ${esc(L.APERTURA.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', ''))}</span>`;
    let msg, acciones;
    if (s && s.rol === 'profe') {
      msg = `<b>Abrimos ${cuando}</b><span class="lz-largo"> · deja tu perfil al 100 % para salir el primer día</span>`;
      acciones = `<a class="lz-boton" href="panel.html?rol=profe">Mi lista ${flecha}</a>`;
    } else if (s) {
      msg = `<b>Abrimos ${fechaLz}</b><span class="lz-largo"> · tu cuenta está lista: reservas desde el ${esc(L.anticipadoCorto)}, antes que nadie</span>`;
      acciones = `<a class="lz-boton" href="lanzamiento.html">Qué pasa ahora ${flecha}</a>`;
    } else {
      const apuntado = leer('clasuno-apuntado');
      msg = `<b>Abrimos ${fechaLz}</b><span class="lz-largo"> · ${L.altasAbiertas() ? 'los profes ya se están dando de alta' : `altas de profes ${altasTxt}`}</span>`;
      acciones = `<a class="lz-boton" href="alta-profe.html">Soy profe ${flecha}</a>${apuntado ? '<a class="lz-boton lz-sec" href="lanzamiento.html">✓ En la lista</a>' : '<button class="lz-boton lz-sec" type="button" data-apuntarme data-elegir data-origen="franja">Avisadme</button>'}`;
    }
    if (!franja) {
      franja = document.createElement('div'); franja.className = 'franja-lz'; franja.setAttribute('role', 'region'); franja.setAttribute('aria-label', 'Lanzamiento');
      const cab = document.querySelector('.cab'); cab ? cab.before(franja) : document.body.prepend(franja);
    }
    franja.innerHTML = `<div class="envoltura"><a class="lz-txt" href="lanzamiento.html"><span class="lz-pill">Lanzamiento</span><span class="lz-msg">${msg}</span>${dias > 1 ? `<span class="lz-dias">${dias} días</span>` : ''}</a>
      <span class="lz-acc">${acciones}</span><button class="lz-cerrar" type="button" aria-label="Ocultar el aviso">×</button></div>`;
    franja.querySelector('.lz-cerrar').onclick = () => { try { sessionStorage.setItem('franja-fuera', '1'); } catch (e) {} franja.remove(); franja = null; };
  }

  // ---------- Antes de abrir: «Escribir a…» y reservar llevan a la hoja ----------
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-apuntarme]');
    if (a) { e.preventDefault(); apuntarme({ elegir: 'elegir' in a.dataset, tipo: a.dataset.tipo || undefined, profe: a.dataset.profe, asig: a.dataset.asig || undefined, zona: a.dataset.zona || undefined, origen: a.dataset.origen }); return; }
    const c = e.target.closest('[data-compartir-lz]');
    if (c) { e.preventDefault(); compartir(c.dataset.compartirLz); return; }
    const chat = e.target.closest('a[href*="chat="]');
    if (chat && !L.puedeReservar() && !(ses() && ses().rol === 'profe')) {
      e.preventDefault();
      const id = new URL(chat.href, location.href).searchParams.get('chat');
      U.tostada(`Podrás escribir a los profes desde el ${L.fechaCorta}`);
      apuntarme({ profe: id, origen: pagina + ' · escribir' });
    }
  }, true);

  window.LANZA_UI = { apuntarme, compartir, cuentaAtras, cifras, pintarFranja };
  dispatchEvent(new Event('lanza-ui'));
  pintarFranja();
  // Bloque de la portada: solo antes de abrir
  const portada = document.getElementById('lzPortada');
  if (portada && Date.now() < L.APERTURA) { portada.hidden = false; const t = document.getElementById('lzPortadaTit'); if (t) t.textContent = `Abrimos el ${L.fecha}.`; }
  cifras();
  document.querySelectorAll('[data-cuenta-atras]').forEach(cuentaAtras);
})();
