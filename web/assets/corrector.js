/* Corrector de deberes: la pantalla entera, reutilizable.
   La usan deberes.html y la pestaña «Corregir deberes» del panel del alumno.
   Necesita antes assets/deberes.js (window.Deberes), assets/cuaderno.js (window.Cuaderno) y, si está, assets/ejemplos/deberes-ejemplos.js.

   Tres momentos: 1) subir la foto o escribir el ejercicio (o probar un ejemplo), 2) corrigiendo, 3) la hoja corregida a la izquierda
   (la libreta con boli rojo o tu foto con recuadros) y la explicación de cada ejercicio a la derecha.

   Corrector.montar(raiz, { curso, desdePortada, ejemplo, compacto })
     · curso: curso que se elige de entrada (p. ej. el del hijo)
     · desdePortada: si hay una corrección guardada desde la portada, la enseña
     · ejemplo: true o el id de una hoja de ejemplo para abrirla directamente
     · compacto: sin «Qué te devuelve» (para el panel) */
window.Corrector = (() => {
  const CURSOS = ['1º Primaria', '2º Primaria', '3º Primaria', '4º Primaria', '5º Primaria', '6º Primaria', '1º ESO', '2º ESO', '3º ESO', '4º ESO', '1º Bachillerato', '2º Bachillerato', 'FP', 'Universidad'];
  const ICO_CAMARA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.4-2h5l1.4 2h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.6"/></svg>';
  const ICO_FOTOS = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="m4 16 4.5-4.5 4 4 2.5-2.5 5 5"/><circle cx="15.5" cy="9" r="1.6"/></svg>';
  // Solo el movimiento que añade este archivo: la barra de las fases y la entrada en cascada de la corrección
  // (el resto del estilo del corrector está en estilo.css → .cx-*)
  if (!document.getElementById('cx-mov')) document.head.insertAdjacentHTML('beforeend', `<style id="cx-mov">
    .cx-fases-barra{height:3px;border-radius:3px;background:var(--linea-2);margin-top:14px;overflow:hidden}
    .cx-fases-barra i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,var(--butano),var(--butano-2));box-shadow:0 0 12px var(--brillo);
      transform-origin:0 50%;transform:scaleX(var(--p,.05));transition:transform 4s cubic-bezier(.16,1,.3,1)}
    .cx-fases li{transition:opacity .3s,transform .4s cubic-bezier(.16,1,.3,1)}
    .cx-fases li.on{transform:translateX(4px)}
    .cx-entra>*,.cx-entra .cx-lista>.cx-ej{animation:cxEntra .6s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i,0) * 70ms)}
    @keyframes cxEntra{from{opacity:0;transform:translateY(16px);filter:blur(4px)}}
    .cx-subir,.cx-lado>*{animation:cxEntra .7s cubic-bezier(.16,1,.3,1) both}
    .cx-lado>:nth-child(2){animation-delay:.1s}
    @media (prefers-reduced-motion:reduce){.cx-fases-barra i{transition:none}.cx-entra>*,.cx-entra .cx-lista>.cx-ej,.cx-subir,.cx-lado>*{animation:none}}
  </style>`);

  function montar(raiz, op = {}) {
    const D = window.D, esc = Deberes.esc;
    const EJ = Deberes.ejemplos();
    raiz.classList.add('cx');
    raiz.innerHTML = `
      <div class="cx-inicio" data-c="inicio">
        <form class="cx-subir" data-c="form" novalidate>
          <div class="cx-zona" data-c="zona">
            <div class="cx-zona-icono" aria-hidden="true">${ICO_CAMARA}</div>
            <p class="cx-zona-tit">Haz una foto a los deberes</p>
            <p class="cx-zona-txt">Una foto por hoja, de frente y con luz. Hasta 3 fotos.<span class="cx-solo-escritorio"> También puedes arrastrarlas aquí o pegarlas.</span></p>
            <div class="cx-zona-botones">
              <label class="boton">${ICO_CAMARA}Hacer foto<input type="file" accept="image/*" capture="environment" data-c="camara" class="oculto"></label>
              <label class="boton sec">${ICO_FOTOS}Elegir de la galería<input type="file" accept="image/*" multiple data-c="archivos" class="oculto"></label>
            </div>
            <div class="cx-minis" data-c="minis"></div>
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
          <p class="cx-privado">Las fotos no se guardan: se corrigen y se borran.</p>
        </form>
        <aside class="cx-lado">
          <div class="cx-ejemplos">
            <p class="cx-lado-tit">¿Lo pruebas antes con una hoja de ejemplo?</p>
            <div class="cx-ej-chips">${EJ.map(h => `<button type="button" data-ejemplo="${esc(h.id)}"><b>${esc(h.etiqueta || h.asignatura)}</b><small>${esc(h.titulo || '')}</small></button>`).join('')}</div>
          </div>
          <div class="cx-como" ${op.compacto ? 'hidden' : ''}>
            <p class="cx-lado-tit">Qué te devuelve</p>
            <ol>
              <li><span><b>Cada ejercicio, bien o mal.</b> Lo resuelve desde cero y comprueba cada resultado.</span></li>
              <li><span><b>El paso exacto donde falla</b>, subrayado, y por qué en una frase.</span></li>
              <li><span><b>Primero una pista.</b> Lo vuelves a intentar y te dice si ahora está bien.</span></li>
              <li><span><b>La explicación paso a paso</b> y un chat para preguntar tus dudas.</span></li>
              <li><span><b>Qué repasar</b> y ejercicios parecidos para practicar.</span></li>
            </ol>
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
      </div>`;
    const $ = k => raiz.querySelector(`[data-c="${k}"]`);
    let fotos = [], ultimo = null, imagenes = [], vista = 0, marcas = {}, libreta = null, panel = null, modoHoja = 'libreta', hojaActual = null;

    // ---------- Fotos: cámara, galería, arrastrar o pegar ----------
    async function anadir(lista) {
      for (const f of [...lista]) {
        if (fotos.length >= 3) { U.tostada('Como mucho 3 fotos por corrección'); break; }
        try { fotos.push(await Deberes.prepararFoto(f)); } catch (e) { U.tostada(e.message); }
      }
      pintarMinis();
    }
    function pintarMinis() {
      $('minis').innerHTML = fotos.map((f, i) => `<div class="cx-mini"><img src="${f.url}" alt="Foto ${i + 1}"><button type="button" data-quitar="${i}" aria-label="Quitar la foto ${i + 1}">×</button></div>`).join('');
      $('zona').classList.toggle('con-fotos', fotos.length > 0);
      $('corregir').textContent = fotos.length ? `Corregir ${fotos.length > 1 ? 'las ' + fotos.length + ' fotos' : 'la foto'}` : 'Corregir';
    }
    $('camara').onchange = e => { anadir(e.target.files); e.target.value = ''; };
    $('archivos').onchange = e => { anadir(e.target.files); e.target.value = ''; };
    $('minis').onclick = e => { const b = e.target.closest('[data-quitar]'); if (b) { fotos.splice(+b.dataset.quitar, 1); pintarMinis(); } };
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
    const enTrabajo = () => { $('inicio').hidden = true; $('trabajo').hidden = false; };

    // ---------- Corregir lo suyo ----------
    $('form').onsubmit = async e => {
      e.preventDefault();
      const texto = $('texto').value.trim();
      if (!fotos.length && !texto) { U.tostada('Haz una foto o escribe el ejercicio'); return; }
      const btn = $('corregir'); btn.disabled = true;
      // Mientras corrige se ve su foto (o su texto) con el barrido
      enTrabajo(); $('correccion').innerHTML = ''; $('vistas').innerHTML = ''; $('ayuda').hidden = true;
      if (fotos.length) { verSoloFoto(fotos[0].url, true); }
      else { hojaActual = { titulo: $('asig').value || 'Mis deberes', curso: $('curso').value, lineas: [{ numero: '1', texto: texto.slice(0, 160) + (texto.length > 160 ? '…' : '') }] }; libreta = Cuaderno.pintar($('libreta'), hojaActual); verLibreta(); libreta.raiz.classList.add('corrigiendo'); }
      raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const parar = fases();
      const enfoque = (raiz.querySelector('input[name="enfoque"]:checked') || {}).value || 'corregir';
      // Si algo falla por el camino, se avisa y se vuelve al principio (antes la pantalla se quedaba «corrigiendo» para siempre)
      let res;
      try { res = await Deberes.corregir({ imagenes: fotos, texto, curso: $('curso').value, asignatura: $('asig').value, enfoque }); }
      catch (x) { res = { ok: false, error: 'No se ha podido corregir. Vuelve a intentarlo.' }; }
      parar(); btn.disabled = false; $('barrido').classList.remove('on');
      if (!res.ok) { volver(); $('estado').innerHTML = `<span class="cx-error">${esc(res.error)}</span>`; return; }
      mostrar(res, res.ia ? fotos.map(f => f.url) : []);
    };
    // ---------- Probar un ejemplo ----------
    async function probarEjemplo(id) {
      const res = Deberes.ejemplo(id);
      enTrabajo(); $('correccion').innerHTML = ''; $('vistas').innerHTML = ''; $('ayuda').hidden = true;
      hojaActual = res.hoja; libreta = Cuaderno.pintar($('libreta'), hojaActual); verLibreta();
      raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const parar = fases(); libreta.raiz.classList.add('corrigiendo');
      await new Promise(r => setTimeout(r, 1500)); parar();
      mostrar(res, []);
    }
    raiz.querySelector('.cx-ej-chips').onclick = e => { const b = e.target.closest('[data-ejemplo]'); if (b) probarEjemplo(b.dataset.ejemplo); };

    function volver() {
      fotos = []; pintarMinis(); $('texto').value = ''; $('estado').textContent = '';
      $('trabajo').hidden = true; $('inicio').hidden = false; $('correccion').innerHTML = '';
      try { sessionStorage.removeItem('correccion'); } catch (e) {}
      raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    $('otra').onclick = volver;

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
