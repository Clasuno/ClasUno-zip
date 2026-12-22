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
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Estilo propio: cuenta atrás de tablillas, franja negra y la hoja «Apúntate» ----------
  // Va aquí (y no en estilo.css) porque estas piezas solo existen cuando este archivo las pinta, en cualquier página.
  if (!document.getElementById('lz-estilo')) {
    const st = document.createElement('style'); st.id = 'lz-estilo';
    st.textContent = `
.lz-cuenta.lz-flip{gap:10px}
.lz-flip>div{position:relative;overflow:hidden;min-width:88px;padding:14px 12px 12px;border-radius:16px;text-align:center;
  background:linear-gradient(180deg,var(--hoja-2),var(--hoja));border:1px solid var(--linea);box-shadow:var(--filo),0 24px 40px -26px rgba(0,0,0,.9)}
:root:not([data-theme="dark"]) .lz-flip>div{box-shadow:var(--sombra)}
.lz-flip>div>b{position:relative;display:flex;justify-content:center;perspective:420px;font-size:clamp(36px,5vw,58px);font-weight:600;letter-spacing:-.04em;line-height:1.08;font-variant-numeric:tabular-nums;color:var(--tinta)}
.lz-flip>div>b::after{content:"";position:absolute;left:-14px;right:-14px;top:50%;height:1px;background:color-mix(in srgb,var(--papel) 70%,transparent);box-shadow:0 1px 0 color-mix(in srgb,var(--tinta) 6%,transparent)}
.lz-flip>div>span[aria-hidden]{display:block;margin-top:2px;font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--tinta-2)}
.lz-flip .lz-dig{display:inline-grid;width:.62em;font-size:inherit;color:inherit;overflow:hidden;margin:0}
.lz-flip .lz-dig>i{grid-area:1/1;font-style:normal;display:block;backface-visibility:hidden;transform-origin:50% 50%}
.lz-flip .lz-dig>i.entra{animation:lzEntra .5s var(--sal) both;animation-delay:var(--d,0s)}
.lz-flip .lz-dig>i.sale{animation:lzSale .42s var(--suave) both}
.lz-flip>div:nth-child(4)::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--butano);box-shadow:0 0 10px var(--brillo);transform-origin:0 50%;transform:scaleX(0)}
.lz-flip.tic>div:nth-child(4)::after{animation:lzTic 1s linear infinite}
@keyframes lzEntra{from{transform:translateY(-75%) rotateX(80deg);opacity:0;filter:blur(3px)}}
@keyframes lzSale{to{transform:translateY(75%) rotateX(-80deg);opacity:0;filter:blur(3px)}}
@keyframes lzTic{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media (max-width:560px){.lz-cuenta.lz-flip{gap:8px;flex-wrap:nowrap}.lz-flip>div{min-width:0;flex:1;padding:12px 4px 10px;border-radius:14px}.lz-flip>div>b{font-size:34px}.lz-flip>div>span[aria-hidden]{font-size:10px}}

.franja-lz{background:#000;overflow:hidden}
.franja-lz::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;pointer-events:none;opacity:.9;
  background:linear-gradient(90deg,transparent,#3DD598,transparent) no-repeat;background-size:30% 100%;animation:lzBarrido 7s var(--suave) infinite}
@keyframes lzBarrido{from{background-position:-50% 0}to{background-position:150% 0}}
.franja-lz .lz-txt .punto-vivo{flex:none;width:7px;height:7px;background:#3DD598;box-shadow:none;animation:none}
.franja-lz .lz-dias{font-family:var(--mono);font-weight:500;letter-spacing:-.02em;border:1px solid rgba(255,255,255,.1)}
.franja-lz .envoltura>*{animation:lzFranja .7s var(--sal) both}
.franja-lz .lz-acc{animation-delay:.12s}
.franja-lz .lz-boton span{display:inline-block;transition:transform .25s var(--sal)}
.franja-lz .lz-boton:hover span{transform:translateX(3px)}
@keyframes lzFranja{from{opacity:0;transform:translateY(-6px)}}
.franja-lz .lz-cerrar{animation:none}
@media (max-width:760px){.franja-lz .lz-cerrar{min-width:44px;min-height:44px;margin-block:-8px}}

.dlg-lanza .lz-elegir>*,.dlg-lanza .lanza-form>*,.dlg-lanza .lanza-hecho>:not(.sello-ok){animation:lzSube .6s var(--sal) both}
.dlg-lanza .dlg-cuerpo>:nth-child(2){animation-delay:.04s}.dlg-lanza .dlg-cuerpo>:nth-child(3){animation-delay:.08s}
.dlg-lanza .dlg-cuerpo>:nth-child(4){animation-delay:.13s}.dlg-lanza .dlg-cuerpo>:nth-child(5){animation-delay:.18s}
.dlg-lanza .dlg-cuerpo>:nth-child(6){animation-delay:.22s}.dlg-lanza .dlg-cuerpo>:nth-child(n+7){animation-delay:.26s}
@keyframes lzSube{from{opacity:0;transform:translateY(14px)}}
.lz-op{position:relative}
.lz-op .lz-op-flecha{transition:transform .3s var(--sal),stroke .2s}
.lz-op:hover .lz-op-flecha{transform:translateX(4px);stroke:var(--tinta)}
.lz-op .lz-op-ico{transition:transform .35s var(--rebote)}
.lz-op:hover .lz-op-ico{transform:scale(1.06) rotate(-4deg)}
.lz-op.profe{box-shadow:0 0 0 1px color-mix(in srgb,var(--butano) 25%,transparent),0 18px 40px -24px var(--brillo)}
.lz-seg span{transition:background .25s var(--sal),color .2s,box-shadow .25s,transform .2s var(--sal)}
.lz-seg span:active{transform:scale(.96)}
.lanza-form .placa-calle{transition:background .2s,border-color .2s,color .2s,transform .25s var(--rebote)}
.lanza-form .placa-calle[aria-pressed="true"]{transform:scale(1.04)}
.lz-casilla{transition:background .2s,border-color .2s,transform .3s var(--rebote)}
.lz-acepto input:checked+.lz-casilla{transform:scale(1.08)}
.lanza-form .error:not(:empty){margin-top:10px}
.lanza-form .error.lz-sacude{animation:lzSacude .42s var(--suave)}
@keyframes lzSacude{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.lz-gira{display:inline-block;width:16px;height:16px;border-radius:50%;border:2px solid color-mix(in srgb,currentColor 30%,transparent);border-top-color:currentColor;animation:corrGira .8s linear infinite}
.lanza-hecho .sello-ok{position:relative;color:var(--butano-t);background:var(--ok);animation:lzSello .7s var(--rebote) both}
.lanza-hecho .sello-ok svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}
.lanza-hecho .sello-ok path{stroke-dasharray:30;stroke-dashoffset:30;animation:lzTraza .45s .35s var(--sal) forwards}
.lanza-hecho .sello-ok::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid var(--ok);opacity:0;animation:lzOnda 1.1s .25s var(--sal)}
.lanza-hecho .lanza-pasos li::marker{color:var(--butano);font-weight:700}
@keyframes lzSello{from{transform:scale(0) rotate(-35deg)}}
@keyframes lzTraza{to{stroke-dashoffset:0}}
@keyframes lzOnda{from{transform:scale(1);opacity:.9}to{transform:scale(2.3);opacity:0}}
@media (prefers-reduced-motion:reduce){.lanza-hecho .sello-ok path{stroke-dashoffset:0}.lz-flip .lz-dig>i.sale{display:none}}
`;
    document.head.append(st);
  }
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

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
        <a class="lz-op profe borde-vivo" href="alta-profe.html"><span class="lz-op-ico">${ICO_PROFE}</span>
          <span><b>Quiero dar clases</b><small>${altas ? 'Crea tu perfil en 5 minutos. Si entras antes de abrir, eres <b>profe fundador</b>: la comisión más baja hasta el 30 de junio.' : `Las altas abren el ${esc(L.altas)}. Si entras antes de abrir, eres <b>profe fundador</b>.`}</small></span>${FLECHA}</a>
        <button class="lz-op familia" type="button" data-familia><span class="lz-op-ico">${ICO_FAMILIA}</span>
          <span><b>Busco profe</b><small>Para mi hijo o para mí. Te avisamos y, con tu cuenta creada, reservas antes que nadie desde el ${esc(L.anticipadoCorto)}.</small></span>${FLECHA}</button>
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
    const asigSel = new Set(o.asig ? [o.asig] : profe ? profe.asig.slice(0, 1) : []);
    // Profes que llegan antes de que abran las altas: solo correo, barrio y lo que dan
    const esProfe = o.tipo === 'profe';
    const zonaIni = o.zona || s.zona || (profe && profe.zona) || '';
    dlg.innerHTML = `<button class="dlg-cerrar" type="button" aria-label="Cerrar">×</button>
      <form class="dlg-cuerpo lanza-form" novalidate>
        ${esProfe || ses() ? '' : `<a class="lz-tira-profe" href="alta-profe.html">${ICO_PROFE}<span>¿Das clases? <b>Crea tu perfil de profe fundador</b></span>${FLECHA}</a>`}
        <p class="kicker">${esProfe ? `Altas de profes: ${esc(L.altasCorto)}` : `Abrimos el ${esc(L.fecha)}`}</p>
        <h2>${esProfe ? 'Te avisamos en cuanto abran las altas.' : profe ? `Te avisamos para reservar con ${esc(profe.nombre.split(' ')[0])}.` : 'Te avisamos antes que a nadie.'}</h2>
        <p class="lz-sub-dlg">${esProfe ? `Abren el <b>${esc(L.altas)}</b>.` : L.abierto() ? 'Te escribimos cuando haya un profe así en tu barrio.' : `Con tu cuenta creada reservas desde el <b>${esc(L.anticipadoCorto)}</b>, tres días antes que el resto. La primera clase, a prueba, gratis o con descuento según el profe.`}</p>
        ${esProfe ? '<input type="hidden" name="tipo" value="profe">' : `<div class="lz-seg" role="radiogroup" aria-label="Para quién es">
          ${[['familia', 'Para mi hijo o hija'], ['alumno', 'Para mí'], ['kids', 'Primaria (Kids)']].map(([v, t]) => `<label><input type="radio" name="tipo" value="${v}" ${(s.rol === 'alumno' ? v === 'alumno' : (o.tipo || 'familia') === v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}
        </div>`}
        <label class="campo"><span>Tu correo</span><input class="entrada" type="email" name="email" autocomplete="email" inputmode="email" required value="${esc(s.email || yaEmail || '')}" placeholder="nombre@correo.com"></label>
        <div class="lanza-2">
          <label class="campo"><span>Ciudad</span><select class="entrada" data-ciudad data-online data-nativo></select></label>
          <label class="campo"><span>Barrio</span><select class="entrada" name="zona" data-nativo data-valor="${esc(zonaIni)}"><option value="">Elige tu zona</option><option value="online">Me vale online</option></select></label>
        </div>
        <div class="lanza-2">
          ${esProfe ? '' : `<label class="campo"><span>Curso</span><select class="entrada" name="curso" data-nativo><option value="">Elige el curso</option>${U.CURSOS.map(c => `<option ${hijo.curso === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`}
        </div>
        <details class="lz-mas" ${asigSel.size ? 'open' : ''}><summary>${esProfe ? 'Qué das' : 'Asignaturas'} <small>(opcional)</small></summary>
          <div class="lanza-asig">${D.ASIG.map(a => `<button type="button" class="placa-calle" style="--c:${a.c}" data-a="${a.id}" aria-pressed="${asigSel.has(a.id)}">${esc(a.nombre)}</button>`).join('')}</div></details>
        <label class="lz-acepto"><input type="checkbox" name="acepto" required><span class="lz-casilla" aria-hidden="true"></span><span>Acepto que ClasUno me escriba para avisarme. <a href="legal.html#privacidad" target="_blank">Privacidad</a> · me puedo borrar cuando quiera.</span></label>
        <p class="error" role="alert"></p>
        <button class="boton lz-enviar" type="submit">${esProfe ? 'Avísame' : 'Apuntarme'}</button>
      </form>`;
    const f = dlg.querySelector('form'), err = f.querySelector('.error');
    dlg.querySelector('.dlg-cerrar').onclick = () => dlg.close();
    f.querySelector('.lanza-asig').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); on ? asigSel.add(b.dataset.a) : asigSel.delete(b.dataset.a); };
    // El error se sacude un poco para que se vea qué falta
    const fallo = msj => { err.textContent = msj; err.classList.remove('lz-sacude'); void err.offsetWidth; err.classList.add('lz-sacude'); };
    f.onsubmit = async e => {
      e.preventDefault(); err.textContent = '';
      const email = f.email.value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { fallo('Escribe un correo válido.'); f.email.focus(); return; }
      if (!f.acepto.checked) { fallo('Marca la casilla para que podamos escribirte.'); return; }
      if (!window.SUPA) { fallo('No hay conexión con el servidor. Inténtalo en un rato.'); return; }
      const btn = f.querySelector('[type=submit]'), txt = btn.textContent; btn.disabled = true; btn.innerHTML = '<span class="lz-gira" aria-hidden="true"></span>Un momento…';
      try {
        await SUPA.apuntarme({ email, nombre: s.nombre || '', tipo: f.tipo.value, zona: f.zona.value === 'online' ? 'Online' : f.zona.value ? SUPA.nombreZonaBD(f.zona.value) : null,
          curso: f.curso ? f.curso.value : null, asignaturas: [...asigSel].map(id => D.asig(id).nombre), profe: profe && profe.real ? profe.id : null, origen: o.origen || pagina });
      } catch (x) { fallo(x.message); btn.disabled = false; btn.textContent = txt; return; }
      const zonaTxt = f.zona.value && f.zona.value !== 'online' ? D.zona(f.zona.value).nombre : '';
      if (esProfe) {
        dlg.querySelector('.dlg-cuerpo').outerHTML = `<div class="dlg-cuerpo lanza-hecho"><div class="sello-ok">${CHECK}</div><h2>¡Hecho!</h2>
          <p style="margin-top:10px">Te escribimos a <b>${esc(email)}</b> cuando abran las altas, el ${esc(L.altas)}. Crear el perfil te llevará 5 minutos.</p>
          <p style="margin-top:20px"><button class="boton sec" type="button" data-compartir>Pasárselo a otro profe</button></p></div>`;
        dlg.querySelector('[data-compartir]').onclick = () => compartir('profe');
        return;
      }
      poner('clasuno-apuntado', email);
      dlg.querySelector('.dlg-cuerpo').outerHTML = `<div class="dlg-cuerpo lanza-hecho">
        <div class="sello-ok">${CHECK}</div>
        <h2>¡Apuntado!</h2>
        <p style="margin-top:10px">Te escribiremos a <b>${esc(email)}</b> antes del ${esc(L.anticipadoCorto)}${ses() ? ' para que reserves antes que nadie' : ': con tu cuenta creada reservas desde ese día, tres días antes que el resto'}${zonaTxt ? ` con profes de ${esc(zonaTxt)}` : ''}.</p>
        <ol class="lanza-pasos">
          ${ses() ? '' : '<li><b>Crea tu cuenta ya</b> (un minuto): es lo que te da el acceso anticipado.</li>'}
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
      ? `Me he apuntado como profe en ClasUno, clases particulares en tu barrio. Abren el ${L.fechaCorta} y los que entran antes son profes fundadores (comisión mínima los primeros meses). Te dejo el enlace:`
      : `Mira esto: ClasUno, profes comprobados en tu barrio y la primera clase a prueba o gratis (según el profe). Abren el ${L.fechaCorta}; si te apuntas, te avisan antes:`;
    try { if (navigator.share) { await navigator.share({ title: 'ClasUno', text: texto, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(texto + ' ' + url); U.tostada('Enlace copiado: pégalo en WhatsApp'); }
    catch (e) { open('https://wa.me/?text=' + encodeURIComponent(texto + ' ' + url), '_blank'); }
  }

  // ---------- Cuenta atrás ----------
  // Cada cifra cae como en un reloj de tablillas: solo cambian las que se mueven (la vieja sale hacia abajo y la nueva entra desde arriba).
  // La raya de abajo de «seg» se llena en cada segundo. Con «reducir movimiento», los números cambian sin más.
  function cuentaAtras(nodo) {
    if (!nodo || nodo.dataset.lzMontado) return;
    nodo.dataset.lzMontado = '1';
    const nombres = ['días', 'horas', 'min', 'seg'];
    nodo.classList.add('lz-flip');
    nodo.innerHTML = nombres.map(t => `<div><b aria-hidden="true"></b><span aria-hidden="true">${t}</span><span class="oculto"></span></div>`).join('');
    const cajas = [...nodo.children];
    let primera = true;
    const cifras = (b, txt, caja) => {
      while (b.children.length < txt.length) b.insertAdjacentHTML('afterbegin', '<span class="lz-dig"></span>');
      while (b.children.length > txt.length) b.firstElementChild.remove();
      [...txt].forEach((c, i) => {
        const hueco = b.children[i];
        if (hueco.dataset.v === c) return;
        hueco.dataset.v = c;
        if (quieto || !hueco.firstElementChild) {
          hueco.innerHTML = `<i${primera && !quieto ? ` class="entra" style="--d:${(caja * 2 + i) * 70}ms"` : ''}>${c}</i>`;
          return;
        }
        const viejo = hueco.lastElementChild, nuevo = document.createElement('i');
        viejo.className = 'sale'; nuevo.className = 'entra'; nuevo.textContent = c; hueco.append(nuevo);
        setTimeout(() => viejo.remove(), 520);
      });
    };
    const pintar = () => {
      const ms = Math.max(0, L.APERTURA - Date.now());
      const v = [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60];
      v.forEach((x, i) => { cifras(cajas[i].firstElementChild, String(x).padStart(2, '0'), i); cajas[i].lastElementChild.textContent = `${x} ${nombres[i]}`; });
      primera = false;
    };
    pintar();
    // El reloj va en punto con los segundos de verdad, para que la raya de «seg» se llene a la vez
    setTimeout(() => { pintar(); nodo.classList.add('tic'); setInterval(pintar, 1000); }, 1000 - (Date.now() % 1000));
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
    // La portada ya lo dice debajo del buscador y en la cuenta atrás: ahí no hace falta la franja (<body data-sin-franja>)
    if (document.body.hasAttribute('data-sin-franja')) return;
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
      acciones = `<a class="lz-boton" href="alta-profe.html">Date de alta ${flecha}</a>${apuntado ? '<a class="lz-boton lz-sec" href="lanzamiento.html">✓ En la lista</a>' : '<button class="lz-boton lz-sec" type="button" data-apuntarme data-elegir data-origen="franja">Avísame</button>'}`;
    }
    if (!franja) {
      franja = document.createElement('div'); franja.className = 'franja-lz'; franja.setAttribute('role', 'region'); franja.setAttribute('aria-label', 'Lanzamiento');
      const cab = document.querySelector('.cab'); cab ? cab.before(franja) : document.body.prepend(franja);
    }
    // Días enteros que faltan (hacia abajo), igual que la cuenta atrás de la portada («17 días 17 h» → 17 días)
    const diasEnteros = Math.max(0, Math.floor((L.APERTURA - Date.now()) / 864e5));
    franja.innerHTML = `<div class="envoltura"><a class="lz-txt" href="lanzamiento.html"><span class="punto-vivo" aria-hidden="true"></span><span class="lz-pill">Lanzamiento</span><span class="lz-msg">${msg}</span>${diasEnteros > 1 ? `<span class="lz-dias">${diasEnteros} días</span>` : ''}</a>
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
      U.tostada(`Podrás escribir a los profes desde el ${ses() ? L.anticipadoCorto : L.fechaCorta}`);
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
