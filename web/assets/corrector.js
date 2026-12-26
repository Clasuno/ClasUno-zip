/* Corrector de deberes: la pantalla entera, reutilizable.
   La usan deberes.html y la pestaña «Corregir deberes» del panel del alumno.
   Necesita antes assets/deberes.js (window.Deberes), assets/cuaderno.js (window.Cuaderno) y, si están, assets/ejemplos/deberes-ejemplos.js
   y assets/repaso.js (window.Repaso: historial, progreso y repaso de los fallos, guardados solo en este dispositivo).

   Cuatro pantallas: 1) subir la foto o escribir el ejercicio (o probar un ejemplo), 2) corrigiendo, 3) la hoja corregida a la izquierda
   (la libreta con boli rojo o tu foto con recuadros) y la explicación de cada ejercicio a la derecha,
   4) el repaso de los fallos (uno a uno, como fichas, con repaso espaciado).

   Corrector.montar(raiz, { curso, desdePortada, ejemplo, compacto })
     · curso: curso que se elige de entrada (p. ej. el del hijo)
     · desdePortada: si hay una corrección guardada desde la portada, la enseña
     · ejemplo: true o el id de una hoja de ejemplo para abrirla directamente
     · pagina: es la pantalla entera (deberes.html), así que «atrás» vuelve a las fotos en vez de salir
     · compacto: sin «Qué te devuelve» (para el panel) */
window.Corrector = (() => {
  const CURSOS = ['1º Primaria', '2º Primaria', '3º Primaria', '4º Primaria', '5º Primaria', '6º Primaria', '1º ESO', '2º ESO', '3º ESO', '4º ESO', '1º Bachillerato', '2º Bachillerato', 'FP', 'Universidad'];
  const ICO_CAMARA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.4-2h5l1.4 2h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.6"/></svg>';
  const ICO_AJUSTAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v14h14M3 7h14v14"/></svg>';
  const ICO_FOTOS ='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="m4 16 4.5-4.5 4 4 2.5-2.5 5 5"/><circle cx="15.5" cy="9" r="1.6"/></svg>';
  // Solo el movimiento que añade este archivo: la barra de las fases y la entrada en cascada de la corrección
  // (el resto del estilo del corrector está en estilo.css → .cx-*)
  if (!document.getElementById('cx-mov')) document.head.insertAdjacentHTML('beforeend', `<style id="cx-mov">
    .cx-fases-barra{height:3px;border-radius:3px;background:var(--linea-2);margin-top:14px;overflow:hidden}
    .cx-fases-barra i{display:block;height:100%;border-radius:3px;background:var(--butano);
      transform-origin:0 50%;transform:scaleX(var(--p,.05));transition:transform 4s cubic-bezier(.16,1,.3,1)}
    .cx-fases li{transition:opacity .3s,transform .4s cubic-bezier(.16,1,.3,1)}
    .cx-fases li.on{transform:translateX(4px)}
    .cx-entra>*,.cx-entra .cx-lista>.cx-ej{animation:cxEntra .6s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i,0) * 70ms)}
    @keyframes cxEntra{from{opacity:0;transform:translateY(16px)}}
    .cx-subir,.cx-lado>*{animation:cxEntra .7s cubic-bezier(.16,1,.3,1) both}
    .cx-lado>:nth-child(2){animation-delay:.1s}
    @media (prefers-reduced-motion:reduce){.cx-fases-barra i{transition:none}.cx-entra>*,.cx-entra .cx-lista>.cx-ej,.cx-subir,.cx-lado>*{animation:none}}
  </style>`);

  function montar(raiz, op = {}) {
    const D = window.D, esc = Deberes.esc;
    const EJ = Deberes.ejemplos();
    // Con cuenta de familia, los deberes son de un hijo: su curso, su progreso y su repaso (assets/repaso.js). Se recuerda el último elegido
    const cuenta = U.sesion(), HIJOS = cuenta && cuenta.rol !== 'profe' ? (cuenta.hijos || []).filter(h => h && h.nombre) : [];
    let quien = HIJOS.find(h => { try { return h.nombre === localStorage.getItem('clasuno-corrige-a'); } catch (e) { return false; } }) || HIJOS[0] || null;
    const usarRepaso = h => { if (window.Repaso) Repaso.usar(h ? Repaso.claveDe(h.nombre) : ''); };
    usarRepaso(quien);
    if (quien) op.curso = CURSOS.includes(quien.curso) ? quien.curso : '';
    raiz.classList.add('cx');
    raiz.innerHTML = `
      <div class="cx-inicio" data-c="inicio">
        <form class="cx-subir" data-c="form" novalidate>
          ${HIJOS.length > 1 ? `<div class="cx-quien" role="group" aria-label="¿De quién son los deberes?">${HIJOS.map((h, i) => `<button type="button" data-quien="${i}" aria-pressed="${h === quien}">${esc(h.nombre)}</button>`).join('')}</div>` : ''}
          <button type="button" class="cx-repasar-aviso" data-c="repAviso" data-repasar hidden></button>
          <div class="cx-zona" data-c="zona">
            <div class="cx-zona-icono" aria-hidden="true">${ICO_CAMARA}</div>
            <p class="cx-zona-tit">Haz una foto a los deberes</p>
            <p class="cx-zona-txt">De frente y con luz. Hasta 3 fotos.<span class="cx-solo-escritorio"> También puedes arrastrarlas.</span></p>
            <div class="cx-zona-botones">
              <label class="boton">${ICO_CAMARA}Hacer foto<input type="file" accept="image/*" capture="environment" data-c="camara" class="oculto"></label>
              <label class="boton sec">${ICO_FOTOS}Elegir de la galería<input type="file" accept="image/*" multiple data-c="archivos" class="oculto"></label>
            </div>
            <div class="cx-minis" data-c="minis"></div>
            <p class="cx-foto-avisos" data-c="fotoAvisos" role="status"></p>
          </div>
          <details class="cx-escrito" data-c="escritoCaja"><summary>¿Sin foto? Escríbelo</summary>
            <textarea class="entrada" data-c="texto" maxlength="4000" placeholder="El ejercicio y lo que has hecho. Ej.: Resuelve 3x − 7 = 2x + 5. Mi respuesta: 3x − 2x = 5 − 7, x = −2"></textarea></details>
          <div class="cx-opciones">
            <label class="campo"><span>Curso</span><select class="entrada" data-c="curso"><option value="">Lo deduce de la hoja</option>${CURSOS.map(c => `<option ${c === op.curso ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
            <label class="campo"><span>Asignatura</span><select class="entrada" data-c="asig"><option value="">Lo deduce de la hoja</option>${D.ASIG.map(a => `<option value="${a.nombre}">${a.nombre}</option>`).join('')}</select></label>
          </div>
          <div class="cx-modo" role="radiogroup" aria-label="¿Qué necesitas?" data-c="enfoque">
            <label class="eleccion"><input type="radio" name="enfoque" value="corregir" checked><b>Corrígemelo</b><small>Ya los he terminado</small></label>
            <label class="eleccion"><input type="radio" name="enfoque" value="pistas"><b>Solo pistas</b><small>Los estoy haciendo</small></label>
          </div>
          <button class="boton cx-ir-btn" data-c="corregir">Corregir</button>
          <p class="cx-estado-txt" data-c="estado" role="status"></p>
          <p class="cx-privado">Las fotos se borran al corregir.</p>
        </form>
        <aside class="cx-lado">
          <div class="cx-mio" data-c="mio"></div>
          <div class="cx-ejemplos">
            <p class="cx-lado-tit">¿Lo pruebas antes con una hoja de ejemplo?</p>
            <div class="cx-ej-chips">${EJ.map((h, i) => `<button type="button" data-ejemplo="${esc(h.id)}"${i > 2 ? ' hidden' : ''}><b>${esc(h.etiqueta || h.asignatura)}</b><small>${esc(h.titulo || '')}</small></button>`).join('')}</div>
            ${EJ.length > 3 ? '<button type="button" class="enlace-btn cx-ej-mas" data-c="masEj">Más ejemplos</button>' : ''}
          </div>
          <div class="cx-como" ${op.compacto ? 'hidden' : ''}>
            <p class="cx-lado-tit">Qué te devuelve</p>
            <div class="cuaderno cx-muestra" role="img" aria-label="Hoja corregida: el primer ejercicio, bien; en el segundo, subrayado el paso donde falla y una pista para arreglarlo"><div class="cu-hoja" aria-hidden="true"><ul class="cu-lineas">
              <li class="cu-linea bien"><span class="cu-marca"><svg class="cu-tick" viewBox="0 0 36 30"><path pathLength="1" d="M4 16 13 25 32 5"/></svg></span><span class="cu-num">1.</span><span class="cu-txt">2x + 6 = 10 → x = 2</span></li>
              <li class="cu-linea mal"><span class="cu-marca"><span class="cu-x">✗</span></span><span class="cu-num">2.</span><span class="cu-txt">3x − 7 = 2x + 5<br><span class="cu-fallo">3x − 2x = 5 − 7</span></span><span class="cu-nota">El −7 cambia de signo al pasar</span></li>
            </ul></div></div>
            <p class="cx-como-pie">Y la explicación paso a paso, un chat para tus dudas y ejercicios parecidos.</p>
          </div>
        </aside>
      </div>

      <div class="cx-trabajo" data-c="trabajo" hidden>
        <div class="cx-hoja-col">
          <div class="cx-hoja-barra" data-c="barra">
            <div class="cx-vistas" data-c="vistas" role="group" aria-label="Cómo ver la hoja"></div>
            <button type="button" class="boton sec peq" data-c="otra">Corregir otra</button>
          </div>
          <div class="cx-hoja" data-c="hoja">
            <div class="cx-libreta" data-c="libreta"></div>
            <div class="corr-foto" data-c="foto" hidden><img data-c="img" alt="Tus deberes con los ejercicios marcados"><div class="corr-barrido" data-c="barrido"></div></div>
          </div>
          <div class="cx-fases" data-c="fases" hidden></div>
          <p class="cx-hoja-ayuda" data-c="ayuda" hidden>Toca un ejercicio de la hoja para ver su explicación.</p>
        </div>
        <div class="cx-explica" data-c="correccion"></div>
      </div>
      <div class="cx-repaso" data-c="repaso" hidden></div>`;
    const $ = k => raiz.querySelector(`[data-c="${k}"]`);
    let fotos = [], ultimo = null, imagenes = [], vista = 0, marcas = {}, libreta = null, panel = null, modoHoja = 'libreta', hojaActual = null;

    // ---------- Fotos: cámara, galería, arrastrar o pegar ----------
    let preparando = 0, enSitioDe = null; // enSitioDe: la foto que se está cambiando por otra
    async function anadir(lista) {
      const cambia = enSitioDe; enSitioDe = null;
      for (const f of [...lista].slice(0, cambia ? 1 : undefined)) {
        if (!cambia && fotos.length + preparando >= 3) { U.tostada('Como mucho 3 fotos por corrección'); break; }
        preparando++; pintarMinis(); // una foto grande tarda un momento en un móvil sencillo: se ve que está en ello
        try { const n = await Deberes.prepararFoto(f), j = cambia ? fotos.indexOf(cambia) : -1; if (j >= 0) fotos[j] = n; else if (fotos.length < 3) fotos.push(n); }
        catch (e) { U.tostada(e.message); }
        preparando--; pintarMinis();
      }
      guardarBorrador();
    }
    function pintarMinis() {
      $('minis').innerHTML = fotos.map((f, i) => { const av = (f.avisos || [])[0];
        return `<div class="cx-mini${av ? ' con-aviso' : ''}"><button type="button" class="cx-mini-ver" data-ajustar="${i}" aria-label="Ajustar la foto ${i + 1}: girar, recortar o cambiar"><img src="${f.url}" alt="">
          <span class="cx-mini-aj">${ICO_AJUSTAR}Ajustar</span>${av ? `<span class="cx-mini-aviso">${esc(av.corto)}</span>` : ''}</button>
          <button type="button" class="cx-mini-x" data-quitar="${i}" aria-label="Quitar la foto ${i + 1}"><span aria-hidden="true">×</span></button></div>`; }).join('') + (preparando ? '<div class="cx-mini cx-mini-prep" role="status" aria-label="Preparando la foto"><span class="corr-cargando"></span></div>' : '');
      $('corregir').disabled = !!preparando;
      // Fotos oscuras, movidas o lejanas: se dice por qué y cómo repetirla (se puede corregir igual)
      const avisos = fotos.flatMap((f, i) => (f.avisos || []).map(a => `${fotos.length > 1 ? 'La foto ' + (i + 1) : 'La foto'} ${a.txt}.`));
      $('fotoAvisos').innerHTML = avisos.length ? `${avisos.map(esc).join(' ')} <span>Si la repites, se leerá mejor; si no, se corrige igual.</span>` : '';
      $('zona').classList.toggle('con-fotos', fotos.length > 0);
      $('corregir').textContent = fotos.length ? `Corregir ${fotos.length > 1 ? 'las ' + fotos.length + ' fotos' : 'la foto'}` : 'Corregir';
    }
    ['camara', 'archivos'].forEach(k => {
      $(k).onchange = e => { const l = [...e.target.files]; e.target.value = ''; anadir(l); };
      $(k).addEventListener('cancel', () => { enSitioDe = null; });
      $(k).closest('label').addEventListener('click', e => { if (e.isTrusted) enSitioDe = null; }); // pulsar «Hacer foto» añade una; «Cambiar» la pone en su sitio
    });
    function quitarFoto(f) {
      const i = fotos.indexOf(f); if (i < 0) return;
      fotos.splice(i, 1); pintarMinis(); guardarBorrador();
      U.tostada('Foto quitada', { texto: 'Deshacer', al: () => { if (fotos.length < 3) { fotos.splice(i, 0, f); pintarMinis(); guardarBorrador(); } } });
    }
    // El editor de fotos (girar, recortar, cambiar) solo se descarga cuando se toca una
    let editor = null;
    const cargarEditor = () => editor = editor || new Promise((ok, no) => { if (window.FotoEditor) return ok(); const s = document.createElement('script'); s.src = 'assets/foto-editor.js'; s.onload = ok; s.onerror = () => { editor = null; no(new Error('Sin conexión. Vuelve a intentarlo.')); }; document.body.append(s); });
    $('minis').onclick = async e => {
      const b = e.target.closest('[data-quitar]'); if (b) return quitarFoto(fotos[+b.dataset.quitar]);
      const a = e.target.closest('[data-ajustar]'); if (!a || a.disabled) return;
      const f = fotos[+a.dataset.ajustar]; a.disabled = true;
      try {
        await cargarEditor();
        const r = await FotoEditor.abrir(f);
        if (r && r.accion === 'quitar') return quitarFoto(f);
        if (r && r.accion === 'cambiar') { enSitioDe = f; $('archivos').click(); }
        if (r && r.accion === 'guardar') { const n = await Deberes.ajustarFoto(f, r.giro, r.recorte), j = fotos.indexOf(f); if (j >= 0) fotos[j] = n; guardarBorrador(); }
      } catch (x) { U.tostada(x.message); }
      pintarMinis();
    };
    // Lo que se está preparando no se pierde si el móvil cierra la app (pasa al abrir la cámara en móviles con poca memoria): se guarda
    // en este dispositivo como mucho 6 horas, y se borra al corregir, al empezar otra o al cerrar sesión.
    const BD = 'clasuno-deberes', deBorrador = (modo, hacer) => new Promise((ok, no) => {
      const p = indexedDB.open(BD, 1); p.onupgradeneeded = () => p.result.createObjectStore('borrador'); p.onerror = () => no(p.error);
      p.onsuccess = () => { const bd = p.result, t = bd.transaction('borrador', modo), q = hacer(t.objectStore('borrador')); t.oncomplete = () => { bd.close(); ok(q && q.result); }; t.onerror = t.onabort = () => { bd.close(); no(t.error); }; };
    });
    const deQuien = () => (cuenta ? cuenta.id || cuenta.nombre : '') + '';
    let tBorr = 0;
    const guardarBorrador = () => { clearTimeout(tBorr); tBorr = setTimeout(() => {
      const texto = $('texto').value.trim();
      deBorrador('readwrite', a => fotos.length || texto ? a.put({ t: Date.now(), de: deQuien(), texto, fotos }, 'ahora') : a.delete('ahora')).catch(() => {});
    }, 250); };
    const olvidarBorrador = () => { clearTimeout(tBorr); deBorrador('readwrite', a => a.delete('ahora')).catch(() => {}); };
    $('texto').addEventListener('input', guardarBorrador);
    deBorrador('readonly', a => a.get('ahora')).then(b => {
      if (!b) return; if (Date.now() - b.t > 6 * 36e5 || (b.de && b.de !== deQuien())) return olvidarBorrador();
      if (fotos.length || preparando || $('texto').value || $('inicio').hidden) return;
      fotos = b.fotos || []; $('texto').value = b.texto || ''; if (b.texto) $('escritoCaja').open = true;
      pintarMinis(); $('estado').textContent = 'Aquí sigue lo que habías empezado.';
    }).catch(() => {});
    const zona = $('zona');
    ['dragenter', 'dragover'].forEach(t => zona.addEventListener(t, e => { e.preventDefault(); zona.classList.add('encima'); }));
    ['dragleave', 'drop'].forEach(t => zona.addEventListener(t, e => { e.preventDefault(); zona.classList.remove('encima'); }));
    zona.addEventListener('drop', e => anadir(e.dataTransfer.files));
    const alPegar = e => {
      if (!document.body.contains(raiz)) return document.removeEventListener('paste', alPegar); // el panel ya no lo enseña
      const fs = [...(e.clipboardData?.files || [])].filter(f => /^image\//.test(f.type));
      if (fs.length && !$('inicio').hidden) anadir(fs);
    };
    document.addEventListener('paste', alPegar);

    // ---------- Fases mientras corrige (se van tachando) ----------
    const FASES = ['Leyendo la hoja', 'Separando los ejercicios', 'Resolviendo cada uno desde cero', 'Comparando con tus respuestas', 'Buscando el paso de cada fallo', 'Preparando las explicaciones'];
    function fases() {
      const f = $('fases'); f.hidden = false;
      f.innerHTML = `<ol>${FASES.map(t => `<li>${t}</li>`).join('')}</ol><div class="cx-fases-barra" aria-hidden="true"><i></i></div><p class="cx-fases-t"><span class="corr-cargando"></span><span data-t>0 s</span></p>`;
      const li = [...f.querySelectorAll('li')], t0 = Date.now(), barra = f.querySelector('.cx-fases-barra i');
      // La barra avanza con cada fase (sin llegar al final hasta que termina de verdad)
      const avanza = () => barra.style.setProperty('--p', Math.min(.92, (i + 1) / (li.length + .5)).toFixed(3));
      let i = 0; li[0].classList.add('on'); requestAnimationFrame(avanza);
      const a = setInterval(() => { if (i < li.length - 1) { li[i].classList.replace('on', 'ok'); li[++i].classList.add('on'); avanza(); } }, 4200);
      const b = setInterval(() => { f.querySelector('[data-t]').textContent = Math.round((Date.now() - t0) / 1000) + ' s'; }, 1000);
      return () => { clearInterval(a); clearInterval(b); f.hidden = true; };
    }
    // En su propia página, «atrás» (el gesto del iPhone, el botón de Android o el del navegador) vuelve a las fotos en vez de salir
    const enTrabajo = () => { $('inicio').hidden = true; $('repaso').hidden = true; $('trabajo').hidden = false; alHistorial(); };
    const alHistorial = () => { if (op.pagina && !(history.state && history.state.cx)) try { history.pushState({ cx: 1 }, ''); } catch (e) {} };
    if (op.pagina) addEventListener('popstate', () => { if ($('inicio').hidden && !(history.state && history.state.cx)) volver(!!corte || !$('repaso').hidden); });
    const atras = () => { if (op.pagina && history.state && history.state.cx) history.back(); };
    // Mientras corrige: la pantalla no se apaga (si se bloquea, el móvil corta la conexión) y el botón de arriba cancela
    let corte = null, vela = null;
    const despierta = async () => { try { if (corte && navigator.wakeLock && !document.hidden) vela = await navigator.wakeLock.request('screen'); } catch (e) {} };
    document.addEventListener('visibilitychange', function v() { if (document.body.contains(raiz)) despierta(); else document.removeEventListener('visibilitychange', v); });
    const empieza = () => { corte = new AbortController(); $('otra').textContent = 'Cancelar'; despierta(); return corte; };
    const termina = c => { if (corte !== c) return; corte = null; $('otra').textContent = 'Corregir otra'; if (vela) { vela.release().catch(() => {}); vela = null; } };

    // Cada corrección (la suya o un ejemplo) lleva su turno: si mientras tanto se empieza otra o se vuelve atrás, la que llega tarde no se enseña
    let turno = 0, pararFases = () => {};
    const limpiarFoto = () => { raiz.querySelectorAll('.corr-marca').forEach(m => m.remove()); };

    // ---------- Corregir lo suyo ----------
    $('form').onsubmit = async e => {
      e.preventDefault(); if (preparando) return;
      const texto = $('texto').value.trim();
      if (!fotos.length && !texto) { U.tostada('Haz una foto o escribe el ejercicio'); return; }
      const btn = $('corregir'), mio = ++turno, de = quien; btn.disabled = true; limpiarFoto();
      // Mientras corrige se ve su foto (o su texto) con el barrido
      enTrabajo(); $('correccion').innerHTML = ''; $('vistas').innerHTML = ''; $('ayuda').hidden = true;
      if (fotos.length) { verSoloFoto(fotos[0].url, true); }
      else { hojaActual = { titulo: $('asig').value || 'Mis deberes', curso: $('curso').value, lineas: [{ numero: '1', texto: texto.slice(0, 160) + (texto.length > 160 ? '…' : '') }] }; libreta = Cuaderno.pintar($('libreta'), hojaActual); verLibreta(); libreta.raiz.classList.add('corrigiendo'); }
      raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const parar = pararFases = fases();
      const enfoque = (raiz.querySelector('input[name="enfoque"]:checked') || {}).value || 'corregir';
      // Si algo falla por el camino, se avisa y se vuelve al principio (antes la pantalla se quedaba «corrigiendo» para siempre)
      let res; const c = empieza();
      try { res = await Deberes.corregir({ imagenes: fotos, texto, curso: $('curso').value, asignatura: $('asig').value, enfoque, senal: c.signal }); }
      catch (x) { res = { ok: false, error: 'No se ha podido corregir. Vuelve a intentarlo.' }; }
      termina(c);
      if (mio !== turno) {
        // Se fue a otra cosa mientras corregía: la pantalla no se toca, pero la corrección no se pierde
        if (res.ok && res.ia && window.Repaso) { usarRepaso(de); const id = Repaso.guardar(res); usarRepaso(quien); if (id) { pintarMio(); U.tostada('Tu corrección ya está. La tienes en «Tus correcciones»'); } }
        return;
      }
      parar(); btn.disabled = false; $('barrido').classList.remove('on');
      // Si falla, las fotos se quedan puestas para volver a intentarlo sin repetirlas
      if (!res.ok) { volver(true); $('estado').innerHTML = `<span class="cx-error">${esc(res.error)}</span>`; U.tostada(res.error); return; }
      olvidarBorrador();
      mostrar(res, res.ia ? fotos.map(f => f.url) : []);
    };
    // ---------- Probar un ejemplo ----------
    async function probarEjemplo(id) {
      const res = Deberes.ejemplo(id), mio = ++turno; limpiarFoto();
      enTrabajo(); $('correccion').innerHTML = ''; $('vistas').innerHTML = ''; $('ayuda').hidden = true;
      hojaActual = res.hoja; libreta = Cuaderno.pintar($('libreta'), hojaActual); verLibreta();
      raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const parar = pararFases = fases(); libreta.raiz.classList.add('corrigiendo');
      await new Promise(r => setTimeout(r, 1500)); parar(); if (mio !== turno) return;
      mostrar(res, []);
    }
    if ($('masEj')) $('masEj').onclick = () => { const l = raiz.querySelectorAll('.cx-ej-chips [hidden]'); l.forEach(b => { b.hidden = false; }); $('masEj').remove(); l[0].focus(); };
    raiz.querySelector('.cx-ej-chips').onclick = e => { const b = e.target.closest('[data-ejemplo]'); if (b) probarEjemplo(b.dataset.ejemplo); };

    function volver(conservarFotos) {
      turno++; pararFases(); $('corregir').disabled = false; $('barrido').classList.remove('on');
      if (corte) { const c = corte; termina(c); c.abort(); }
      if (Deberes.callar) Deberes.callar();
      if (conservarFotos !== true) { fotos = []; $('texto').value = ''; olvidarBorrador(); }
      pintarMinis(); $('estado').textContent = '';
      $('trabajo').hidden = true; $('repaso').hidden = true; $('inicio').hidden = false; $('correccion').innerHTML = '';
      idActual = null; pintarMio();
      try { sessionStorage.removeItem('correccion'); } catch (e) {}
      raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    // «Cancelar» conserva las fotos; «Corregir otra» empieza de cero
    $('otra').onclick = () => { const seguia = !!corte; volver(seguia); atras(); };

    // ---------- Tu progreso y tus correcciones (assets/repaso.js: solo en este dispositivo) ----------
    let idActual = null, verTodas = false;
    const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    function fechaCorta(t) {
      const d = new Date(t), hoy = new Date(); hoy.setHours(0, 0, 0, 0);
      const dias = Math.round((hoy - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
      return dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : `${d.getDate()} ${MESES[d.getMonth()]}`;
    }
    function pintarMio() {
      const caja = $('mio'), av = $('repAviso');
      if (!window.Repaso) { caja.hidden = true; av.hidden = true; return; }
      const s = Repaso.resumen(), l = Repaso.lista();
      av.hidden = !s.pendientes;
      if (s.pendientes) av.innerHTML = `<span class="cx-rep-num">${s.pendientes}</span><span><b>${s.pendientes === 1 ? 'Tienes 1 ejercicio' : `Tienes ${s.pendientes} ejercicios`} para repasar hoy</b><small>Los que fallaste. Son un par de minutos.</small></span><span class="cx-rep-ir" aria-hidden="true">→</span>`;
      if (!l.length) {
        caja.innerHTML = `<div class="cx-mio-vacio"><p class="cx-lado-tit">Tu progreso, aquí</p><p>Corrige una hoja y verás cómo mejoras. Se guarda solo en este dispositivo.</p></div>`;
        return;
      }
      const n = (x, uno, varios) => `${x} ${x === 1 ? uno : varios}`;
      caja.innerHTML = `
        <p class="cx-lado-tit">Tu progreso <small>· últimos 30 días</small></p>
        <div class="cx-stats">
          <div><b>${s.ejercicios}</b><span>ejercicios corregidos</span></div>
          <div><b>${s.pct === null ? '–' : s.pct + '<small>%</small>'}</b><span>bien a la primera${s.cambio ? ` <em class="${s.cambio > 0 ? 'sube' : 'baja'}">${s.cambio > 0 ? '↑' : '↓'} ${Math.abs(s.cambio)}</em>` : ''}</span></div>
          <div><b>${s.racha}</b><span>${s.racha === 1 ? 'día seguido' : 'días seguidos'}</span></div>
        </div>
        ${s.fallo ? `<p class="cx-mio-fallo">Lo que más se repite: <b>${esc(s.fallo.tipo)}</b></p>` : ''}
        <button type="button" class="boton${s.pendientes ? '' : ' sec'} cx-mio-rep" data-repasar ${s.pendientes ? '' : 'disabled'}>${s.pendientes ? `Repasar mis fallos · ${s.pendientes}` : s.enRepaso ? (s.manana ? `Nada para hoy · ${s.manana} mañana` : 'Nada para hoy: vuelven en unos días') : 'Sin fallos por repasar'}</button>
        ${s.dominados ? `<p class="cx-mio-dom">✓ ${n(s.dominados, 'ejercicio dominado', 'ejercicios dominados')} en el repaso</p>` : ''}
        <p class="cx-lado-tit cx-mio-t2">Tus correcciones</p>
        <ul class="cx-hist">${l.slice(0, verTodas ? l.length : 4).map(c => `<li><button type="button" data-hist="${esc(c.id)}">
          <span class="cx-hist-n${c.bien === c.n ? ' todo' : ''}">${c.bien}/${c.n}</span>
          <span><b>${esc(c.asignatura || 'Deberes')}${c.tema ? ' · ' + esc(c.tema) : ''}</b><small>${fechaCorta(c.t)}${c.curso ? ' · ' + esc(c.curso) : ''}${c.enfoque === 'pistas' ? ' · Solo pistas' : ''}</small></span></button></li>`).join('')}</ul>
        ${l.length > 4 ? `<button type="button" class="enlace-btn" data-hist-todas>${verTodas ? 'Ver menos' : `Ver las ${l.length}`}</button>` : ''}
        <button type="button" class="enlace-btn cx-mio-borrar" data-borrar-todo>Borrar lo guardado en este dispositivo</button>`;
    }
    // Lo que falla en la práctica va también al repaso
    $('correccion').addEventListener('cx-intento', ev => {
      const d = ev.detail || {}, r = ultimo && ultimo.resultado;
      if (!window.Repaso || !idActual || !r || d.tipo !== 'practica' || d.ok || !d.item) return;
      const p = d.item, h = [...p.enunciado].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7).toString(36);
      if (Repaso.anadir({ id: `${idActual}:p${h}`, de: idActual, origen: 'practica', enunciado: p.enunciado, solucion: p.solucion, pista: p.pista, pasos: p.pasos,
        tipo: (r.tipos_error[0] || {}).tipo || '', asignatura: r.asignatura, curso: r.curso, tema: r.tema })) U.tostada('Apuntado: te saldrá en el repaso de mañana');
    });

    // ---------- Repaso de los fallos: uno a uno, como fichas ----------
    let ses = null;
    function empezarRepaso() {
      const items = Repaso.pendientes().slice(0, 10);
      if (!items.length) { pintarMio(); return; }
      if (Deberes.callar) Deberes.callar();
      ses = { items, i: 0, bien: 0, dominados: 0 };
      $('inicio').hidden = true; $('trabajo').hidden = true; $('repaso').hidden = false; alHistorial();
      pintarRepaso(); raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function pintarRepaso() {
      const R = $('repaso'), it = ses.items[ses.i], total = ses.items.length;
      if (!it) {
        const vuelven = total - ses.dominados;
        R.innerHTML = `<div class="cx-rep-fin">
          <div class="cx-rep-fin-ico" aria-hidden="true">✓</div>
          <h3>Repaso hecho</h3>
          <p class="cx-rep-fin-txt">${ses.bien} de ${total} bien a la primera.${ses.dominados ? ` ${ses.dominados === 1 ? 'Uno ya lo dominas' : ses.dominados + ' ya los dominas'}: salen del repaso.` : ''}</p>
          <p class="suave">${vuelven ? 'Los que han costado vuelven mañana; los que han salido bien, dentro de unos días.' : '¡Todo dominado!'}</p>
          <button type="button" class="boton" data-rep="salir">Volver</button></div>`;
        return;
      }
      ses.ayuda = false; ses.fallos = 0; ses.hecho = false;
      R.innerHTML = `
        <div class="cx-rep-cab"><div><p class="cx-rep-t">Repaso de tus fallos</p><p class="cx-rep-cuenta">${ses.i + 1} de ${total}</p></div><button type="button" class="boton sec peq" data-rep="salir">Salir</button></div>
        <div class="cx-rep-barra" aria-hidden="true"><i style="--p:${(ses.i / total).toFixed(3)}"></i></div>
        <form class="cx-rep-tarjeta" data-rep-form>
          <p class="cx-meta"><span class="cx-chip">${esc(it.asignatura || 'Deberes')}</span>${it.tema ? esc(it.tema) : ''}</p>
          <p class="cx-rep-origen">${it.origen === 'practica' ? 'Un ejercicio de práctica que fallaste' : `Lo fallaste ${fechaCorta(it.t) === 'hoy' || fechaCorta(it.t) === 'ayer' ? fechaCorta(it.t) : 'el ' + fechaCorta(it.t)}`}${it.tipo ? ' · ' + esc(it.tipo) : ''}</p>
          <p class="cx-rep-enun">${esc(it.enunciado)}</p>
          <label class="oculto" for="rep-resp">Tu respuesta</label>
          <div class="cx-fila-resp"><input class="entrada" id="rep-resp" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Tu resultado" maxlength="200"><button class="boton">Comprobar</button></div>
          <p class="cx-feedback" role="status"></p>
          <div class="cx-acciones">
            ${it.pista ? `<button type="button" class="cx-btn" data-rep="pista" aria-expanded="false">Pista</button>` : ''}
            <button type="button" class="cx-btn" data-rep="sol" aria-expanded="false">Ver cómo se hace</button>
          </div>
          ${it.pista ? `<div class="cx-pista" hidden><b>Pista</b><p>${esc(it.pista)}</p></div>` : ''}
          <div class="cx-pasos" hidden>${(it.pasos || []).length ? `<ol>${it.pasos.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}<p class="cx-sol">Solución: <b>${esc(it.solucion)}</b></p></div>
          <div class="cx-rep-sig" hidden><button type="button" class="boton" data-rep="siguiente">${ses.i + 1 < total ? 'Siguiente' : 'Terminar'}</button></div>
        </form>`;
      const bar = R.querySelector('.cx-rep-barra i'); requestAnimationFrame(() => bar.style.setProperty('--p', ((ses.i + .35) / total).toFixed(3)));
      setTimeout(() => { const i = R.querySelector('#rep-resp'); if (i && innerWidth > 700) i.focus({ preventScroll: true }); }, 50);
    }
    function apuntar(bien) {
      if (ses.hecho) return null; ses.hecho = true;
      const it = ses.items[ses.i], out = Repaso.responder(it.id, bien);
      if (bien) ses.bien++; if (out && out.dominado) ses.dominados++;
      $('repaso').querySelector('.cx-rep-sig').hidden = false;
      return out;
    }
    $('repaso').addEventListener('submit', ev => {
      ev.preventDefault(); if (!ses) return;
      const R = $('repaso'), it = ses.items[ses.i], inp = R.querySelector('#rep-resp'), fb = R.querySelector('.cx-feedback');
      const c = Deberes.comprobar(inp.value, it.solucion);
      if (!c) { fb.className = 'cx-feedback'; fb.textContent = 'Escribe tu respuesta.'; inp.focus(); return; }
      if (!c.ok) {
        ses.fallos++; fb.className = 'cx-feedback no';
        fb.textContent = ses.fallos >= 2 ? 'Todavía no. Mira cómo se hace: mañana te vuelve a salir.' : `Todavía no. ${it.pista ? 'Prueba otra vez o mira la pista.' : 'Prueba otra vez.'}`;
        return;
      }
      // Bien «de verdad» solo si sale a la primera y sin pista ni solución; si ya vio cómo se hace, no se vuelve a apuntar
      const limpio = !ses.ayuda && !ses.fallos && !ses.hecho, out = ses.hecho ? null : apuntar(limpio);
      R.querySelector('form').classList.add('resuelto'); inp.blur();
      fb.className = 'cx-feedback si';
      fb.textContent = (c.aviso ? c.aviso + ' ' : '¡Bien! ') + (!limpio ? 'Como te ha costado, mañana te vuelve a salir.' : out && out.dominado ? 'Este ya lo dominas: sale del repaso.' : out ? `Vuelve dentro de ${out.vuelve} días para asegurarlo.` : '');
      R.querySelector('[data-rep="siguiente"]').focus({ preventScroll: true });
    });
    $('repaso').addEventListener('click', ev => {
      const b = ev.target.closest('[data-rep]'); if (!b || !ses) return;
      const R = $('repaso'), que = b.dataset.rep;
      if (que === 'salir') { ses = null; volver(true); atras(); return; }
      if (que === 'pista') { ses.ayuda = true; const x = R.querySelector('.cx-pista'); x.hidden = !x.hidden; b.setAttribute('aria-expanded', !x.hidden); }
      if (que === 'sol') { ses.ayuda = true; const x = R.querySelector('.cx-pasos'); x.hidden = false; b.setAttribute('aria-expanded', 'true'); apuntar(false); }
      if (que === 'siguiente') { apuntar(false); ses.i++; pintarRepaso(); R.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
    // Botones de la pantalla de inicio: repasar, abrir una corrección guardada, ver todas, borrar
    raiz.querySelector('[data-c="inicio"]').addEventListener('click', ev => {
      const qn = ev.target.closest('[data-quien]');
      if (qn) {
        quien = HIJOS[+qn.dataset.quien]; usarRepaso(quien); try { localStorage.setItem('clasuno-corrige-a', quien.nombre); } catch (e) {}
        raiz.querySelectorAll('[data-quien]').forEach(b => b.setAttribute('aria-pressed', b === qn));
        $('curso').value = CURSOS.includes(quien.curso) ? quien.curso : ''; pintarMio(); return;
      }
      if (ev.target.closest('[data-repasar]')) { empezarRepaso(); return; }
      const h = ev.target.closest('[data-hist]');
      if (h) { const res = Repaso.correccion(h.dataset.hist); if (res) { mostrar(res, []); raiz.scrollIntoView({ behavior: 'smooth', block: 'start' }); } else pintarMio(); return; }
      if (ev.target.closest('[data-hist-todas]')) { verTodas = !verTodas; pintarMio(); return; }
      if (ev.target.closest('[data-borrar-todo]') && confirm('¿Borrar de este dispositivo tus correcciones, tu progreso y el repaso? No se puede deshacer.')) { Repaso.borrarTodo(); pintarMio(); U.tostada('Borrado'); }
    });
    pintarMio();

    // ---------- La hoja: libreta (en limpio) o la foto con recuadros ----------
    function verLibreta() { modoHoja = 'libreta'; $('libreta').hidden = false; $('foto').hidden = true; pintarVistas(); }
    function verSoloFoto(url, barrido) { modoHoja = 'foto'; $('libreta').hidden = true; $('foto').hidden = false; $('img').src = url; $('barrido').classList.toggle('on', !!barrido); }
    function pintarVistas() {
      const v = $('vistas'); if (!ultimo || !imagenes.length) { v.innerHTML = ''; return; }
      v.innerHTML = imagenes.map((_, i) => `<button type="button" data-v="${i}" aria-pressed="${modoHoja === 'foto' && vista === i}">${imagenes.length > 1 ? 'Foto ' + (i + 1) : 'Tu foto'}</button>`).join('')
        + `<button type="button" data-v="libreta" aria-pressed="${modoHoja === 'libreta'}">En limpio</button>`;
    }
    $('vistas').onclick = async e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      if (b.dataset.v === 'libreta') { verLibreta(); if (!libreta.raiz.classList.contains('corregido')) await libreta.corregir(ultimo.resultado, { animar: true, alPulsar: elegir }); }
      else await verFoto(+b.dataset.v, false);
      pintarVistas();
    };
    async function verFoto(i, animar) {
      vista = i; modoHoja = 'foto'; $('libreta').hidden = true; $('foto').hidden = false;
      const img = $('img'); img.src = imagenes[i];
      await new Promise(r => { if (img.complete && img.naturalWidth) r(); else { img.onload = r; img.onerror = r; } });
      marcas = await Deberes.pintarMarcas($('foto'), ultimo.resultado, i, { animar, alPulsar: elegir });
      pintarVistas();
    }

    // ---------- La corrección ----------
    async function mostrar(res, urls) {
      ultimo = res; imagenes = (urls || []).filter(Boolean); vista = 0;
      // Las correcciones de verdad se guardan en este dispositivo (sin las fotos) para el progreso y el repaso
      idActual = res.idHistorial || (window.Repaso ? Repaso.guardar(res) : null);
      enTrabajo();
      const r = res.resultado;
      // Las líneas de la libreta: las del ejemplo o, si es suyo, su enunciado y su respuesta
      if (!res.hoja) hojaActual = { titulo: r.tema || r.asignatura || 'Mis deberes', curso: r.curso, lineas: Cuaderno.lineasDe(r) };
      else hojaActual = res.hoja;
      libreta = Cuaderno.pintar($('libreta'), hojaActual);
      panel = Deberes.pintarCorreccion($('correccion'), res, { alElegir: n => foco(n) });
      // La explicación entra en cascada: resumen, filtro y luego cada ejercicio
      const cor = $('correccion'); cor.classList.remove('cx-entra');
      [...cor.children].forEach((x, k) => x.style.setProperty('--i', k));
      cor.querySelectorAll('.cx-lista>.cx-ej').forEach((x, k) => x.style.setProperty('--i', k + 2));
      void cor.offsetWidth; cor.classList.add('cx-entra');
      $('ayuda').hidden = !r.es_tarea;
      if (innerWidth < 900) $('hoja').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (imagenes.length && r.ejercicios.some(e => e.caja)) await verFoto(0, true);
      else { verLibreta(); await libreta.corregir(r, { animar: true, alPulsar: elegir }); }
      pintarVistas();
    }
    // Desde la hoja: abre ese ejercicio a la derecha. Desde la derecha: lo resalta en la hoja.
    function elegir(n) { foco(n); if (panel) panel.abrir(n); }
    function foco(n) {
      if (libreta) libreta.foco(n);
      raiz.querySelectorAll('.corr-marca.foco').forEach(x => x.classList.remove('foco'));
      const e = ultimo && ultimo.resultado.ejercicios.find(x => x.numero === n);
      if (modoHoja === 'foto' && e && (e.imagen | 0) !== vista && imagenes[e.imagen | 0]) verFoto(e.imagen | 0, false).then(() => marcas[n] && marcas[n].classList.add('foco'));
      else if (marcas[n]) marcas[n].classList.add('foco');
    }

    // Si se llega desde la portada con una corrección ya hecha, o con ?ejemplo=…
    try {
      const g = op.desdePortada ? JSON.parse(sessionStorage.getItem('correccion') || 'null') : null;
      if (g && g.res) mostrar(g.res, g.urls || []);
      else if (op.ejemplo) probarEjemplo(op.ejemplo === true || op.ejemplo === '1' ? null : op.ejemplo);
    } catch (e) {}
    return { mostrar };
  }

  return { montar, CURSOS };
})();
