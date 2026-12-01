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

  // ---------- Hoja «Apúntate» (familias y alumnos) ----------
  let dlg;
  function apuntarme(o = {}) {
    const s = ses() || {};
    const yaEmail = leer('clasuno-apuntado');
    const hijo = (s.hijos || []).find(h => h && h.curso) || {};
    const profe = o.profe && D.profe(o.profe);
    if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'dlg-lanza'; document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); }
    const zonas = D.ZONAS.filter(z => z.id !== 'online');
    const asigSel = new Set(o.asig ? [o.asig] : profe ? profe.asig.slice(0, 1) : []);
    // Profes que llegan antes de que abran las altas: solo correo, barrio y lo que dan
    const esProfe = o.tipo === 'profe';
    dlg.innerHTML = `<button class="dlg-cerrar" type="button" aria-label="Cerrar">×</button>
      <form class="dlg-cuerpo lanza-form" novalidate>
        <p class="kicker">${esProfe ? `Altas de profes: ${esc(L.altasCorto)}` : `Abrimos el ${esc(L.fecha)}`}</p>
        <h2>${esProfe ? 'Te avisamos en cuanto abran las altas.' : profe ? `Te avisamos para reservar con ${esc(profe.nombre.split(' ')[0])}.` : 'Te avisamos antes que a nadie.'}</h2>
        <p class="suave" style="margin-top:8px">${esProfe ? `Las altas de profes abren el <b>${esc(L.altas)}</b>. Los que estén publicados el ${esc(L.fecha)} serán profes fundadores.`
          : L.abierto() ? 'Déjanos tu correo y te contamos cuando haya profes de lo que buscas en tu barrio.'
          : `Las familias apuntadas pueden reservar desde el <b>${esc(L.anticipado)}</b>, tres días antes de abrir a todo el mundo. La primera clase es a prueba: si no encaja, no la pagas.`}</p>
        ${esProfe ? '<input type="hidden" name="tipo" value="profe">' : `<div class="segmentado-lz" role="radiogroup" aria-label="¿Quién eres?">
          ${[['familia', 'Madre, padre o tutor'], ['alumno', 'Alumno adulto'], ['kids', 'Kids (Primaria)']].map(([v, t], i) => `<label><input type="radio" name="tipo" value="${v}" ${(s.rol === 'alumno' ? v === 'alumno' : (o.tipo || 'familia') === v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}
        </div>`}
        <label class="campo"><span>Correo</span><input type="email" name="email" autocomplete="email" required value="${esc(s.email || yaEmail || '')}" placeholder="tucorreo@ejemplo.com"></label>
        <label class="campo"><span>Nombre <small class="suave">(opcional)</small></span><input name="nombre" autocomplete="given-name" maxlength="80" value="${esc(s.nombre || '')}"></label>
        <div class="lanza-2">
          <label class="campo"><span>Barrio</span><select name="zona" data-nativo><option value="">Elige…</option>${zonas.map(z => `<option value="${z.id}" ${(o.zona || s.zona || (profe && profe.zona)) === z.id ? 'selected' : ''}>${esc(z.nombre)}</option>`).join('')}<option value="online">Me vale online</option></select></label>
          ${esProfe ? '' : `<label class="campo"><span>Curso</span><select name="curso" data-nativo><option value="">Elige…</option>${U.CURSOS.map(c => `<option ${hijo.curso === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`}
        </div>
        <p class="lanza-et">${esProfe ? '¿Qué das?' : '¿Qué asignaturas?'} <small class="suave">(las que quieras)</small></p>
        <div class="lanza-asig">${D.ASIG.map(a => `<button type="button" class="placa-calle" style="--c:${a.c}" data-a="${a.id}" aria-pressed="${asigSel.has(a.id)}">${esc(a.nombre)}</button>`).join('')}</div>
        <label class="lanza-ok"><input type="checkbox" name="acepto" required> <span>Quiero que ClasUno me escriba para avisarme de la apertura. He leído la <a href="legal.html#privacidad" target="_blank">política de privacidad</a>. Me puedo borrar cuando quiera.</span></label>
        <p class="error" role="alert"></p>
        <button class="boton" type="submit" style="width:100%">Apuntarme</button>
        ${esProfe ? '' : '<p class="suave" style="font-size:13px;margin-top:12px;text-align:center">¿Eres profe? <a href="alta-profe.html">Crea tu perfil de profe fundador</a>.</p>'}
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
      const btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Apuntando…';
      try {
        await SUPA.apuntarme({ email, nombre: f.nombre.value.trim(), tipo: f.tipo.value, zona: f.zona.value === 'online' ? 'Online' : f.zona.value ? SUPA.nombreZonaBD(f.zona.value) : null,
          curso: f.curso ? f.curso.value : null, asignaturas: [...asigSel].map(id => D.asig(id).nombre), profe: profe && profe.real ? profe.id : null, origen: o.origen || pagina });
      } catch (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = 'Apuntarme'; return; }
      const zonaTxt = f.zona.value && f.zona.value !== 'online' ? D.zona(f.zona.value).nombre : '';
      if (esProfe) {
        dlg.querySelector('.dlg-cuerpo').outerHTML = `<div class="dlg-cuerpo lanza-hecho"><div class="sello-ok">✓</div><h2>¡Hecho!</h2>
          <p style="margin-top:10px">Te escribimos a <b>${esc(email)}</b> cuando abran las altas, el ${esc(L.altas)}. Ese mismo día puedes crear tu perfil en 10 minutos.</p>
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
          <li><b>Pásaselo a otra familia</b> del cole: si os juntáis 2–4 del mismo curso, el grupo de estudio sale hasta un 50 % más barato.</li>
        </ol>
        <p style="margin-top:20px;display:flex;gap:10px;flex-wrap:wrap">${ses() ? '' : '<a class="boton" href="entrar.html?alta=familia">Crear mi cuenta</a>'}
          <button class="boton sec" type="button" data-compartir>Pasárselo a otra familia</button></p>
      </div>`;
      dlg.querySelector('[data-compartir]').onclick = () => compartir('familia');
      pintarFranja();
    };
    dlg.showModal();
    if (!f.email.value) f.email.focus();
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
  const SIN_FRANJA = ['lanzamiento.html', 'admin.html', 'panel.html', 'alta-profe.html', 'sin-conexion.html', 'vista-app.html'];
  let franja;
  function pintarFranja() {
    if (L.abierto() || SIN_FRANJA.includes(pagina)) { if (franja) franja.remove(); return; }
    try { if (sessionStorage.getItem('franja-fuera')) return; } catch (e) {}
    const s = ses(), dias = L.dias();
    const cuando = dias <= 1 ? (dias === 1 ? 'mañana' : 'hoy') : `en ${dias} días`;
    let txt, acciones;
    if (s && s.rol === 'profe') {
      txt = `<b>Abrimos ${cuando}</b> <span class="lz-sep">·</span> <span class="lz-largo">Deja tu perfil al 100 % para salir el primer día.</span>`;
      acciones = '<a class="lz-boton" href="panel.html?rol=profe">Mi checklist →</a>';
    } else if (s) {
      txt = `<b>Abrimos el ${esc(L.fechaCorta)}</b> <span class="lz-sep">·</span> <span class="lz-largo">Tu cuenta está lista: reservas antes que nadie desde el ${esc(L.anticipadoCorto)}.</span>`;
      acciones = '<a class="lz-boton" href="lanzamiento.html">Qué pasa ahora →</a>';
    } else {
      const apuntado = leer('clasuno-apuntado');
      txt = `<b>Abrimos el ${esc(L.fecha)}</b> <span class="lz-sep">·</span> <span class="lz-largo">${dias > 1 ? `Faltan ${dias} días.` : ''} ${L.altasAbiertas() ? 'Los profes ya se están dando de alta.' : `Altas de profes: ${esc(L.altasCorto)}.`}</span>`;
      acciones = `<a class="lz-boton lz-sec" href="alta-profe.html">Soy profe</a>${apuntado ? '<a class="lz-boton" href="lanzamiento.html">✓ Estás en la lista</a>' : '<button class="lz-boton" type="button" data-apuntarme>Avisadme</button>'}`;
    }
    if (!franja) {
      franja = document.createElement('div'); franja.className = 'franja-lz'; franja.setAttribute('role', 'region'); franja.setAttribute('aria-label', 'Lanzamiento');
      const cab = document.querySelector('.cab'); cab ? cab.before(franja) : document.body.prepend(franja);
    }
    franja.innerHTML = `<div class="envoltura"><a class="lz-txt" href="lanzamiento.html"><i class="lz-punto" aria-hidden="true"></i>${txt}</a><span class="lz-acc">${acciones}</span>
      <button class="lz-cerrar" type="button" aria-label="Ocultar el aviso">×</button></div>`;
    franja.querySelector('.lz-cerrar').onclick = () => { try { sessionStorage.setItem('franja-fuera', '1'); } catch (e) {} franja.remove(); franja = null; };
  }

  // ---------- Antes de abrir: «Escribir a…» y reservar llevan a la hoja ----------
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-apuntarme]');
    if (a) { e.preventDefault(); apuntarme({ tipo: a.dataset.tipo || undefined, profe: a.dataset.profe, asig: a.dataset.asig || undefined, zona: a.dataset.zona || undefined, origen: a.dataset.origen }); return; }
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
