/* Cabecera, pie, tema, favoritos y utilidades compartidas */
(() => {
  const D = window.D;
  const pagina = location.pathname.split('/').pop() || 'index.html';

  // Safari 15 y anteriores no tienen form.requestSubmit() (lo usan «Enter para enviar» en varios sitios): se añade
  if (window.HTMLFormElement && !HTMLFormElement.prototype.requestSubmit) HTMLFormElement.prototype.requestSubmit = function () { const b = document.createElement('button'); b.type = 'submit'; b.hidden = true; this.appendChild(b); b.click(); b.remove(); };

  // Transiciones entre páginas: si el navegador corta una (por ejemplo, al redirigir a «Entrar»), no es un error
  // La tarjeta de un profe se convierte en su ficha, y al volver, al revés: la foto y el nombre llevan un view-transition-name
  // solo mientras dura el cambio (así no hay dos iguales). La mitad de la ficha está en el <head> de profe.html, que carga antes.
  // Sin soporte se queda el fundido de siempre; con «reducir movimiento», nada (estilo.css).
  const fichaDe = u => { try { const x = new URL(u); return /\/profe(\.html)?$/.test(x.pathname) ? x.searchParams.get('id') || '' : ''; } catch (e) { return ''; } };
  let conNombre = [], tarjetaPulsada = null;
  const nombrarVT = (foto, nombre) => {
    conNombre.forEach(x => { x.style.viewTransitionName = ''; }); conNombre = [];
    if (foto && nombre) { foto.style.viewTransitionName = 'profe-foto'; nombre.style.viewTransitionName = 'profe-nombre'; conNombre = [foto, nombre]; }
  };
  const nombrarTarjeta = id => {
    const l = [...document.querySelectorAll('.tarjeta-profe')].filter(t => t.dataset.id === id && t.getClientRects().length), t = l.includes(tarjetaPulsada) ? tarjetaPulsada : l[0];
    nombrarVT(t && t.querySelector('.tp-foto .cara'), t && t.querySelector('.tp-nombre'));
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('.tarjeta-profe a[href^="profe.html?id="]'); if (!a) return;
    tarjetaPulsada = a.closest('.tarjeta-profe');
    // La ficha espera a la base de datos: con esto enseña ya la foto y el nombre en su sitio
    try { sessionStorage.setItem('clasuno-ficha', JSON.stringify({ id: tarjetaPulsada.dataset.id, nombre: tarjetaPulsada.querySelector('.tp-nombre').textContent, cara: tarjetaPulsada.querySelector('.tp-foto .cara').outerHTML })); } catch (x) {}
  }, true);
  addEventListener('pagereveal', e => {
    const vt = e.viewTransition; if (!vt) return nombrarVT();
    vt.ready.catch(() => {}); vt.finished.catch(() => {});
    if (fichaDe(location.href)) return;
    const de = window.navigation && navigation.activation && navigation.activation.from, id = de ? fichaDe(de.url) : '';
    if (id) { nombrarTarjeta(id); vt.finished.catch(() => {}).then(() => nombrarVT()); } else nombrarVT();
  });
  addEventListener('pageswap', e => {
    const vt = e.viewTransition; if (!vt) return;
    vt.ready.catch(() => {}); vt.finished.catch(() => {});
    const a = e.activation && e.activation.entry ? e.activation.entry.url : '', id = fichaDe(a);
    if (fichaDe(location.href)) { if (/\/(buscar|panel)(\.html)?([?#]|$)/.test(a)) nombrarVT(document.querySelector('.retrato .cara'), document.querySelector('.ficha-cab h1')); }
    else if (id) nombrarTarjeta(id);
    vt.finished.catch(() => {}).then(() => nombrarVT());
  });

  // Tema guardado
  try { const t = localStorage.getItem('tema'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}

  const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 50 731 158" aria-hidden="true"><path d="M98.4 202.3C127.6 202.3 148.3 184.4 149 159.2H116.5C115.2 169.2 109 175.7 99.1 175.7C86.6 175.7 79.2 165.3 79.2 148.4C79.2 131.5 86.5 121.2 99.1 121.2C109 121.2 115.5 127.5 116.6 137.4H149C147.5 112.1 127.1 94.5 98.4 94.5C66.5 94.5 45.1 116.4 45.1 148.4C45.1 180.6 66.5 202.3 98.4 202.3ZM187.6 54.5H154V200H187.6ZM228.9 201.8C243.5 201.8 252.8 196.7 258.9 185.5H259.3V200H292.1V130.6C292.1 107.8 275.6 94.6 245.6 94.6C215.7 94.6 198.9 107.9 197.4 130.3H228.6C229.3 123.2 235.1 118.8 244.5 118.8C253.3 118.8 258.8 122.9 258.8 129.1V129.6C258.8 135.7 252.1 137.2 233.6 138.8C211.6 140.5 193.6 148 193.6 171.2C193.6 191.7 208.3 201.8 228.9 201.8ZM239.2 179.8C231 179.8 225.4 176 225.4 169.6C225.4 162.9 231.9 159.2 240.8 157.8C249.1 156.4 255.5 155.2 259.1 153.5V162.9C259.1 173 250.4 179.8 239.2 179.8ZM347.4 202.5C376.3 202.5 395.8 188.3 395.8 167.1C395.8 151.8 385.9 142.9 364.7 139L344 135.2C336.8 133.8 332.8 131 332.8 126.7C332.8 121.6 337.9 117.8 346.7 117.8C355.6 117.8 362 123.1 362.2 130.4H393.2C392.6 108.4 374.3 94.7 345.5 94.7C316.8 94.7 299.3 107.8 299.3 128.2C299.3 144.5 310.2 155 330.5 158.6L349.1 161.9C357.3 163.4 361.6 166.1 361.6 170.6C361.6 175.8 356.2 179.4 346.9 179.4C337 179.4 331.1 174.6 330.1 167H297C298.8 189 318.9 202.5 347.4 202.5ZM436 202.2C451.6 202.2 462 195.1 468.8 183.3V200H502V96.9H468.5V152.9C468.5 167 461.6 173.5 451 173.5C440.3 173.5 434.2 166.9 434.2 154.7V96.9H400.6V161.7C400.6 187.1 413.7 202.2 436 202.2ZM545.4 143.9C545.4 129.9 552.2 123.3 562.9 123.3C573.5 123.3 579.7 130 579.7 142.2V200H613.3V135.2C613.3 109.8 600.2 94.6 577.8 94.6C562.3 94.6 551.8 101.8 545 113.6V96.9H511.8V200H545.4ZM673 202.3C705.3 202.3 727.2 181.2 727.2 148.4C727.2 115.9 705.3 94.5 673 94.5C640.7 94.5 618.7 115.9 618.7 148.4C618.7 181.2 640.7 202.3 673 202.3ZM673 175.6C661.2 175.6 652.8 165.9 652.8 148.4C652.8 131.1 661.3 121.3 673 121.3C684.7 121.3 693.2 131.1 693.2 148.4C693.2 165.9 684.7 175.6 673 175.6Z" fill="currentColor"/><circle class="punto-logo" cx="747.9" cy="182.4" r="17.6" fill="#C8432A"/></svg>';

  // El icono de la marca (la C con el punto) delante del nombre. Va dibujado aquí mismo (el mismo de assets/marca/icono.svg)
  // y no como imagen aparte: así sale siempre, aunque el móvil no consiga descargar la imagen o esté sin conexión.
  let nMarca = 0;
  const iconoMarca = () => { const g = 'marca-g' + (++nMarca);
    return `<svg class="logo-icono" viewBox="0 0 120 120" width="28" height="28" aria-hidden="true" focusable="false"><defs><radialGradient id="${g}" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#1A1B20"/><stop offset="1" stop-color="#050607"/></radialGradient></defs><rect width="120" height="120" rx="27" fill="url(#${g})"/><path d="M74.84 38.42 A30 30 0 1 0 74.84 81.58" fill="none" stroke="#F2F3F5" stroke-width="20"/><circle cx="88" cy="60" r="11" fill="#D2492F"/></svg>`; };

  // Familias y visitantes ven lo de buscar profe; con una cuenta de profe, la cabecera lleva a lo suyo
  // «Herramientas» es un menú desplegable con lo que es gratis para todas las familias (con cuenta o sin ella)
  const ICO_NAV = d => `<svg class="ico-menu" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const HERRAMIENTAS = [
    ['deberes.html', 'Corregir deberes', 'Haz una foto: te dice en qué paso falla y te da una pista.', ICO_NAV('<path d="M3.5 12.5l3 3 5.5-6.5"/><path d="M12.5 20.5l.7-3 6.4-6.4a1.7 1.7 0 0 1 2.4 2.4l-6.4 6.4z"/>')],
    ['index.html#plan', 'Plan de estudio', 'Pon la fecha del examen y te lo reparte día a día.', ICO_NAV('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>')],
    ['juegos.html', 'Juegos de Uno', 'Para repasar de 1º a 6º de Primaria. Sin cuenta.', ICO_NAV('<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="15.5" cy="11.5" r=".9" fill="currentColor"/><circle cx="18" cy="13.8" r=".9" fill="currentColor"/>')]
  ];
  // Sin sesión: «Cómo se paga» y «Ayuda» están en el pie y en la hoja «Más» del móvil (menú corto, 19-dic-2026)
  const NAV = [
    ['buscar.html', 'Buscar profe'], ['grupos.html', 'Grupos de estudio'], ['kids.html', 'ClasUno Kids'],
    ['#herramientas', 'Herramientas', null, null, HERRAMIENTAS], ['ayuda.html', 'Ayuda']
  ];
  // Profe: su panel de inicio, su calendario y los mensajes (con icono); el perfil va en el botón de la derecha, con su foto
  const ICONO_MSJ = '<svg class="icono-nav" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"/><path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M8.5 8.5h7M8.5 11.5h4.5"/></svg>';
  const ICONO_INICIO = '<svg class="icono-nav" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/></svg>';
  const ICONO_CAL = '<svg class="icono-nav" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  const ICONO_PANEL = '<svg class="icono-nav" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>';
  const ICONO_AYUDA = '<svg class="icono-nav" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.3"/><circle cx="12" cy="16.8" r="1.1" fill="currentColor"/></svg>';
  // «Mi panel» agrupa el resto de secciones del profe (las del menú lateral)
  const SECCIONES_PANEL_PROFE = ['solicitudes', 'preparar', 'informe', 'estadisticas', 'alumnos', 'ingresos', 'ajustes'];
  const NAV_PROFE = [
    ['panel.html#inicio', 'Inicio', ICONO_INICIO], ['panel.html#calendario', 'Calendario', ICONO_CAL], ['panel.html#mensajes', 'Mensajes', ICONO_MSJ],
    ['panel.html#solicitudes', 'Mi panel', ICONO_PANEL, SECCIONES_PANEL_PROFE], ['ayuda.html', 'Ayuda', ICONO_AYUDA]
  ];
  // Alumno o familia con la sesión iniciada (mismo orden que la barra del móvil: Inicio, Buscar, Mensajes, Deberes): el Asistente IA (corrector) entra en la cabecera; «Cómo se paga» queda en el pie
  const NAV_FAMILIA = [
    ['panel.html#inicio', 'Inicio', ICONO_INICIO], ['buscar.html', 'Buscar profe'], ['panel.html#mensajes', 'Mensajes'], ['grupos.html', 'Grupos de estudio'], ['panel.html#corrector', 'Corregir deberes'], ['ayuda.html', 'Ayuda']
  ];
  const esProfe = () => { const s = sesion(); return !!(s && s.rol === 'profe'); };
  const actualNav = (h, grupo) => {
    const [p, hash] = h.split('#');
    if (grupo) return pagina === p && grupo.includes(location.hash.slice(1));
    if (h === 'panel.html#corrector' && pagina === 'deberes.html') return true;
    if (hash) return pagina === p && location.hash.slice(1) === hash;
    return h === pagina || (h === 'grupos.html' && pagina === 'grupo.html') || (h === 'kids.html' && pagina === 'juegos.html');
  };
  // «ClasUno Kids» lleva a Uno, la mascota, asomándose por encima de la palabra (se dibuja con assets/uno.js en ponerUnoNav)
  const enlacesNav = () => (esProfe() ? NAV_PROFE : sesion() ? NAV_FAMILIA : NAV).map(([h, t, ic, grupo, menu]) => {
    if (menu) {
      const id = 'menu-' + h.slice(1), dentro = menu.some(([m]) => m === pagina);
      return `<div class="nav-enlace nav-grupo"><button type="button" class="nav-abre" aria-expanded="false" aria-controls="${id}"${dentro ? ' data-actual' : ''}>${t}<svg class="nav-flecha" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="nav-menu" id="${id}"><p class="nav-menu-tit">Gratis para todas las familias</p>${menu.map(([m, mt, md, mi]) => `<a href="${m}"${m === pagina ? ' aria-current="page"' : ''}><span class="ico-menu-caja">${mi}</span><span><b>${mt}</b><small>${md}</small></span></a>`).join('')}</div></div>`;
    }
    const kids = h === 'kids.html';
    return `<a class="nav-enlace${ic ? ' con-icono' : ''}${kids ? ' nav-kids' : ''}" href="${h}"${actualNav(h, grupo) ? ' aria-current="page"' : ''}>${ic || ''}${t}${kids ? '<span class="uno-nav" aria-hidden="true"></span>' : ''}</a>`;
  }).join('');
  function ponerUnoNav() {
    const hueco = cab.querySelector('.uno-nav'); if (!hueco || hueco.firstChild) return;
    if (window.UNO) { hueco.innerHTML = UNO.svg(); return; }
    // Si la página aún se está leyendo, puede que ella misma cargue uno.js más abajo: se espera a que termine
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', ponerUnoNav, { once: true }); return; }
    if (document.querySelector('script[data-uno], script[src$="uno.js"]')) return;
    const s = document.createElement('script'); s.src = 'assets/uno.js'; s.dataset.uno = '1'; s.onload = ponerUnoNav; document.head.appendChild(s);
  }
  // «Dar clases» va aparte, justo a la izquierda del botón «Entrar»
  const darClases = `<a class="boton sec peq" href="dar-clases.html"${pagina === 'dar-clases.html' ? ' aria-current="page"' : ''}>Dar clases</a>`;
  const cab = document.createElement('header');
  cab.className = 'cab';
  cab.innerHTML = `<div class="envoltura">
    <a class="logo" href="index.html" aria-label="ClasUno, inicio">${iconoMarca()}${LOGO}</a>
    <a class="boton peq atajo-panel" href="panel.html" hidden></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav">Menú</button>
    <nav class="nav" id="nav">
      ${enlacesNav()}
      <button class="tema-btn" type="button" aria-label="Cambiar entre tema claro y oscuro"><svg class="ico-luna" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg><svg class="ico-sol" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg></button>
      ${darClases}
      <a class="boton sec peq boton-entrar" href="${sesion() ? 'panel.html' : 'entrar.html'}">${sesion() ? 'Mi panel' : 'Entrar'}</a>
    </nav></div>`;
  document.body.prepend(cab);
  // El sitio de la franja del lanzamiento, desde el principio: la rellena lanzamiento.js, que llega un poco después
  if (window.LANZA && LANZA.conFranja && LANZA.conFranja(pagina)) { const h = document.createElement('div'); h.className = 'franja-lz'; h.innerHTML = '<div class="envoltura"></div>'; cab.before(h); }
  // Enlace «Saltar al contenido»: solo se ve al llegar con el tabulador (teclado y lectores de pantalla)
  const principal = document.querySelector('main');
  if (principal) { const s = document.createElement('a'); s.className = 'saltar'; s.href = '#'; s.textContent = 'Saltar al contenido'; s.onclick = e => { e.preventDefault(); if (!principal.hasAttribute('tabindex')) principal.tabIndex = -1; principal.focus(); }; document.body.prepend(s); }
  const menu = cab.querySelector('.menu-btn'), nav = cab.querySelector('.nav');
  // Menús desplegables de la cabecera: se abren al pasar el ratón o al pulsar; se cierran al pulsar fuera o con Esc
  const cerrarMenus = (salvo) => cab.querySelectorAll('.nav-grupo.abierto').forEach(g => { if (g !== salvo) { g.classList.remove('abierto'); g.querySelector('.nav-abre').setAttribute('aria-expanded', 'false'); } });
  cab.addEventListener('click', e => {
    const b = e.target.closest('.nav-abre'); if (!b) return;
    const g = b.parentElement, abrir = !g.classList.contains('abierto');
    cerrarMenus(g); g.classList.toggle('abierto', abrir); b.setAttribute('aria-expanded', abrir);
  });
  document.addEventListener('click', e => { if (!e.target.closest('.nav-grupo')) cerrarMenus(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && cab.querySelector('.nav-grupo.abierto')) { const b = cab.querySelector('.nav-grupo.abierto .nav-abre'); cerrarMenus(); b && b.focus(); } });
  menu.onclick = () => { const a = nav.classList.toggle('abierto'); menu.setAttribute('aria-expanded', a); menu.textContent = a ? 'Cerrar' : 'Menú'; };
  cab.querySelector('.tema-btn').onclick = () => {
    const oscuro = getComputedStyle(document.documentElement).colorScheme === 'dark';
    const nuevo = oscuro ? 'light' : 'dark';
    const aplicar = () => { document.documentElement.dataset.theme = nuevo; try { localStorage.setItem('tema', nuevo); } catch (e) {} };
    if (document.startViewTransition) { const vt = document.startViewTransition(aplicar); vt.ready.catch(() => {}); vt.finished.catch(() => {}); } else aplicar();
  };

  const pie = document.createElement('footer');
  pie.className = 'pie';
  pie.innerHTML = `<div class="envoltura">
    <div class="cols">
      <div class="pila"><a class="logo" href="index.html" aria-label="ClasUno, inicio">${iconoMarca()}${LOGO}</a>
        <p class="suave">Clases particulares en tu barrio. Sin cuotas.</p></div>
      <div><h4>Familias</h4><ul><li><a href="buscar.html">Buscar profe</a></li><li><a href="grupos.html">Grupos de estudio</a></li><li><a href="kids.html">ClasUno Kids (Primaria)</a></li><li><a href="como-se-paga.html">Cómo se paga</a></li><li><a href="entrar.html?alta=familia">Crear cuenta</a></li><li><a href="panel.html#profes">Mi panel</a></li></ul></div>
      <div><h4>Gratis</h4><ul><li><a href="deberes.html">Corregir deberes</a></li><li><a href="index.html#plan">Plan de estudio</a></li><li><a href="juegos.html">Juegos de Uno</a></li></ul></div>
      <div><h4>Profes</h4><ul><li><a href="dar-clases.html">Dar clases</a></li><li><a href="kids.html#jovenes">Dar clases Kids</a></li><li><a href="alta-profe.html">Date de alta</a></li><li><a href="panel.html?rol=profe">Panel de profe</a></li></ul></div>
      <div><h4>Ayuda</h4><ul><li><a href="ayuda.html">Preguntas frecuentes</a></li><li><a href="ayuda.html#seguridad">Seguridad</a></li><li><a href="lanzamiento.html">Lanzamiento</a></li><li><a href="legal.html">Aviso legal y privacidad</a></li><li><a href="legal.html#cookies">Cookies</a></li><li><a href="mailto:gestion@clasuno.com">gestion@clasuno.com</a></li></ul></div>
    </div>
    <div class="base"><span>© 2026 · Madrid</span><span class="mono"></span></div></div>`;
  document.body.append(pie);


  // Animaciones comunes (apariciones, palabras, cifras, foco de luz…): assets/movimiento.js.
  // Mientras carga, observarApariciones() deja ver lo que haya con .aparece para que nada se quede oculto.
  window.observarApariciones = window.observarApariciones || (() => {});
  // Cabeceras de color y título en pequeño del móvil (el panel lo trae ya en su HTML)
  if (!window.MOVIL && !document.querySelector('script[src="assets/movil.js"]')) { const m = document.createElement('script'); m.src = 'assets/movil.js'; document.head.appendChild(m); }
  if (!window.MOV && !document.querySelector('script[data-movimiento]')) {
    const s = document.createElement('script'); s.src = 'assets/movimiento.js'; s.dataset.movimiento = '1';
    s.onerror = () => document.querySelectorAll('.aparece').forEach(n => n.classList.add('visto'));
    document.head.appendChild(s);
  }

  // Sesión simulada (en la versión real: Supabase Auth)
  function sesion() { try { return JSON.parse(localStorage.getItem('sesion') || 'null'); } catch (e) { return null; } }

  // Cursos que se eligen al crear la cuenta (y en Ajustes). Forman parte del perfil del alumno.
  const CURSOS = ['1º Primaria', '2º Primaria', '3º Primaria', '4º Primaria', '5º Primaria', '6º Primaria', '1º ESO', '2º ESO', '3º ESO', '4º ESO',
    '1º Bachillerato', '2º Bachillerato', 'FP Grado medio', 'FP Grado superior', 'Universidad', 'Adultos'];
  // «3º ESO» → «ESO» (el nivel con el que filtra el buscador)
  const nivelDeCurso = c => !c ? '' : /primaria/i.test(c) ? 'Primaria' : /\beso\b/i.test(c) ? 'ESO' : /bach/i.test(c) ? 'Bachillerato'
    : /^fp\b/i.test(c) ? 'FP' : /universidad/i.test(c) ? 'Universidad' : /adult/i.test(c) ? 'Adultos' : '';
  // Qué cursos se pueden elegir según la cuenta: Kids, solo Primaria; alumno adulto, sin Primaria; familia, todos menos «Adultos».
  // Es la única regla: la usan «Crear cuenta», Ajustes y «Avísame».
  const cursosDe = tipo => CURSOS.filter(c => tipo === 'kids' ? /primaria/i.test(c) : tipo === 'alumno' ? !/primaria/i.test(c) : c !== 'Adultos');
  const opcionesCurso = (tipo, sel = '') => { const l = cursosDe(tipo); return (l.includes(sel) ? '' : '<option value="">Elige el curso…</option>') + l.map(c => `<option ${c === sel ? 'selected' : ''}>${c}</option>`).join(''); };
  // ¿La cuenta es de Kids? Si alguno de los hijos ya pasó de Primaria, cuenta como familia normal
  const esKids = c => !!(c && c.kids) && (c.hijos || []).every(h => !h || !h.curso || /primaria/i.test(h.curso));
  // Lo que falla en la lista de hijos (o ''): nombre, curso, curso que no toca y nombres repetidos (las clases y los informes van por el nombre)
  function revisarHijos(hijos, tipo) {
    const l = hijos.filter(h => h.nombre || h.curso), sin = l.find(h => !h.nombre);
    if (!l.some(h => h.nombre)) return 'Escribe el nombre de al menos un hijo.';
    if (sin) return `Falta el nombre de tu hijo de ${sin.curso}.`;
    const falta = l.find(h => !h.curso); if (falta) return `Elige el curso de ${falta.nombre}.`;
    const mal = l.find(h => !cursosDe(tipo).includes(h.curso));
    if (mal) return tipo === 'kids' ? `ClasUno Kids es solo para Primaria y ${mal.nombre} va a ${mal.curso}. Elige «Soy madre, padre o tutor».` : `Elige otro curso para ${mal.nombre}: ${mal.curso} no vale aquí.`;
    const rep = l.find((h, i) => l.findIndex(x => x.nombre.toLowerCase() === h.nombre.toLowerCase()) !== i);
    return rep ? `Tienes dos hijos con el nombre ${rep.nombre}: añade una inicial para distinguirlos.` : '';
  }
  // Grupos: ¿hay alguien en la cuenta de ese nivel? Devuelve el motivo si no (o '' si encaja o no se sabe el curso)
  const delNivel = (h, curso) => !nivelDeCurso(curso) || !CURSOS.includes(h.curso) || nivelDeCurso(h.curso) === nivelDeCurso(curso);
  function noEncaja(curso) {
    const s = sesion() || {}, hijos = (s.hijos || []).filter(h => h && h.nombre);
    if (!hijos.length || hijos.some(h => delNivel(h, curso))) return '';
    return `El grupo es de ${curso} y ${s.rol === 'alumno' ? 'tú estás en ' + hijos[0].curso : hijos.length > 1 ? 'ninguno de tus hijos está en ese nivel' : hijos[0].nombre + ' va a ' + hijos[0].curso}. El curso se cambia en Ajustes.`;
  }
  // El curso guardado en el perfil: el del alumno o, en una familia, el de sus hijos (nivel solo si todos van al mismo)
  function cursoPerfil() {
    const s = sesion(); if (!s || s.rol === 'profe') return null;
    const todos = (s.hijos || []).filter(x => x && (x.nombre || x.curso));
    const h = todos.filter(x => CURSOS.includes(x.curso));
    // Si a alguno le falta el curso, no se adivina: mejor no filtrar
    if (!h.length || h.length < todos.length) return null;
    const niveles = [...new Set(h.map(x => nivelDeCurso(x.curso)))];
    return { curso: h.length === 1 ? h[0].curso : null, nivel: niveles.length === 1 ? niveles[0] : '', quien: h.length === 1 ? h[0].nombre : null, alumno: s.rol === 'alumno', todos: h };
  }

  const favs = () => { try { return JSON.parse(localStorage.getItem('favs') || '[]'); } catch (e) { return []; } };
  const alternarFav = id => { const f = favs(); const i = f.indexOf(id); i < 0 ? f.push(id) : f.splice(i, 1); try { localStorage.setItem('favs', JSON.stringify(f)); } catch (e) {} if (window.SUPA) SUPA.fav(id, i < 0).catch(e => tostada(i < 0 ? 'Guardado solo en este dispositivo: ' + e.message : e.message)); contarFavs(); return i < 0; };
  // Los últimos profes que ha mirado (solo en este navegador, 30 días): para «Sigue donde lo dejaste»
  const leerVistos = () => { try { return (JSON.parse(localStorage.getItem('profes-vistos')) || []).filter(x => x && x.id && Date.now() - x.t < 30 * 864e5); } catch (e) { return []; } };
  const ultimosVistos = () => leerVistos().map(x => x.id);
  const apuntarVisto = id => { try { localStorage.setItem('profes-vistos', JSON.stringify([{ id, t: Date.now() }, ...leerVistos().filter(x => x.id !== id)].slice(0, 8))); } catch (e) {} };
  // Los profes guardados se ven en Mi panel → Mis profes (ya no hay pestaña «Guardados» en la cabecera)
  const contarFavs = () => {};

  let tTost;
  // accion: { texto, al } pone un botón en el aviso («Deshacer»). Con una ventana abierta, el aviso va dentro de ella: si no, quedaría detrás
  const tostada = (txt, accion) => {
    if (window.SUPA && SUPA.sinRed() && /\b(null|undefined)\b/.test(txt)) txt = 'Sin conexión. Revisa internet y vuelve a intentarlo.';
    let t = document.querySelector('.tostada');
    if (!t) { t = document.createElement('div'); t.className = 'tostada'; t.setAttribute('role', 'status'); }
    const encima = [...document.querySelectorAll('dialog[open]')].filter(d => { try { return d.matches(':modal'); } catch (e) { return true; } }).pop() || document.body;
    if (t.parentNode !== encima) {
      t.classList.remove('ver'); encima.append(t);
      if (encima !== document.body) encima.addEventListener('close', () => { if (t.parentNode !== encima) return; const v = t.classList.contains('ver'); document.body.append(t); arriba(t); t.classList.toggle('ver', v); }, { once: true });
    }
    arriba(t);
    t.textContent = txt; requestAnimationFrame(() => t.classList.add('ver'));
    if (accion) { const b = document.createElement('button'); b.type = 'button'; b.textContent = accion.texto; b.onclick = e => { e.stopPropagation(); t.classList.remove('ver'); accion.al(); }; t.append(' ', b); }
    t.onclick = () => t.classList.remove('ver');
    // Cuanto más largo el aviso, más rato se queda (para que dé tiempo a leerlo); se quita tocándolo
    clearTimeout(tTost); tTost = setTimeout(() => t.classList.remove('ver'), Math.min(9000, Math.max(accion ? 6000 : 2800, String(txt).length * 75)));
  };
  function arriba(t) { if (!t.showPopover) return; t.popover = 'manual'; try { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch (e) {} }

  const iniciales = n => n.split(' ').map(s => s[0]).join('').slice(0, 2);
  const colorProfe = p => { const a = p.asig && p.asig[0] && D.asig(p.asig[0]); return a ? a.c : '#0B6B4C'; };
  const cara = (p, tam = '') => `<span class="cara ${tam}" style="background:${p.avatar ? `url(${p.avatar}) center/cover` : colorProfe(p)}">${p.avatar ? '' : iniciales(p.nombre)}${p.verificado ? '<span class="v" title="Comprobado por ClasUno"><svg width="11" height="11" viewBox="0 0 12 12"><path d="M2 6.5l2.5 2.5L10 3.5" stroke="#fff" stroke-width="2" fill="none"/></svg></span>' : ''}</span>`;
  const estrellas = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
  const coma = n => String(n).replace('.', ',');
  const modoTxt = m => ({ presencial: 'En persona', online: 'Online', ambas: 'En persona y online' })[m];
  const placa = (a, pulsada = false, extra = '') => `<button type="button" class="placa-calle" style="--c:${a.c}" aria-pressed="${pulsada}" data-asig="${a.id}" ${extra}>${a.nombre}</button>`;

  // ---------- Ciudad, zona y kilómetros ----------
  // Toda España: primero se elige la ciudad y luego la zona (datos en D.CIUDADES y D.ZONAS, assets/datos.js).
  const leerLS = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const guardarLS = (k, v) => { try { v == null || v === '' ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  // La ubicación que ha dado la familia con «Usar mi ubicación» (solo en este navegador, 30 días; nunca se envía a ningún sitio)
  const miUbicacion = () => { const u = leerLS('clasuno-ubicacion'); return u && typeof u.lat === 'number' && typeof u.lng === 'number' && Date.now() - (u.t || 0) < 30 * 864e5 ? u : null; };
  // Su zona: la última que eligió en el buscador o la de su cuenta
  const miZona = () => [leerLS('clasuno-zona'), (sesion() || {}).zona].find(z => z && window.D && D.zona(z)) || '';
  const miCiudad = () => { const z = miZona(), u = miUbicacion(), c = leerLS('clasuno-ciudad') || (sesion() || {}).ciudad;
    return z ? D.zona(z).ciudad : c && D.ciudad(c) ? c : u ? (D.zonaCercana(u.lat, u.lng) || {}).ciudad || 'madrid' : 'madrid'; };
  const recordarZona = (zona, ciudad) => { if (zona !== undefined) guardarLS('clasuno-zona', zona && D.zona(zona) ? zona : null); const c = zona && D.zona(zona) ? D.zona(zona).ciudad : ciudad; if (c && D.ciudad(c)) guardarLS('clasuno-ciudad', c); };
  // Desde dónde se cuentan los km: la zona elegida en el buscador; si no hay, su ubicación o su zona.
  // Si ha dado su ubicación y la zona elegida es la suya, se cuenta desde donde está de verdad (más exacto que el centro del barrio).
  const refKm = zonaElegida => {
    const u = miUbicacion();
    if (zonaElegida && D.zona(zonaElegida)) { const zc = u && D.zonaCercana(u.lat, u.lng); return zc && zc.id === zonaElegida ? u : zonaElegida; }
    return u || miZona() || null;
  };
  const ciudadDeRef = ref => !ref ? '' : typeof ref === 'string' ? (D.zona(ref) || {}).ciudad || '' : (D.zonaCercana(ref.lat, ref.lng) || {}).ciudad || '';
  // «a ~2,4 km», «a menos de 1 km», «en la misma zona». Lejos (otra ciudad) no se dice: ya sale la ciudad.
  const kmTxt = (ref, zonaId) => {
    if (!ref || !zonaId || !D.zona(zonaId)) return '';
    if (ref === zonaId) return 'en la misma zona';
    const k = D.kmEntre(ref, zonaId);
    return k > 60 ? '' : k < 1 ? 'a menos de 1 km' : `a ~${D.km(ref, zonaId)} km`;
  };
  // Lo mismo, dicho a la familia: «en tu zona», «a ~2,4 km de ti», «a menos de 1 km de ti»
  const kmDeTi = (ref, zonaId) => { const t = kmTxt(ref, zonaId); return t === 'en la misma zona' ? 'en tu zona' : t ? t + ' de ti' : ''; };
  // Une un desplegable de ciudad con el de zonas: al cambiar la ciudad, salen sus zonas (y se avisa con «change» en el de zonas).
  // vacia: el texto de la primera opción («Toda la ciudad», «Elige tu zona»…), o una función que recibe la ciudad.
  function enlazarCiudad(selC, selZ, { vacia = 'Elige tu zona', ciudad: cIni, extra = '', recordar = true } = {}) {
    const ordenadas = [...D.CIUDADES].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    selC.innerHTML = ordenadas.map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('');
    const zIni = selZ.value || selZ.dataset.valor || '';
    selC.value = (D.zona(zIni) && D.zona(zIni).ciudad) || (cIni && D.ciudad(cIni) ? cIni : '') || miCiudad();
    const llenar = val => {
      const c = D.ciudad(selC.value), zs = D.zonasDe(selC.value).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      selZ.innerHTML = `<option value="">${esc(typeof vacia === 'function' ? vacia(c) : vacia)}</option>` + zs.map(z => `<option value="${z.id}">${esc(z.nombre)}</option>`).join('') + extra;
      selZ.value = [...selZ.options].some(o => o.value === val) ? val : '';
    };
    llenar(zIni);
    selC.addEventListener('change', () => { if (recordar) recordarZona(undefined, selC.value); llenar(''); selZ.dispatchEvent(new Event('change', { bubbles: true })); });
    return {
      ciudad: () => selC.value,
      poner: id => { const z = D.zona(id); if (z && selC.value !== z.ciudad) { selC.value = z.ciudad; llenar(id); } else selZ.value = id || ''; },
      ponerCiudad: cid => { if (D.ciudad(cid) && selC.value !== cid) { selC.value = cid; llenar(''); } }
    };
  }
  // «Usar mi ubicación»: pide la ubicación al navegador y devuelve la zona más cercana (la ubicación se queda en este navegador)
  const usarUbicacion = () => new Promise((ok, mal) => {
    if (!navigator.geolocation) return mal(new Error('Este navegador no puede dar la ubicación'));
    navigator.geolocation.getCurrentPosition(p => {
      const u = { lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4), t: Date.now() };
      guardarLS('clasuno-ubicacion', u);
      const z = D.zonaCercana(u.lat, u.lng);
      ok({ ...u, zona: z && D.kmEntre(u, z.id) < 40 ? z.id : '', ciudad: z ? z.ciudad : '' });
    }, e => mal(new Error(e.code === 1 ? 'No has dado permiso para ver tu ubicación' : 'No se ha podido saber dónde estás')), { timeout: 10000, maximumAge: 600000 });
  });

  // zonaRef: desde dónde contar los km (si no, su ubicación o su zona). ciudadCtx: la ciudad que se está mirando (no se repite en la tarjeta).
  // Los km son siempre desde la familia («a ~2 km de ti»). Si no sabemos dónde está, no se ponen (el buscador le ofrece dar su ubicación).
  // sinKm: para la vista previa del propio profe («Así te verán las familias»), donde los km no tienen sentido.
  // comparar: añade el botón «Comparar» (solo en el buscador).
  // compacta: cara, nombre y precio arriba y lo demás a todo el ancho (como en el móvil), para columnas estrechas como las vistas previas
  const tarjetaProfe = (p, zonaRef, ciudadCtx, { sinKm = false, comparar = false, compacta = false } = {}) => {
    const z = p.zona ? D.zona(p.zona) : null;
    const ref = sinKm ? null : refKm(zonaRef), dist = z && ref ? kmDeTi(ref, p.zona) : '';
    // De otra ciudad (buscando en esta): para esta familia solo puede ser online
    const fuera = z && ciudadCtx && z.ciudad !== ciudadCtx;
    const lugar = fuera ? `Online, desde ${D.ciudad(z.ciudad).nombre}` : z ? `${D.lugar(p.zona, ciudadCtx || ciudadDeRef(ref))}${dist ? ` · ${dist}` : ''}` : 'Online';
    const fav = favs().includes(p.id);
    // Para comparar de un vistazo: qué enseña (píldoras con su color), a qué cursos (escalera) y qué días tiene hueco
    const asigs = (p.asig || []).map(a => D.asig(a)).filter(Boolean);
    const DN = { L: 'lun', M: 'mar', X: 'mié', J: 'jue', V: 'vie', S: 'sáb', D: 'dom' };
    const dias = Object.keys(DN).filter(d => (p.libre || []).some(x => x[0] === d));
    // Sellos (lo que destaca) en color; los datos prácticos, en una línea discreta con iconos
    // La promoción de su primera clase (gratis o con descuento), bien a la vista arriba de la tarjeta, con lo que se paga.
    // «A prueba» es lo de casi todos y «precio normal» no es promoción: esas no salen aquí (sí en su ficha).
    const pr = window.D && D.primera ? D.primera(p) : {}, euros = n => (Number.isInteger(n) ? String(n) : n.toFixed(2)).replace('.', ',');
    const conDto = pr.tipo === 'descuento' && p.precio ? Math.round(p.precio * pr.factor * 100) / 100 : 0;
    const promo = pr.tipo === 'gratis' ? `<p class="tp-promo">${icono('regalo')}<span><b>Primera clase gratis</b></span></p>`
      : pr.tipo === 'descuento' ? `<p class="tp-promo">${icono('regalo')}<span><b>Primera clase con un ${pr.pct} % menos</b> <span class="tp-promo-sub">${conDto ? `${euros(conDto)} € en vez de <s>${p.precio} €</s>` : 'Más barata la primera vez'}</span></span></p>` : '';
    // Logros (objetivos cumplidos): van junto al nombre como un plus, no mezclados con los datos prácticos
    const rapido = p.respondeMin != null ? p.respondeMin < 120 : /^(1 h|menos de una hora|una o dos horas)$/.test(p.responde || '');
    const logros = [
      p.ranking && z && zonaRef === p.zona ? `<li class="tp-logro oro" title="Entre los 3 mejor valorados de ${z.nombre} en las reseñas de los últimos 30 días">${icono('trofeo')}<span>Nº ${p.ranking.puesto} en ${z.nombre} este mes</span></li>` : '',
      p.responde && rapido ? `<li class="tp-logro" title="Lo que suele tardar en contestar">${icono('rayo')}<span>Responde en ${p.responde}</span></li>` : ''].filter(Boolean).join('');
    // Lo práctico, en líneas con su icono: a qué cursos, dónde y cómo (juntos), si hace grupos y qué días tiene hueco
    const modo = modoTxt(p.modo), donde = !z || fuera ? lugar : `${lugar} · ${modo}`;
    const cursos = (p.niveles || []).filter(Boolean);
    const dato = (ic, nom, val) => `<li>${icono(ic)}<span class="oculto">${nom}: </span><span>${val}</span></li>`;
    const datos = [
      cursos.length ? dato('clases', 'Cursos', esc(cursos.join(' · '))) : '',
      p.grupos ? dato('grupos', 'Grupos de estudio', 'Hace grupos') : '',
      dato(z ? 'pin' : 'portatil', 'Dónde', donde),
      p.responde && !rapido ? dato('mensajes', 'Contesta', `Responde en ${p.responde}`) : ''].filter(Boolean).join('');
    const huecos = p.completo ? '<span>Sin huecos ahora</span>' : dias.length
      ? `<ol class="tp-dias" aria-label="Días con huecos: ${dias.map(d => DN[d]).join(', ')}">${Object.keys(DN).map(d => `<li class="${dias.includes(d) ? 'si' : ''}" aria-hidden="true">${d}</li>`).join('')}</ol>` : '';
    const nom = p.nombre.split(' ')[0];
    return `<article class="hoja tarjeta-profe${compacta ? ' compacta' : ''}" data-id="${p.id}">
      <span class="tp-foto" style="--c1:${colorProfe(p)}">${cara(p)}</span>
      <div class="tp-cuerpo">
        <h3 class="tp-nombre"><a class="enlace-tarjeta" href="profe.html?id=${p.id}">${p.nombre}</a></h3>
        <p class="tp-estudios">${p.estudios}${p.experiencia ? ` · ${p.experiencia} ${p.experiencia === 1 ? 'año' : 'años'} dando clase` : ''}</p>
      </div>
      <div class="precio"><span class="tp-precio">${p.precio} €<small>la hora</small></span><span class="tp-nota">${p.nota && p.nResenas ? `<span class="tp-estrella"><span class="estrellas">★</span> ${coma(p.nota)}</span> <span class="suave" title="${p.nResenas} ${p.nResenas === 1 ? 'reseña' : 'reseñas'}">(${p.nResenas})</span>` : '<span class="etiqueta naranja">Nuevo</span>'}</span></div>
      <div class="tp-medio">
        ${logros ? `<ul class="tp-logros" aria-label="Logros">${logros}</ul>` : ''}
        ${asigs.length ? `<ul class="tp-asig" aria-label="Asignaturas">${asigs.map(a => `<li style="--c:${a.c}">${iconoAsig(a.id)}${esc(a.nombre)}</li>`).join('')}${cursos.includes('Primaria') ? '<li class="tp-kids">Kids</li>' : ''}</ul>` : ''}
      </div>
      <div class="tp-abajo">
        ${promo}
        ${compacta && p.corta ? `<p class="tp-frase">${p.corta}</p>` : ''}
        <ul class="tp-ficha">${datos}</ul>
        ${huecos ? `<div class="tp-huecos" title="Días con huecos libres en su horario">${icono('calendario')}${huecos}</div>` : ''}
        ${comparar ? `<label class="tp-comparar"><input type="checkbox" data-comparar="${p.id}"> Comparar</label>` : ''}
        <p class="acciones-tarjeta">
          <a class="boton peq tp-ver" href="profe.html?id=${p.id}">Ver perfil</a>
          <a class="boton sec peq" href="panel.html?chat=${p.id}" aria-label="Escribir a ${nom}">Escribir</a>
          <button class="boton sec peq tp-fav" type="button" aria-label="Guardar a ${nom}" data-fav="${p.id}" data-fav-txt aria-pressed="${fav}">${textoFav(fav)}</button>
        </p>
      </div>
    </article>`;
  };
  // «Tu primera clase con cada familia nueva» (alta de profe y Mi perfil): a prueba, con descuento, gratis o precio normal.
  // est = { primera, primeraPct } (se cambia ahí mismo); precio() = su precio por hora, para el ejemplo. Devuelve pintar() para repintar.
  const elegirPrimera = (nodo, est, { precio, cambio } = {}) => {
    if (!D.PRIMERA[est.primera]) est.primera = 'prueba';
    const SUB = { prueba: 'Si no encaja, no la pagan', descuento: 'Más barata', gratis: 'No se cobra', normal: 'Sin prueba' };
    const pintar = () => {
      const pr = D.primera(est), base = precio ? +precio() || 0 : 0;
      const ej = base && pr.tipo === 'descuento' ? ` Con tu precio, la primera clase saldría a ${(n => (Number.isInteger(n) ? String(n) : n.toFixed(2)).replace('.', ','))(Math.round(base * pr.factor * 100) / 100)} € en vez de ${base} €.` : '';
      nodo.innerHTML = `<div class="op-primera" role="radiogroup" aria-label="Tu primera clase">${Object.entries(D.PRIMERA).map(([k, o]) =>
          `<button class="eleccion peq" type="button" role="radio" data-primera="${k}" aria-checked="${est.primera === k}"><b>${o.nombre}</b><small>${SUB[k]}</small></button>`).join('')}</div>
        ${est.primera === 'descuento' ? `<div class="pct-primera" aria-label="Cuánto descuento">${D.PCT_PRIMERA.map(n => `<button type="button" data-pct="${n}" aria-pressed="${pr.pct === n}">−${n} %</button>`).join('')}</div>` : ''}
        <p class="ayuda-primera">${D.PRIMERA[est.primera].ayuda}${ej} La primera clase es siempre de 60 minutos y una sola vez por familia.</p>`;
    };
    nodo.addEventListener('click', e => {
      const b = e.target.closest('[data-primera]'), c = e.target.closest('[data-pct]');
      if (b) { est.primera = b.dataset.primera; if (est.primera === 'descuento' && !D.PCT_PRIMERA.includes(+est.primeraPct)) est.primeraPct = 20; }
      else if (c) est.primeraPct = +c.dataset.pct;
      else return;
      pintar(); if (cambio) cambio();
    });
    pintar();
    return pintar;
  };
  // Sala de clase online (enlaces con data-sala): se abre en su propia pestaña, fuera de la web, y la web sigue en la suya.
  // Si la sala ya está abierta en otra pestaña, solo se trae al frente (no se corta la llamada).
  // En la app nativa y en el iPhone con la web instalada se abre en la misma (fuera perderían la sesión).
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-sala]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (document.documentElement.classList.contains('app-nativa') || navigator.standalone === true) return;
    e.preventDefault();
    const w = window.open('', 'clasuno-sala');
    if (!w) { location.href = a.href; return; } // el navegador ha bloqueado la pestaña: se entra aquí mismo
    let ya = false;
    try { const u = new URL(w.location.href), d = new URL(a.href, location.href); ya = u.pathname === d.pathname && u.search === d.search; } catch (x) {}
    if (!ya) w.location.href = a.href;
    w.focus();
  });

  // ---------- Grupos: cuándo os viene bien (varios días y franjas; el día fijo se pone cuando hay profe) ----------
  // Formato corto «LXJ|tn»: días L M X J V S D, barra, franjas m (mañana) t (tarde) n (última hora). Vacío = lo decidís con el profe.
  const DIAS_G = [['L', 'lunes', 'Lun'], ['M', 'martes', 'Mar'], ['X', 'miércoles', 'Mié'], ['J', 'jueves', 'Jue'], ['V', 'viernes', 'Vie'], ['S', 'sábado', 'Sáb'], ['D', 'domingo', 'Dom']];
  const FRANJAS_G = [['m', 'Mañana', '9 a 14 h', 'por la mañana'], ['t', 'Tarde', '16 a 20 h', 'por la tarde'], ['n', 'Última hora', '20 a 22 h', 'a última hora']];
  const leerCuando = c => { const [d = '', f = ''] = String(c || '').split('|'); return { d: DIAS_G.map(x => x[0]).filter(x => d.includes(x)), f: FRANJAS_G.map(x => x[0]).filter(x => f.includes(x)) }; };
  function cuandoGrupo(c) {
    const { d, f } = leerCuando(c); if (!d.length && !f.length) return '';
    const y = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0] || '';
    const dTxt = d.length === 7 ? 'cualquier día' : d.join('') === 'LMXJV' ? 'entre semana' : d.join('') === 'SD' ? 'el fin de semana' : y(d.map(x => DIAS_G.find(z => z[0] === x)[1]));
    const fTxt = f.length === 3 ? '' : y(f.map(x => FRANJAS_G.find(z => z[0] === x)[3]));
    return [dTxt, fTxt].filter(Boolean).join(', ');
  }
  // El selector: una fila con los siete días (como una semana del calendario) y las tres franjas. Se pueden marcar varios.
  function selectorCuando(valor, nombre = 'cuando', dis = '') {
    const { d, f } = leerCuando(valor);
    return `<fieldset class="cuando-g" data-cuando-g ${dis}>
      <legend>¿Cuándo os viene bien? <span class="opcional">opcional · puedes marcar varios</span></legend>
      <div class="cg-dias" role="group" aria-label="Días que os vienen bien">${DIAS_G.map(([k, n, c]) => `<button type="button" data-cg-d="${k}" aria-pressed="${d.includes(k)}" aria-label="${n}" ${dis}><span aria-hidden="true">${c}</span></button>`).join('')}</div>
      <div class="cg-franjas" role="group" aria-label="Franjas que os vienen bien">${FRANJAS_G.map(([k, n, h]) => `<button type="button" data-cg-f="${k}" aria-pressed="${f.includes(k)}" ${dis}><b>${n}</b><small>${h}</small></button>`).join('')}</div>
      <input type="hidden" name="${nombre}" value="${esc(valor || '')}">
      <p class="cg-nota" aria-live="polite">${notaCuando(valor)}</p></fieldset>`;
  }
  const notaCuando = v => cuandoGrupo(v) ? `Os viene bien <b>${esc(cuandoGrupo(v))}</b>. El día y la hora exactos, con el profe, según sus huecos.` : 'Sin marcar nada, lo decidís con el profe, según sus huecos.';
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cg-d],[data-cg-f]'), fs = b && b.closest('[data-cuando-g]'); if (!fs || b.disabled) return;
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    const on = s => [...fs.querySelectorAll(s + '[aria-pressed="true"]')].map(x => x.dataset.cgD || x.dataset.cgF).join('');
    const d = on('[data-cg-d]'), f = on('[data-cg-f]'), v = d || f ? d + '|' + f : '';
    const inp = fs.querySelector('input[type="hidden"]'); inp.value = v; fs.querySelector('.cg-nota').innerHTML = notaCuando(v);
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  });

  // ---------- Sin cuenta, la web es una vista previa ----------
  // Se puede mirar todo (profes, grupos, precios, herramientas), pero lo que es tratar con otras personas
  // (pedir clase, escribir a un profe, crear un grupo o unirse, pedir aviso de hueco) pide crear la cuenta antes.
  // En la maqueta (localhost o ?demo=1) no se pide: es para enseñar la web con datos de ejemplo.
  const conCuenta = () => !!(window.SUPA && SUPA.usuario && SUPA.usuario()) || !!(sesion() && sesion().real);
  const vistaPrevia = () => !window.MAQUETA && !conCuenta();
  function pideCuenta(que, volver) {
    const vuelta = encodeURIComponent(volver || (location.pathname.split('/').pop() || 'index.html') + location.search + location.hash);
    let d = document.getElementById('dlgCuenta');
    if (!d) { d = document.createElement('dialog'); d.id = 'dlgCuenta'; d.className = 'dlg-cuenta'; d.setAttribute('aria-labelledby', 'dlgCuentaTit'); document.body.append(d); }
    d.innerHTML = `<button class="dlg-cerrar" type="button" aria-label="Cerrar" data-cerrar-cuenta>×</button><div class="dlg-cuerpo">
      <span class="dc-ico" aria-hidden="true">${icono('persona', '')}</span>
      <h2 id="dlgCuentaTit">Para ${esc(que || 'seguir')}, crea tu cuenta.</h2>
      <p class="suave">Es gratis y se hace en un minuto. Sin cuenta puedes ver profes, grupos y precios; para hablar con profes y otras familias, hace falta entrar.</p>
      <p class="dc-botones"><a class="boton" href="entrar.html?alta=familia&volver=${vuelta}">Crear cuenta gratis</a><a class="boton sec" href="entrar.html?volver=${vuelta}">Ya tengo cuenta</a></p></div>`;
    d.querySelector('[data-cerrar-cuenta]').onclick = () => d.close();
    d.onclick = e => { if (e.target === d) d.close(); };
    if (!d.open) d.showModal();
    return true;
  }
  // Enlaces y botones que necesitan cuenta: los chats (…chat=…), los grupos por dentro (grupo.html) y lo marcado con data-con-cuenta="qué es"
  const QUE_CUENTA = a => a.dataset.conCuenta || (/chat=/.test(a.getAttribute('href') || '') ? 'escribir a un profe' : /grupo\.html/.test(a.getAttribute('href') || '') ? 'entrar en un grupo' : 'seguir');
  document.addEventListener('click', e => {
    if (!vistaPrevia()) return;
    const a = e.target.closest('[data-con-cuenta],a[href*="chat="],a[href^="grupo.html"]');
    if (!a || a.closest('.iphone,.portatil,[aria-hidden="true"]') || a.disabled) return;
    // Para escribir a un profe antes de que se pueda, crear la cuenta no basta: lo explica lanzamiento.js. Después, al volver, se abre ese chat
    const chat = /chat=/.test(a.getAttribute('href') || '');
    if (chat && window.LANZA && !LANZA.abierto() && Date.now() < LANZA.ANTICIPADO) { e.preventDefault(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
    pideCuenta(QUE_CUENTA(a), chat ? a.getAttribute('href') : undefined);
  }, true);
  document.addEventListener('submit', e => {
    const f = e.target.closest('form[data-con-cuenta]');
    if (!f || !vistaPrevia()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    pideCuenta(f.dataset.conCuenta);
  }, true);

  // Los chats son entre familias y profes: con cuenta de profe no se escribe a otro profe.
  // Los botones «Escribir a…» (panel.html?chat=…) se ocultan con CSS (html[data-cuenta="profe"]); esto cubre cualquier enlace que quede.
  // La base de datos tampoco lo deja (supabase/18-profes-no-se-escriben.sql).
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="chat="]');
    if (!a || tipoCuenta() !== 'profe') return;
    e.preventDefault(); e.stopImmediatePropagation();
    tostada('Con una cuenta de profe no se puede escribir a otros profes');
  }, true);

  // Delegación: botones de favorito en cualquier página
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fav]'); if (!b) return;
    e.preventDefault();
    const id = b.dataset.fav, on = alternarFav(id);
    // Todos los botones de ese profe en la página (corazón y botón «Guardar») a la vez
    const pintarFav = on => document.querySelectorAll(`[data-fav="${id}"]`).forEach(x => {
      x.setAttribute('aria-pressed', on);
      x.innerHTML = x.hasAttribute('data-fav-txt') ? textoFav(on) : icoCorazon(on);
    });
    pintarFav(on);
    b.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 350, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    if (on) tostada('Guardado en Mi panel › Mis profes');
    else tostada('Quitado de tus guardados', { texto: 'Deshacer', al: () => { if (!favs().includes(id)) alternarFav(id); pintarFav(true); document.dispatchEvent(new CustomEvent('favs')); } });
  });

  // Favoritos traídos de la cuenta (supa.js → sincronizarFavs): los corazones que ya están en la página se ponen al día
  document.addEventListener('favs', () => {
    const l = favs(); contarFavs();
    document.querySelectorAll('[data-fav]').forEach(x => {
      const on = l.includes(x.dataset.fav); if (x.getAttribute('aria-pressed') === String(on)) return;
      x.setAttribute('aria-pressed', on); x.innerHTML = x.hasAttribute('data-fav-txt') ? textoFav(on) : icoCorazon(on);
    });
  });

  // ---------- Los huecos («L16») van en la hora del profe ----------
  // La de la península o, si da clase en Canarias, la de allí. Así la clase se guarda en su instante exacto aunque el móvil esté en otra hora.
  const husoDe = p => { const z = p && p.zona && window.D && D.zona(p.zona); return z && ['las-palmas', 'santa-cruz'].includes(z.ciudad) ? 'Atlantic/Canary' : 'Europe/Madrid'; };
  const partesEn = (d, tz) => { const o = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(d).forEach(x => { o[x.type] = +x.value; }); return o; };
  const enHuso = (a, m, d, h, tz) => { const u = Date.UTC(a, m - 1, d, h), p = partesEn(new Date(u), tz); return new Date(u - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - u)); };
  // Los próximos 7 días con sus horas: [{ letra, nombre, num, horas: [{ h, fecha, libre }] }]. Una hora ya pasada no está libre.
  function semanaHuecos(p, desde = new Date()) {
    const tz = husoDe(p), hoy = partesEn(desde, tz), horas = [...new Set([...D.HORAS, ...p.libre.map(x => +x.slice(1))])].sort((a, b) => a - b);
    return Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(hoy.year, hoy.month - 1, hoy.day + i, 12))).map(d => ({ d, letra: 'DLMXJVS'[d.getUTCDay()] })).filter(x => D.DIAS.includes(x.letra)).map(({ d, letra }) => ({
      letra, nombre: d.toLocaleDateString('es-ES', { weekday: 'short', timeZone: 'UTC' }).replace('.', ''), num: d.getUTCDate(),
      horas: horas.map(h => { const fecha = enHuso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), h, tz); return { h, fecha, libre: p.libre.includes(letra + h) && fecha > desde }; })
    }));
  }
  // Aviso cuando la hora del profe no es la del móvil: «hora peninsular» / «hora de Canarias»
  const avisoHuso = p => { const tz = husoDe(p), d = new Date(), q = partesEn(d, tz); return q.hour === d.getHours() && q.minute === d.getMinutes() ? '' : tz === 'Atlantic/Canary' ? 'hora de Canarias' : 'hora peninsular'; };

  // Con varios hijos, ¿para cuál es? Si solo hay uno (o solo uno va a ese curso), ese. Devuelve su nombre, null (sin hijos) o undefined si se cierra sin elegir.
  function elegirHijo(curso) {
    const hijos = ((sesion() || {}).hijos || []).filter(h => h && h.nombre && (!curso || delNivel(h, curso))), del = curso ? hijos.filter(h => h.curso === curso) : [];
    if (hijos.length < 2) return Promise.resolve(hijos[0] ? hijos[0].nombre : null);
    if (del.length === 1) return Promise.resolve(del[0].nombre);
    return new Promise(si => {
      const d = document.createElement('dialog'); d.className = 'dlg-cuenta dlg-hijo'; d.setAttribute('aria-label', '¿Para quién es?');
      d.innerHTML = `<button class="dlg-cerrar" type="button" aria-label="Cerrar">×</button><div class="dlg-cuerpo"><h2>¿Para quién es?</h2><p class="dc-botones">${hijos.map((h, i) => `<button type="button" class="boton sec" data-i="${i}">${esc(h.nombre)}${h.curso ? ` · ${esc(h.curso)}` : ''}</button>`).join('')}</p></div>`;
      let r; d.onclick = e => { const b = e.target.closest('[data-i]'); if (b) r = hijos[+b.dataset.i].nombre; if (b || e.target === d || e.target.closest('.dlg-cerrar')) d.close(); };
      d.onclose = () => { d.remove(); si(r); };
      document.body.append(d); d.showModal();
    });
  }

  const param = k => new URLSearchParams(location.search).get(k);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // Cuenta animada para cifras
  const contar = (nodo, fin, dur = 900, suf = '') => {
    const ini = parseFloat(nodo.dataset.v || 0), t0 = performance.now();
    nodo.dataset.v = fin;
    const paso = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); nodo.textContent = Math.round(ini + (fin - ini) * e).toLocaleString('es-ES') + suf; if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  };

  // Con la sesión iniciada, «Mi panel» pasa a ser lo principal de la cabecera (con tu inicial) y «Dar clases» se quita
  // Vuelve a pintar los enlaces de la cabecera (cambian al entrar como profe o al salir)
  function pintarNav() {
    const nav = cab.querySelector('.nav'), tema = cab.querySelector('.tema-btn'); if (!nav || !tema) return;
    nav.querySelectorAll('.nav-enlace').forEach(a => a.remove());
    tema.insertAdjacentHTML('beforebegin', enlacesNav());
    ponerUnoNav();
  }
  window.addEventListener('hashchange', () => pintarCuenta());
  function pintarCuenta() {
    pintarNav();
    pintarBarra();
    const s = sesion(), b = cab.querySelector('.boton-entrar'), dc = cab.querySelector('.nav a[href="dar-clases.html"]'), atajo = cab.querySelector('.atajo-panel');
    // Con cuenta, «Inicio» es el de tu panel: la portada de presentación es solo para quien no ha entrado (index.html, en su cabecera)
    if (s && window.irAlPanel && irAlPanel()) return;
    document.querySelectorAll('a[href="index.html"],a[href="/index.html"],a[href="index.html#plan"],a[data-portada]').forEach(a => {
      const h = a.dataset.portada || a.getAttribute('href'); a.dataset.portada = h;
      a.setAttribute('href', !s ? h : /#plan$/.test(h) && s.rol !== 'profe' ? 'panel.html#plan' : 'panel.html#inicio');
    });
    if (!b) return;
    if (dc) dc.hidden = !!s;
    // En el móvil, «Mi panel» sale fuera del menú, siempre a la vista
    if (atajo) atajo.hidden = !s;
    if (!s) { b.textContent = 'Entrar'; b.href = 'entrar.html'; b.classList.remove('con-cuenta'); return; }
    // Tu foto (si la hay) o tu inicial. El profe va a su perfil; la familia, a su panel.
    const profe = s.rol === 'profe';
    b.href = profe ? 'panel.html#perfil' : 'panel.html';
    b.classList.add('con-cuenta');
    const ava = s.avatar && /^https:\/\//.test(s.avatar)
      ? `<span class="ava-mini foto" aria-hidden="true" style="background-image:url('${esc(s.avatar)}')"></span>`
      : `<span class="ava-mini" aria-hidden="true">${esc((s.nombre || '?').trim().charAt(0).toUpperCase() || '?')}</span>`;
    b.innerHTML = ava + (profe ? 'Perfil' : 'Mi panel');
    if (profe && pagina === 'panel.html' && location.hash === '#perfil') b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    if (atajo) { atajo.href = b.href; atajo.innerHTML = b.innerHTML; atajo.classList.add('con-cuenta'); }
  }

  // ---------- En el móvil y la tableta, la web funciona como una app ----------
  // Barra inferior con iconos (Inicio, Mensajes, Calendario…) y una hoja «Más» con el resto de secciones.
  // Arriba quedan el logo y, con la sesión iniciada, los avisos y tu foto. Se ve hasta 1080 px de ancho.
  const ico = (d, cls = 'ico-app') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICO = {
    inicio: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
    buscar: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    mensajes: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/><path d="M8.5 8.5h7M8.5 11.5h4.5"/>',
    calendario: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    foto: '<path d="M4 7.500h3.200L9 5h6l1.800 2.500H20A1.500 1.500 0 0 1 21.500 9v9.500A1.500 1.500 0 0 1 20 20H4a1.500 1.500 0 0 1-1.500-1.500V9A1.500 1.500 0 0 1 4 7.500z"/><circle cx="12" cy="13.500" r="3.600"/>',
    plan: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.500 6 1.200 1.200L7 4.800M3.500 12l1.200 1.200L7 10.800M3.500 18l1.200 1.200L7 16.800"/>',
    juego: '<rect x="2.500" y="7" width="19" height="11" rx="5.500"/><path d="M7.500 10.500v4M5.500 12.500h4"/><circle cx="15.500" cy="11.500" r="1" fill="currentColor"/><circle cx="17.500" cy="13.500" r="1" fill="currentColor"/>',
    mas: '<circle cx="5.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor"/>',
    grupos: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M15.9 14.4c2.3-.3 4.2 1.3 4.6 4.6"/>',
    ia: '<path d="M3.5 12.5l3 3 5.5-6.5"/><path d="M12.5 20.5l.7-3 6.4-6.4a1.7 1.7 0 0 1 2.4 2.4l-6.4 6.4z"/>',
    persona: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/>',
    informes: '<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5H7a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5"/>',
    seguimiento: '<path d="M4 19.5h16"/><path d="M5.5 15.5l4-4.5 3.5 3 5.5-6.5"/>',
    pagos: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 14.5h3"/>',
    ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    ayuda: '<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.6a2.4 2.4 0 0 1 4.7.8c0 1.7-2.4 2-2.4 3.7"/><circle cx="12" cy="17" r=".5" fill="currentColor"/>',
    tema: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
    solicitudes: '<path d="M3.5 13.5 6 5.5h12l2.5 8V19a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z"/><path d="M3.5 13.5h5a3.5 3.5 0 0 0 7 0h5"/>',
    preparar: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 13.5h7M8.5 17h4"/>',
    escribir: '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14.5 7.5l3 3"/>',
    ingresos: '<circle cx="12" cy="12" r="8.5"/><path d="M15 8.9a3.6 3.6 0 1 0 0 6.2M7.8 11h5.4M7.8 13.4h5.4"/>',
    entrar: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 8l4 4-4 4M14 12H4"/>',
    clases: '<path d="M2.5 9 12 5l9.5 4-9.5 4z"/><path d="M6.5 11v4.5c1.5 1.4 3.5 2.1 5.5 2.1s4-.7 5.5-2.1V11M21.5 9v5"/>',
    campana: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    instalar: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M12 7.5v7M9 11.5l3 3 3-3M10.5 18.5h3"/>',
    flecha: '<path d="m9 6 6 6-6 6"/>',
    // Iconos para dentro del texto (en vez de emojis): U.icono('pin')
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
    candado: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
    mundo: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5z"/>',
    portatil: '<rect x="4.5" y="5" width="15" height="10.5" rx="1.5"/><path d="M2.5 19h19"/>',
    regalo: '<rect x="4.5" y="11.5" width="15" height="9" rx="1.5"/><rect x="3" y="8" width="18" height="3.5" rx="1"/><path d="M12 8v12.5M12 8C10.5 4.5 6.8 4.2 6.8 6.4 6.8 7.6 8.6 8 12 8zm0 0c1.5-3.5 5.2-3.8 5.2-1.6 0 1.2-1.8 1.6-5.2 1.6z"/>',
    prueba: '<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.3 2.5 2.5 5-5.2"/>',
    camara: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.5" r="3.3"/>',
    micro: '<rect x="9" y="3.5" width="6" height="10.5" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v3.5"/>',
    video: '<rect x="3.5" y="6.5" width="12" height="11" rx="2"/><path d="m15.5 10.5 5-3v9l-5-3z"/>',
    ojo: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    ojoNo: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20 20 4"/>',
    rayo: '<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>',
    trofeo: '<path d="M7 4h10v4.5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3.5 3.5 0 0 0 3.5 3.5M17 6h3v1a3.5 3.5 0 0 1-3.5 3.5M12 13.5V17M8.5 20.5h7l-.7-3.5H9.2z"/>',
    estrella: '<path d="m12 3.8 2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7.9-5.6-4-3.9 5.6-.8z"/>',
    corazon: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
    reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    ciudad: '<path d="M3.5 20.5h17M5.5 20.5V9l5-3v14.5M10.5 20.5V4h8v16.5"/><path d="M13.5 8h2M13.5 11.5h2M13.5 15h2M7.5 12h1M7.5 15.5h1"/>',
    libro: '<path d="M12 6.5C10.3 5 7.8 4.5 4.5 4.5v14c3.3 0 5.8.5 7.5 2 1.7-1.5 4.2-2 7.5-2v-14c-3.3 0-5.8.5-7.5 2z"/><path d="M12 6.5v14"/>',
    // Asignaturas (buscador y tarjetas de profe): U.icono('a-' + id)
    'a-mat': '<rect x="4.5" y="3.5" width="15" height="17" rx="2.5"/><path d="M8 8h8M8.5 12.5h2M13.5 12.5h2M8.5 16.5h2M13.5 16.5h2"/>',
    'a-ing': '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/><path d="m8 12.5 2-6 2 6M8.7 10.5h2.6M14 6.5v6M14 9.5h2.2"/>',
    'a-fyq': '<path d="M9.5 3.5h5M10.5 3.5v5.2L5 18.3A1.5 1.5 0 0 0 6.3 20.5h11.4a1.5 1.5 0 0 0 1.3-2.2l-5.5-9.6V3.5"/><path d="M7.5 14.5h9"/>',
    'a-len': '<path d="M12 6.5C10.3 5 7.8 4.5 4.5 4.5v14c3.3 0 5.8.5 7.5 2 1.7-1.5 4.2-2 7.5-2v-14c-3.3 0-5.8.5-7.5 2z"/><path d="M12 6.5v14"/>',
    'a-pro': '<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13"/>',
    'a-mus': '<path d="M9 18V5.5l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    'a-bio': '<path d="M5 19c0-8 5-13.5 14.5-14.5C19 14 13.5 19 5.5 19z"/><path d="M5 19c3-4 6-6.5 9.5-8.5"/>',
    'a-his': '<path d="M3.5 9.5 12 4.5l8.5 5zM4.5 20h15M6.5 10v8M10 10v8M14 10v8M17.5 10v8"/>',
    'a-eco': '<path d="M4 20h16"/><rect x="5.5" y="12" width="3" height="6" rx=".6"/><rect x="10.5" y="8" width="3" height="10" rx=".6"/><rect x="15.5" y="4.5" width="3" height="13.5" rx=".6"/>',
    'a-fra': '<path d="M12 3v3M9.5 6h5l1.2 6H8.3zM8.3 12 5.5 21M15.7 12l2.8 9M7 16.5h10"/>'
  };
  const BARRA = {
    // Sin cuenta, como la familia y el alumno. En el centro, la cámara de los deberes: es lo que se usa cualquier tarde. Los grupos de estudio, en «Más»
    visita: [['index.html', 'Inicio', 'inicio'], ['buscar.html', 'Buscar', 'buscar'], ['deberes.html', 'Deberes', 'foto', 'centro'], ['entrar.html?volver=panel.html%23mensajes', 'Mensajes', 'mensajes'], ['#mas', 'Más', 'mas']],
    // Familia y alumno, con cuenta: la semana entera está en el Inicio (lleva al Calendario, que además es lo primero de «Más»)
    familia: [['panel.html#inicio', 'Inicio', 'inicio'], ['buscar.html', 'Buscar', 'buscar'], ['panel.html#corrector', 'Deberes', 'foto', 'centro'], ['panel.html#mensajes', 'Mensajes', 'mensajes'], ['#mas', 'Más', 'mas']],
    profe: [['panel.html#inicio', 'Inicio', 'inicio'], ['panel.html#mensajes', 'Mensajes', 'mensajes'], ['panel.html#calendario', 'Calendario', 'calendario'], ['panel.html#solicitudes', 'Solicitudes', 'solicitudes'], ['#mas', 'Más', 'mas']]
  };
  // La hoja «Más», por grupos: cada texto suelto es el título del grupo que le sigue
  const MAS = {
    visita: ['Tu cuenta', ['entrar.html', 'Entrar', 'entrar'], ['entrar.html?alta=familia', 'Crear cuenta', 'persona'],
      'Familias', ['grupos.html', 'Grupos de estudio', 'grupos'], ['kids.html', 'ClasUno Kids', 'persona'], ['como-se-paga.html', 'Cómo se paga', 'pagos'], ['index.html#plan', 'Plan de estudio', 'plan'], ['juegos.html', 'Juegos de Uno', 'juego'],
      'Profes', ['dar-clases.html', 'Quiero dar clases', 'clases'],
      'Ayuda', ['ayuda.html', 'Ayuda', 'ayuda']],
    familia: ['Tus clases', ['panel.html#calendario', 'Calendario', 'calendario'], ['panel.html#profes', 'Mis profes', 'persona'], ['panel.html#informes', 'Informes de clase', 'informes'], ['panel.html#asistente', 'Seguimiento', 'seguimiento'], ['panel.html#grupos', 'Mis grupos', 'grupos'], ['grupos.html', 'Buscar grupos', 'buscar'],
      'Para estudiar, gratis', ['panel.html#plan', 'Plan de estudio', 'plan'], ['panel.html#corrector', 'Corregir deberes', 'foto'], ['juegos.html', 'Juegos de Uno', 'juego'],
      'Tu cuenta', ['panel.html#pagos', 'Pagos', 'pagos'], ['panel.html#cupones', 'Cupones', 'regalo'], ['panel.html#ajustes', 'Ajustes', 'ajustes'], ['ayuda.html', 'Ayuda', 'ayuda']],
    profe: ['Tus clases', ['panel.html#preparar', 'Preparar clase', 'preparar'], ['panel.html#informe', 'Escribir informe', 'escribir'], ['panel.html#alumnos', 'Mis alumnos', 'grupos'], ['panel.html#estadisticas', 'Estadísticas', 'informes'],
      'Tu cuenta', ['panel.html#perfil', 'Mi perfil', 'persona'], ['panel.html#ingresos', 'Ingresos', 'ingresos'], ['panel.html#ajustes', 'Ajustes', 'ajustes'], ['ayuda.html', 'Ayuda', 'ayuda']]
  };
  // Cada destino, de su color (los mismos que la cabecera de esa pantalla): panel.html → SECCION
  const COLOR_MAS = { 'panel.html#calendario': 'cielo', 'panel.html#profes': 'menta', 'panel.html#informes': 'cielo', 'panel.html#asistente': 'lila', 'panel.html#grupos': 'lila', 'grupos.html': 'lila', 'panel.html#plan': 'sol', 'index.html#plan': 'sol', 'panel.html#corrector': 'coral',
    'juegos.html': 'cielo', 'kids.html': 'sol', 'panel.html#pagos': 'sol', 'como-se-paga.html': 'sol', 'panel.html#cupones': 'coral', 'panel.html#preparar': 'sol', 'panel.html#informe': 'cielo', 'panel.html#alumnos': 'lila', 'panel.html#estadisticas': 'lila',
    'panel.html#perfil': 'menta', 'panel.html#ingresos': 'sol', 'dar-clases.html': 'coral', 'entrar.html': 'menta', 'entrar.html?alta=familia': 'menta' };
  const enlacesMas = t => MAS[t].filter(Array.isArray);
  const tipoCuenta = () => { const s = sesion(); return !s ? 'visita' : s.rol === 'profe' ? 'profe' : 'familia'; };
  // ¿Es esta la sección en la que estás? (el panel sin «#» es su Inicio)
  const esActual = h => {
    const [p, hash] = h.split('#'), aqui = location.hash.slice(1) || (pagina === 'panel.html' ? 'inicio' : '');
    if (h === 'panel.html#corrector' && pagina === 'deberes.html') return true; // «Deberes»: el corrector suelto es el mismo apartado (igual que en la cabecera)
    if (hash) return pagina === p && aqui === hash;
    if (h === 'buscar.html') return pagina === 'buscar.html' || pagina === 'profe.html';
    if (h === 'grupos.html') return pagina === 'grupos.html' || pagina === 'grupo.html';
    return pagina === h.split('?')[0] && !(tipoCuenta() === 'visita' && pagina === 'entrar.html' && h !== 'entrar.html');
  };
  // Los números de la barra y la campana los calcula el panel; se recuerdan mientras la app está abierta para verlos en todas las páginas
  const avisos = { mensajes: 0, solicitudes: 0 };
  try { const a = JSON.parse(sessionStorage.getItem('avisos') || 'null'), s = sesion(); if (a && s && a.de === (s.id || '')) { avisos.mensajes = a.mensajes | 0; avisos.solicitudes = a.solicitudes | 0; } } catch (e) {}
  const avatarHtml = (s, cls) => s.avatar && /^https:\/\//.test(s.avatar)
    ? `<span class="${cls} foto" aria-hidden="true" style="background-image:url('${esc(s.avatar)}')"></span>`
    : `<span class="${cls}" aria-hidden="true">${esc((s.nombre || '?').trim().charAt(0).toUpperCase() || '?')}</span>`;

  const barra = document.createElement('nav');
  barra.className = 'barra-app'; barra.setAttribute('aria-label', 'Secciones');
  document.body.append(barra);
  const hojaMas = document.createElement('div');
  hojaMas.className = 'hoja-app'; hojaMas.hidden = true;
  document.body.append(hojaMas);
  const accionesApp = document.createElement('div');
  accionesApp.className = 'acciones-app';
  cab.querySelector('.envoltura').append(accionesApp);

  // Abierta como app no hay botón «atrás» del navegador (en el iPhone, ninguno): en las pantallas que no están en la barra
  // de abajo, el logo deja su sitio a «‹ Atrás». Vuelve a la anterior y, si no la hay, a la pantalla de la que cuelga.
  const atras = document.createElement('button');
  atras.type = 'button'; atras.className = 'atras-app'; atras.hidden = true;
  atras.innerHTML = `${ico('<path d="m14.5 5-7 7 7 7"/>')}<span>Atrás</span>`;
  cab.querySelector('.envoltura').prepend(atras);
  const pantallaMadre = () => {
    const s = sesion(), casa = s ? 'panel.html#inicio' : 'index.html';
    if (pagina === 'profe.html') return 'buscar.html';
    if (pagina === 'grupo.html') return s ? 'panel.html#grupos' : 'grupos.html';
    return casa;
  };
  atras.addEventListener('click', () => {
    const antes = location.href; let ido = false;
    const marcar = () => { ido = true; };
    addEventListener('pagehide', marcar, { once: true });
    if (history.length > 1) history.back();
    // Si no había nada detrás, history.back() no hace nada: se va a la pantalla madre
    setTimeout(() => { removeEventListener('pagehide', marcar); if (!ido && location.href === antes) location.href = pantallaMadre(); }, history.length > 1 ? 350 : 0);
  });
  function pintarAtras(items) {
    const enBarra = items.some(([h]) => h !== '#mas' && esActual(h)) && pagina !== 'profe.html';
    const portada = pagina === 'index.html' && !/^#(plan|corrector)$/.test(location.hash);
    atras.hidden = enBarra || portada;
    document.documentElement.classList.toggle('con-atras', !atras.hidden);
  }

  function pintarBarra() {
    const t = tipoCuenta(), s = sesion();
    document.documentElement.dataset.cuenta = t; // el panel quita su menú lateral en el móvil: la barra y «Más» ya llevan a todo
    const items = BARRA[t];
    pintarAtras(items);
    const masActivo = !items.some(([h]) => h !== '#mas' && esActual(h)) && enlacesMas(t).some(([h]) => esActual(h));
    barra.innerHTML = `<div class="barra-app-caja">${items.map(([h, txt, ic, cls]) => {
      const activo = h === '#mas' ? masActivo : esActual(h);
      const n = ic === 'mensajes' ? avisos.mensajes : ic === 'solicitudes' ? avisos.solicitudes : 0;
      const marca = n ? `<i class="punto-app" aria-label="${n} nuevo${n > 1 ? 's' : ''}">${n > 9 ? '9+' : n}</i>` : '';
      return h === '#mas'
        ? `<button type="button" class="item-app${activo ? ' activo' : ''}" data-mas aria-haspopup="dialog" aria-expanded="false"><span class="ico-caja">${ico(ICO[ic])}</span><span>${txt}</span></button>`
        : `<a class="item-app${cls ? ' ' + cls : ''}${activo ? ' activo' : ''}" href="${h}"${activo ? ' aria-current="page"' : ''}><span class="ico-caja">${ico(ICO[ic])}${marca}</span><span>${txt}</span></a>`;
    }).join('')}</div>`;
    // Arriba a la derecha: avisos y tu foto (con cuenta) o «Entrar»
    accionesApp.innerHTML = !s
      ? `<a class="boton sec peq" href="entrar.html">Entrar</a>`
      : `<a class="campana-app" href="${avisos.solicitudes ? (t === 'profe' ? 'panel.html#solicitudes' : 'panel.html#inicio') : 'panel.html#mensajes'}" aria-label="${avisos.mensajes + avisos.solicitudes ? `Avisos: ${avisos.mensajes + avisos.solicitudes} sin ver` : 'Avisos'}">${ico(ICO.campana)}${avisos.mensajes + avisos.solicitudes ? '<i class="punto-campana"></i>' : ''}</a>
         <a class="cuenta-app" href="${t === 'profe' ? 'panel.html#perfil' : 'panel.html#ajustes'}" aria-label="${t === 'profe' ? 'Mi perfil' : 'Mi cuenta'}">${avatarHtml(s, 'ava-app')}</a>`;
  }
  function pintarMas() {
    const t = tipoCuenta(), s = sesion(), enMovil = matchMedia('(max-width:760px)').matches; // en el móvil, rejilla de colores (movil.css)
    const cuenta = s ? `<a class="cuenta-mas" href="${t === 'profe' ? 'panel.html#perfil' : 'panel.html#ajustes'}">${avatarHtml(s, 'ava-app grande')}<span><b>${esc(s.nombre || 'Mi cuenta')}</b><small>${t === 'profe' ? 'Ver y editar mi perfil' : 'Mi cuenta y ajustes'}</small></span>${ico(ICO.flecha, 'ico-app chev')}</a>` : '';
    hojaMas.innerHTML = `<div class="hoja-app-fondo" data-cerrar></div>
      <div class="hoja-app-caja" role="dialog" aria-modal="true" aria-label="Más secciones">
        <div class="hoja-app-cab"><span class="asa" aria-hidden="true"></span><b>Más</b><button type="button" class="cerrar-app" data-cerrar aria-label="Cerrar">${ico(ICO.cerrar)}</button></div>
        ${cuenta}
        ${MAS[t].filter(x => x[0] !== 'juegos.html' || t === 'visita' || (s.hijos || []).some(h => /Primaria/.test((h || {}).curso || ''))).map(x => typeof x === 'string'
          ? `${x === MAS[t][0] ? '' : '</div>'}<p class="lista-app-tit">${x}</p><div class="${enMovil ? 'm-mas' : 'lista-app'}">`
          : enMovil ? `<a href="${x[0]}" data-color="${COLOR_MAS[x[0]] || 'gris'}"${esActual(x[0]) ? ' aria-current="page"' : ''}>${ico(ICO[x[2]])}<span>${x[1]}</span></a>`
          : `<a href="${x[0]}"${esActual(x[0]) ? ' aria-current="page"' : ''}><span class="ico-fila">${ico(ICO[x[2]])}</span><span>${x[1]}</span>${ico(ICO.flecha, 'ico-app chev')}</a>`).join('')}</div>
        <p class="lista-app-tit">Esta pantalla</p><div class="lista-app">
          <button type="button" data-tema><span class="ico-fila">${ico(ICO.tema)}</span><span>Tema claro u oscuro</span></button>
          ${window.ClasApp && ClasApp.puedeInstalar() ? `<button type="button" data-instalar-app><span class="ico-fila instalar">${ico(ICO.instalar)}</span><span>Instalar la app<small>Con su icono, a pantalla completa</small></span></button>` : ''}</div>
      </div>`;
  }
  let ultimoFoco = null, inertes = [], tCerrarMas = null, vigia = null;
  function abrirMas() {
    clearTimeout(tCerrarMas); // si se reabre antes de que acabe de cerrarse, que no se esconda sola
    pintarMas(); ultimoFoco = document.activeElement;
    hojaMas.hidden = false; document.documentElement.classList.add('con-hoja');
    // Mientras está abierta, lo de detrás no se puede tocar ni recorrer con el tabulador
    inertes = [...document.body.children].filter(el => el !== hojaMas && !el.inert && el.tagName !== 'SCRIPT'); inertes.forEach(el => { el.inert = true; });
    requestAnimationFrame(() => requestAnimationFrame(() => hojaMas.classList.add('abierta')));
    barra.querySelector('[data-mas]')?.setAttribute('aria-expanded', 'true');
    setTimeout(() => hojaMas.querySelector('.cerrar-app')?.focus(), 60);
    // En Android, el gesto de «atrás» cierra la hoja en vez de salir de la página (las ventanas <dialog> ya lo hacen solas)
    if (window.CloseWatcher && !vigia) try { vigia = new CloseWatcher(); vigia.onclose = () => { vigia = null; cerrarMas(); }; } catch (x) {}
  }
  function cerrarMas() {
    if (hojaMas.hidden || !hojaMas.classList.contains('abierta')) return;
    hojaMas.classList.remove('abierta'); document.documentElement.classList.remove('con-hoja');
    inertes.forEach(el => { el.inert = false; }); inertes = [];
    barra.querySelector('[data-mas]')?.setAttribute('aria-expanded', 'false');
    if (vigia) { const v = vigia; vigia = null; v.destroy(); }
    tCerrarMas = setTimeout(() => { hojaMas.hidden = true; }, 320);
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }
  barra.addEventListener('click', e => {
    if (e.target.closest('[data-mas]')) return abrirMas();
    const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const h = a.getAttribute('href'), [p, ancla = ''] = h.split('#');
    // Como en las apps: tocar la pestaña en la que ya estás sube arriba del todo, sin recargar ni perder lo que tenías puesto.
    // «Buscar», si ya estás arriba, abre el buscador
    if (a.classList.contains('activo') && p.split('?')[0] === pagina && (!ancla || (location.hash.slice(1) || 'inicio') === ancla)) {
      e.preventDefault(); const arriba = scrollY < 12;
      if (arriba && pagina === 'buscar.html') { const c = document.querySelector('#campos [data-panel="que"]'); if (c) c.click(); return; }
      return scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    // «Buscar» desde otra pantalla: vuelve a la búsqueda de esta visita
    if (h === 'buscar.html') { let b = ''; try { b = sessionStorage.getItem('busqueda') || ''; } catch (x) {} if (/^buscar\.html\?/.test(b)) { e.preventDefault(); location.href = b; } }
  });
  // En el móvil, la cabecera se aparta al bajar y vuelve en cuanto se sube un poco: se ve más de lo que importa
  {
    const html = document.documentElement, movil = matchMedia('(max-width:860px)'); let y = scrollY, giro = scrollY;
    const ver = () => html.classList.remove('cab-fuera');
    addEventListener('scroll', () => {
      const n = Math.max(0, scrollY), bajaba = html.classList.contains('cab-fuera');
      if (!movil.matches || html.classList.contains('app-instalada')) return ver();
      if ((n > y) !== (y > giro)) giro = y; y = n; // giro: dónde cambió de sentido el dedo
      if (n < 160 || document.body.classList.contains('ver-mapa') || cab.contains(document.activeElement) && document.activeElement.matches(':focus-visible') || nav.classList.contains('abierto')) return ver();
      if (!bajaba && n - giro > 24) html.classList.add('cab-fuera'); else if (bajaba && giro - n > 24) ver();
    }, { passive: true });
    cab.addEventListener('focusin', ver);
  }
  hojaMas.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar]')) return cerrarMas();
    if (e.target.closest('[data-tema]')) { cab.querySelector('.tema-btn').click(); return; }
    if (e.target.closest('[data-instalar-app]')) { cerrarMas(); setTimeout(() => window.ClasApp && ClasApp.instalar(), 330); return; }
    if (e.target.closest('a')) setTimeout(cerrarMas, 30); // dentro del panel solo cambia la sección (#), así que hay que cerrarla
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarMas(); });
  // Arrastrar la hoja hacia abajo la cierra
  let y0 = null;
  hojaMas.addEventListener('touchstart', e => { if (e.target.closest('.hoja-app-cab')) y0 = e.touches[0].clientY; }, { passive: true });
  hojaMas.addEventListener('touchmove', e => { if (y0 === null) return; const dy = Math.max(0, e.touches[0].clientY - y0); hojaMas.querySelector('.hoja-app-caja').style.transform = `translateY(${dy}px)`; }, { passive: true });
  hojaMas.addEventListener('touchend', e => { if (y0 === null) return; const caja = hojaMas.querySelector('.hoja-app-caja'), dy = e.changedTouches[0].clientY - y0; y0 = null; caja.style.transform = ''; if (dy > 80) cerrarMas(); });
  // El panel avisa de mensajes o solicitudes nuevas para poner el número en la barra
  const ponerAvisos = (a = {}) => {
    Object.assign(avisos, a); try { sessionStorage.setItem('avisos', JSON.stringify({ de: (sesion() || {}).id || '', ...avisos })); } catch (e) {}
    pintarBarra();
    // El mismo número, en el icono de la app instalada (donde el sistema lo deja)
    const n = avisos.mensajes + avisos.solicitudes;
    try { const r = n ? navigator.setAppBadge && navigator.setAppBadge(n) : navigator.clearAppBadge && navigator.clearAppBadge(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  };

  // Con el teclado del móvil abierto, la barra de abajo se quita (si no, flota encima de lo que se escribe)
  const seEscribe = n => n && (n.isContentEditable || n.tagName === 'TEXTAREA' || (n.tagName === 'INPUT' && !/^(checkbox|radio|range|file|button|submit|color)$/.test(n.type)));
  if (matchMedia('(pointer:coarse)').matches) {
    document.addEventListener('focusin', e => document.documentElement.classList.toggle('con-teclado', !!seEscribe(e.target)));
    document.addEventListener('focusout', () => setTimeout(() => { if (!seEscribe(document.activeElement)) document.documentElement.classList.remove('con-teclado'); }, 60));
  }

  // Guardar un archivo (QR, calendario, pizarra, tus datos…). En un navegador se descarga; dentro de la app y en el iPhone
  // con la web instalada no hay descargas: se abre la hoja del sistema para guardarlo o mandarlo.
  const descargar = (blob, nombre) => window.guardarArchivo(blob, nombre); // está en supa.js: lo usan también el cartel y la sala de clase, que no llevan este archivo

  // En el móvil, las ventanas (<dialog>) suben desde abajo como en una app: se cierran también arrastrándolas hacia abajo desde arriba
  {
    let d = null, y = 0;
    document.addEventListener('touchstart', e => {
      d = null; if (!matchMedia('(max-width:640px)').matches) return;
      const v = e.target.closest && e.target.closest('dialog[open]:not(.fe)'); if (!v || e.target.closest('input,textarea,select,button,a')) return;
      if (e.touches[0].clientY - v.getBoundingClientRect().top < 64 && v.scrollTop <= 0) { d = v; y = e.touches[0].clientY; }
    }, { passive: true });
    document.addEventListener('touchmove', e => { if (d) { d.style.transition = 'none'; d.style.transform = `translateY(${Math.max(0, e.touches[0].clientY - y)}px)`; } }, { passive: true });
    document.addEventListener('touchend', e => {
      if (!d) return; const v = d, dy = e.changedTouches[0].clientY - y; d = null;
      v.style.transition = ''; v.style.transform = '';
      // Primero «cancel»: si la ventana tiene algo a medias y no se deja cerrar, se respeta
      if (dy > 90 && v.dispatchEvent(new Event('cancel', { cancelable: true }))) v.close();
    });
  }
  // Las filas que siguen hacia un lado (tarjetas, filtros, pestañas) se mueven también con el ratón, arrastrando. Con el dedo ya iba.
  {
    const FILAS = '.carrusel-movil,.fila-profes,.lateral nav,.indice-aj,.pasts,.tira-mapa,.conmutador,.ch-asig,.indice .envoltura,.tabla-caja', sobra = c => c.scrollWidth > c.clientWidth + 2;
    const deFila = e => e.pointerType === 'mouse' && e.target.closest && !e.target.closest('input,textarea,select') ? e.target.closest(FILAS) : null;
    let c = null, x0 = 0, s0 = 0, movida = false;
    document.addEventListener('pointerover', e => { const f = deFila(e); if (f) f.classList.toggle('se-mueve', sobra(f)); });
    document.addEventListener('pointerdown', e => { const f = e.button ? null : deFila(e); c = f && sobra(f) ? f : null; if (c) { x0 = e.clientX; s0 = c.scrollLeft; movida = false; } });
    document.addEventListener('pointermove', e => { if (!c) return; const d = e.clientX - x0; if (!movida && Math.abs(d) < 6) return; if (!movida) { movida = true; c.classList.add('arrastra'); } c.scrollLeft = s0 - d; });
    const soltar = () => {
      const f = c; c = null; if (!f || !movida) return;
      // El clic con el que se suelta no abre nada
      const no = e => { e.preventDefault(); e.stopPropagation(); }; addEventListener('click', no, { capture: true, once: true }); setTimeout(() => removeEventListener('click', no, true), 60);
      f.classList.remove('arrastra');
    };
    document.addEventListener('pointerup', soltar); document.addEventListener('pointercancel', soltar);
    document.addEventListener('dragstart', e => { if (c) e.preventDefault(); }); // si no, el navegador arrastra el enlace
  }
  pintarCuenta();

  // ---------- Desplegables en los que se puede escribir ----------
  // Cada <select> de la web se convierte en una casilla: escribes «cham» y la lista se queda en «Chamberí».
  // El <select> de verdad sigue dentro (oculto), así que los formularios y el resto del código funcionan igual.
  // Sin acentos ni mayúsculas; «º» y «ª» cuentan como espacio («2 bach» encuentra «2º Bachillerato») sin cambiar la longitud
  const normal = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[ºª]/g, ' ').toLowerCase();
  const VALOR = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  const INDICE = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
  let nCombo = 0;
  function combo(sel) {
    if (sel.dataset.combo || sel.multiple || sel.size > 1 || sel.hasAttribute('data-nativo')) return;
    sel.dataset.combo = '1';
    const id = 'combo-' + (++nCombo), estilo = sel.getAttribute('style') || '', auto = /width\s*:\s*auto/.test(estilo);
    const caja = document.createElement('div'); caja.className = 'combo' + (auto ? ' auto' : '');
    const inp = document.createElement('input');
    inp.type = 'text'; inp.className = sel.className + ' combo-input'; inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false'); inp.setAttribute('aria-controls', id);
    if (estilo) { inp.setAttribute('style', estilo); sel.removeAttribute('style'); }
    if (sel.getAttribute('aria-label')) inp.setAttribute('aria-label', sel.getAttribute('aria-label'));
    if (sel.id && document.querySelector(`label[for="${sel.id}"]`)) { inp.id = sel.id + '-texto'; document.querySelectorAll(`label[for="${sel.id}"]`).forEach(l => l.htmlFor = inp.id); }
    const lista = document.createElement('ul'); lista.className = 'combo-lista'; lista.id = id; lista.setAttribute('role', 'listbox'); lista.hidden = true;
    sel.parentNode.insertBefore(caja, sel); caja.append(inp, sel, lista);
    sel.classList.add('combo-nativo'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');

    let opciones = [], vis = [], activo = -1, abierta = false;
    const indice = () => INDICE.get.call(sel);
    const textoSel = () => { const o = sel.options[indice()]; return o ? o.text : ''; };
    function leerOpciones() {
      opciones = [...sel.options].map((o, i) => ({ i, txt: o.text, n: normal(o.text), grupo: o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : '', dis: o.disabled }));
      // Los que antes eran «width:auto» se quedan del ancho de la opción más larga
      if (auto) inp.style.width = `calc(${Math.max(8, ...opciones.map(o => o.txt.length))}ch + 46px)`;
    }
    function sync() { if (!abierta || document.activeElement !== inp) inp.value = textoSel(); inp.disabled = sel.disabled; caja.hidden = sel.hidden; }
    // Resalta cada palabra escrita dentro de la opción
    const marcar = (o, trozos) => {
      if (!trozos.length || o.n.length !== o.txt.length) return esc(o.txt);
      const m = new Array(o.txt.length).fill(false);
      trozos.forEach(t => { const k = o.n.indexOf(t); if (k >= 0) for (let j = k; j < k + t.length; j++) m[j] = true; });
      let html = '', dentro = false;
      for (let j = 0; j < o.txt.length; j++) { if (m[j] !== dentro) { html += m[j] ? '<mark>' : '</mark>'; dentro = m[j]; } html += esc(o.txt[j]); }
      return html + (dentro ? '</mark>' : '');
    };
    function pintarLista(q) {
      // Cada palabra escrita tiene que aparecer; primero las opciones donde las palabras empiezan igual
      const trozos = normal(q).split(/\s+/).filter(Boolean), nq = trozos.join(' ');
      const puntos = o => { const pal = o.n.split(/[\s·,/()-]+/); return trozos.filter(t => pal.some(w => w.startsWith(t))).length; };
      vis = opciones.filter(o => !o.dis && trozos.every(t => o.n.includes(t)));
      if (nq) vis.sort((a, b) => puntos(b) - puntos(a) || a.i - b.i);
      let html = '', grupo = null;
      vis.forEach((o, k) => {
        if (!nq && o.grupo && o.grupo !== grupo) html += `<li class="combo-grupo" role="presentation">${esc(o.grupo)}</li>`;
        grupo = o.grupo;
        html += `<li role="option" id="${id}-${k}" data-k="${k}" class="${k === activo ? 'activo' : ''}" aria-selected="${o.i === indice()}">${marcar(o, trozos)}</li>`;
      });
      lista.innerHTML = html || '<li class="combo-vacio">No hay ninguna opción con eso</li>';
      inp.setAttribute('aria-activedescendant', activo >= 0 && vis[activo] ? `${id}-${activo}` : '');
      const li = lista.querySelector('.activo'); if (li) li.scrollIntoView({ block: 'nearest' });
    }
    function abrir(q) {
      if (inp.disabled) return;
      if (!abierta) {
        abierta = true; lista.hidden = false; inp.setAttribute('aria-expanded', 'true'); caja.classList.add('abierta');
        // Si no cabe por debajo, se abre hacia arriba
        const r = inp.getBoundingClientRect(); lista.classList.toggle('arriba', innerHeight - r.bottom < 240 && r.top > innerHeight - r.bottom);
      }
      if (!q) { activo = opciones.filter(o => !o.dis).findIndex(o => o.i === indice()); }
      pintarLista(q);
    }
    function cerrar() { abierta = false; lista.hidden = true; inp.setAttribute('aria-expanded', 'false'); caja.classList.remove('abierta'); activo = -1; }
    function elegir(o) {
      const cambia = indice() !== o.i;
      INDICE.set.call(sel, o.i); cerrar(); inp.value = o.txt;
      if (cambia) { sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    function mover(d) { if (!vis.length) return; activo = (activo + d + vis.length) % vis.length; pintarLista(inp.value === textoSel() ? '' : inp.value); }

    inp.addEventListener('focus', () => { inp.select(); abrir(''); });
    inp.addEventListener('click', () => { if (!abierta) abrir(''); });
    // Lo que se escribe aquí no es un dato del formulario: que no les llegue a los formularios de la página
    inp.addEventListener('input', e => { e.stopPropagation(); activo = 0; abrir(inp.value); });
    inp.addEventListener('change', e => e.stopPropagation());
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!abierta) return abrir(''); mover(e.key === 'ArrowDown' ? 1 : -1); }
      // Con la lista abierta, Intro solo elige: nunca envía el formulario
      else if (e.key === 'Enter') { if (abierta) { e.preventDefault(); if (vis[activo]) elegir(vis[activo]); } }
      else if (e.key === 'Escape') { if (abierta) { e.preventDefault(); e.stopPropagation(); cerrar(); inp.value = textoSel(); inp.select(); } }
      else if (e.key === 'Tab') { if (abierta && inp.value !== textoSel() && vis[activo]) elegir(vis[activo]); else cerrar(); }
    });
    inp.addEventListener('blur', () => setTimeout(() => {
      if (!abierta) return;
      // Si lo escrito coincide con una opción, se queda esa; si no, vuelve a la que había
      const limpia = t => normal(t).trim().replace(/\s+/g, ' ');
      const exacta = opciones.find(o => !o.dis && limpia(o.txt) === limpia(inp.value));
      if (exacta) elegir(exacta); else { cerrar(); inp.value = textoSel(); }
    }, 150));
    lista.addEventListener('mousedown', e => e.preventDefault()); // no perder el foco al pulsar la lista
    lista.addEventListener('click', e => { e.preventDefault(); const li = e.target.closest('[data-k]'); if (li) elegir(vis[+li.dataset.k]); });

    // Si el código cambia el valor, las opciones o el estado del <select>, la casilla se entera
    Object.defineProperty(sel, 'value', { configurable: true, get() { return VALOR.get.call(this); }, set(v) { VALOR.set.call(this, v); sync(); } });
    Object.defineProperty(sel, 'selectedIndex', { configurable: true, get() { return INDICE.get.call(this); }, set(v) { INDICE.set.call(this, v); sync(); } });
    if (sel.form) sel.form.addEventListener('reset', () => setTimeout(sync));
    sel.addEventListener('change', sync);
    new MutationObserver(() => { leerOpciones(); sync(); if (abierta) pintarLista(inp.value === textoSel() ? '' : inp.value); })
      .observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden', 'selected'] });
    leerOpciones(); sync();
  }
  // Desplegables de ciudad que se pintan con el resto del HTML (Mi perfil, Ajustes…): <select data-ciudad data-vacia="…">
  // se une solo con el <select name="zona"> de su formulario (que lleva la zona guardada en data-valor)
  const enlazarSolos = raiz => raiz.querySelectorAll('select[data-ciudad]:not([data-enlazada])').forEach(selC => {
    const caja = selC.closest('form') || selC.parentElement.parentElement, selZ = caja && caja.querySelector('select[name="zona"]');
    if (!selZ || !window.D || !D.CIUDADES) return;
    selC.dataset.enlazada = '1';
    enlazarCiudad(selC, selZ, { vacia: selC.dataset.vacia || 'Elige tu zona', recordar: false, extra: 'online' in selC.dataset ? '<option value="online">Me vale online</option>' : '' });
  });
  const mejorar = raiz => { enlazarSolos(raiz); raiz.querySelectorAll('select').forEach(combo); };
  mejorar(document);
  // También los desplegables que se pintan después (paneles, formularios que añaden filas…)
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType !== 1) return;
    if (n.tagName === 'SELECT') combo(n); else if (n.querySelector && n.querySelector('select')) mejorar(n);
  }))).observe(document.body, { childList: true, subtree: true });

  // Verificación de profes (mientras no haya un sistema automático): el profe manda la documentación a este correo
  // y el equipo lo marca a mano en admin.html («Certificado visto» y «Aprobar y publicar»). El DNI no se manda: se enseña en la videollamada.
  const CORREO_GESTION = 'gestion@clasuno.com';
  // Corazón de «Guardar» dibujado (SVG), lleno si está guardado; estilo en estilo.css → .ico-fav
  function icoCorazon(on) { return `<svg class="ico-fav${on ? ' lleno' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z"/></svg>`; }
  function textoFav(on) { return `${icoCorazon(on)}<span class="fav-txt">${on ? 'Guardado' : 'Guardar'}</span>`; }
  const correoVerificacion = ({ nombre = '', email = '' } = {}) => 'mailto:' + CORREO_GESTION + '?subject=' + encodeURIComponent('Verificación de profe' + (nombre ? ' · ' + nombre : '')) + '&body=' + encodeURIComponent(
    `Hola:\n\nSoy ${nombre || '(tu nombre)'} y me he dado de alta como profe en ClasUno${email ? ' con el correo ' + email : ''}.\n\nAdjunto para la verificación:\n` +
    '1. El certificado negativo de delitos de naturaleza sexual (el PDF de la sede del Ministerio de Justicia, de los últimos 12 meses).\n' +
    '2. Mi título o certificado académico (o la matrícula, si lo estoy estudiando).\n\nMi DNI o NIE lo enseño en la videollamada.\n\nGracias.');

  // Icono de línea dentro de un texto o un botón (mismo trazo que los de la barra de abajo)
  const icono = (n, cls = 'ico-txt') => ico(ICO[n] || '', cls);
  // El icono de cada asignatura (si no tiene, el birrete)
  const iconoAsig = (id, cls = 'ico-txt') => icono(ICO['a-' + id] ? 'a-' + id : 'clases', cls);
  // Botón «ver contraseña» en cada campo de contraseña (también en los que se crean después, como los de los diálogos)
  const ponerVerClave = raiz => (raiz.querySelectorAll ? raiz : document).querySelectorAll('input[type="password"]:not([data-ver])').forEach(inp => {
    inp.dataset.ver = '1';
    const caja = document.createElement('span'); caja.className = 'clave-caja';
    inp.parentNode.insertBefore(caja, inp); caja.appendChild(inp);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ver-clave';
    const pintar = () => { const ver = inp.type === 'text'; b.innerHTML = icono(ver ? 'ojoNo' : 'ojo', 'ico-ver'); b.setAttribute('aria-label', ver ? 'Ocultar la contraseña' : 'Mostrar la contraseña'); b.setAttribute('aria-pressed', ver); };
    b.onclick = e => { e.preventDefault(); inp.type = inp.type === 'password' ? 'text' : 'password'; pintar(); inp.focus(); };
    pintar(); caja.appendChild(b);
  });
  const arrancarVerClave = () => { ponerVerClave(document); new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) ponerVerClave(n.matches && n.matches('input[type="password"]') ? n.parentNode : n); }))).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancarVerClave, { once: true }); else arrancarVerClave();
  // Fallo al cargar los datos de una página: en vez de dejarla vacía, un aviso con «Reintentar» (estilo.css → .vacio-caja)
  const falloCarga = sel => {
    tostada('Algo ha fallado al cargar. Vuelve a intentarlo.');
    const n = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!n) return;
    n.innerHTML = `<div class="hoja vacio-caja" role="alert" style="margin:24px 0"><span class="vacio-ico" aria-hidden="true">${icono('mundo', '')}</span><h3>No hemos podido cargar esto</h3><p>Puede ser la conexión. Vuelve a intentarlo en un momento; si sigue igual, escríbenos a ${CORREO_GESTION}.</p><p class="acc"><button class="boton" type="button" onclick="location.reload()">Reintentar</button><a class="boton sec" href="index.html">Ir al inicio</a></p></div>`;
  };
  // Con una sesión abierta (de familia o de profe) no se crea otra cuenta: primero hay que cerrar sesión (entrar.html y alta-profe.html)
  function cajaOtraCuenta(texto) {
    const s = sesion() || {}, cuenta = tipoCuenta() === "profe" ? "de profe" : "de familia";
    return `<div class="otra-cuenta" role="status"><h2>Ya tienes la sesión abierta</h2>
      <p>Estás dentro como <b>${esc(((s.nombre || "") + " " + (s.apellidos || "")).trim() || s.email || "tu cuenta")}</b> (cuenta ${cuenta}). ${texto || "Para crear otra cuenta, primero cierra sesión en esta."}</p>
      <p class="otra-cuenta-botones"><button class="boton" type="button" data-cerrar-sesion>Cerrar sesión</button><a class="boton sec" href="panel.html">Ir a mi panel</a></p></div>`;
  }
  // Las correcciones de deberes y el repaso solo están en este dispositivo: al cerrar sesión se elige si se quedan (el móvil de casa)
  // o se borran (uno prestado). Devuelve false si al final no se quiere salir.
  function antesDeSalir() {
    let claves = []; try { claves = Object.keys(localStorage).filter(k => /^clasuno-corrector-v1/.test(k) && JSON.parse(localStorage.getItem(k) || "{}").corr?.length); } catch (e) {}
    if (!claves.length) return Promise.resolve(true);
    return new Promise(ok => {
      const d = document.createElement("dialog"); d.className = "dlg-cuenta"; d.setAttribute("aria-label", "Cerrar sesión");
      d.innerHTML = `<div class="dlg-cuerpo"><button class="dlg-cerrar" type="button" data-s="" aria-label="Cerrar">×</button><h2>¿Guardar los deberes?</h2>
        <p class="suave" style="margin:8px 0 20px">Las correcciones y el repaso solo están en este dispositivo. Si es de otra persona, mejor bórralos.</p>
        <div style="display:grid;gap:10px"><button type="button" class="boton" data-s="guardar">Guardarlos y cerrar sesión</button><button type="button" class="boton sec" data-s="borrar">Borrarlos y cerrar sesión</button></div></div>`;
      let r = "";
      d.addEventListener("click", e => { const b = e.target.closest("[data-s]"); if (!b) return; r = b.dataset.s; d.close(); });
      d.addEventListener("close", () => { d.remove(); if (r === "borrar") try { claves.forEach(k => localStorage.removeItem(k)); } catch (e) {} ok(!!r); });
      document.body.append(d); d.showModal();
    });
  }
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-cerrar-sesion]"); if (!b) return;
    if (!(await antesDeSalir())) return;
    b.disabled = true; b.textContent = "Cerrando sesión…";
    try { if (window.SUPA && SUPA.salir) await SUPA.salir(); } catch (x) {}
    try { localStorage.removeItem("sesion"); } catch (x) {}
    location.reload();
  });
  // Repintar los mensajes de un chat (panel.html y grupo.html) sin mover a quien está leyendo lo de antes: solo baja solo si ya estaba
  // abajo o si el mensaje es suyo; si no, sale el botón «Mensajes nuevos».
  const alFondo = caja => caja.scrollHeight - caja.scrollTop - caja.clientHeight < 90;
  function pintarChat(caja, html, suyo, hayNuevos = true) {
    const baja = suyo || alFondo(caja), y = caja.scrollTop, fila = caja.parentElement;
    caja.innerHTML = html; caja.scrollTo({ top: baja ? caja.scrollHeight : y, behavior: 'instant' });
    let b = fila.querySelector('.chat-nuevos');
    if (baja) { if (b) b.remove(); return; }
    if (b || !hayNuevos) return;
    b = document.createElement('button'); b.type = 'button'; b.className = 'chat-nuevos'; b.innerHTML = 'Mensajes nuevos <span aria-hidden="true">↓</span>';
    b.onclick = () => caja.scrollTo({ top: caja.scrollHeight, behavior: 'smooth' });
    const mira = () => { if (!alFondo(caja)) return; b.remove(); caja.removeEventListener('scroll', mira); };
    caja.addEventListener('scroll', mira, { passive: true }); caja.after(b);
  }
  // Teléfonos y correos en un mensaje (también «arroba» y «punto»): por los chats no se comparten contactos (panel.html y grupo.html)
  const RE_TEL = /(?:(?:\+|00)\s*34[\s.-]*|\b34[\s.-]?|(^|\D))[6789](?:[\s.-]?\d){8}(?!\d)/g;
  const RE_MAIL = /[\w.+-]+\s*(?:@|\(?\barroba\b\)?)\s*[\w-]+(?:\s*(?:\.|\bpunto\b)\s*[a-z]{2,})+/gi;
  window.U = { antesDeSalir, pintarChat, alFondo, cursosDe, opcionesCurso, esKids, revisarHijos, noEncaja, husoDe, semanaHuecos, avisoHuso, elegirHijo, descargar, conCuenta, vistaPrevia, pideCuenta, cuandoGrupo, selectorCuando, icoCorazon, textoFav, falloCarga, icono, iconoAsig, enlazarCiudad, usarUbicacion, miUbicacion, miZona, miCiudad, recordarZona, refKm, kmTxt, kmDeTi, ciudadDeRef, CORREO_GESTION, correoVerificacion, cara, estrellas, coma, modoTxt, placa, tarjetaProfe, elegirPrimera, ultimosVistos, apuntarVisto, favs, alternarFav, contarFavs, tostada, param, esc, contar, sesion, CURSOS, nivelDeCurso, cursoPerfil, iniciales, pintarCuenta, pintarNav: () => pintarCuenta(), cajaOtraCuenta, RE_TEL, RE_MAIL, avisos: ponerAvisos };

  // Llega alguien con el enlace para invitar de otra familia (?ref=…, lo guarda supa.js y va con el alta): bienvenida, una vez
  try {
    if (/^[0-9a-f]{8}$/i.test(param('ref') || '') && !sesion() && !sessionStorage.getItem('ref-visto')) {
      sessionStorage.setItem('ref-visto', '1');
      setTimeout(() => tostada('Te ha invitado una familia de ClasUno. Crea tu cuenta y reserva tu primera clase.'), 1200);
    }
  } catch (e) {}

  // ---------- Medición (supabase/17-medir.sql, la hace SUPA.medir): qué pasa y en qué página, sin cookies ni datos de quién ----------
  // medir('evento', 'dato corto') desde cualquier página; medirUnaVez, solo la primera vez por página abierta (por ejemplo, al tocar una herramienta).
  const medido = new Set();
  const medir = (e, d) => { try { if (window.SUPA && SUPA.medir) SUPA.medir(e, d); } catch (x) {} };
  const medirUnaVez = (e, d) => { const k = e + '|' + (d || ''); if (medido.has(k)) return; medido.add(k); medir(e, d); };
  window.medir = medir; window.medirUnaVez = medirUnaVez;
  try {
    // De dónde llega: una campaña (?utm_source), un enlace de invitar, la ficha que pasa un profe u otra web (solo su nombre, nunca la dirección entera)
    const otraWeb = (() => { try { const h = new URL(document.referrer).hostname.replace(/^www\./, ''); return h && h !== location.hostname ? h : ''; } catch (x) { return ''; } })();
    const utm = (param('utm_source') || '').replace(/[^\w.-]/g, '').slice(0, 30);
    medir('visita', utm ? 'campaña ' + utm : param('ref') ? 'invitación' : param('de') ? 'ficha pasada por el profe' : otraWeb);
    // Clics que se miden en todas las páginas: ir al buscador, WhatsApp y los botones de invitar o pasar una ficha
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]'), h = a ? a.getAttribute('href') : '';
      if (/^buscar\.html/.test(h) && !/\/buscar(\.html)?$/.test(location.pathname)) medir('clic_buscar', (a.dataset.medir || a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40));
      else if (/^https:\/\/wa\.me\//.test(h)) medir('invitar', a.dataset.medir || 'whatsapp');
      const b = e.target.closest('[data-invitar],[data-df],#compartirFicha');
      if (b) medir('invitar', b.id === 'compartirFicha' ? 'pasar ficha de profe' : b.dataset.df ? 'profe difunde: ' + b.dataset.df : 'cupones: ' + b.dataset.invitar);
    }, true);
  } catch (e) {}

  // Como en una app, la página siguiente se abre al momento: el navegador la prepara al acercar el ratón o al tocar el enlace
  // (Chrome, Edge y Android; los demás no hacen caso). Solo páginas de lectura: ni el panel, ni altas, ni enlaces con datos detrás.
  if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
    const preparar = () => {
    const r = document.createElement('script'); r.type = 'speculationrules';
    r.textContent = JSON.stringify({ prerender: [{ where: { and: [
      { href_matches: ['index', 'buscar', 'dar-clases', 'como-se-paga', 'ayuda', 'grupos', 'kids', 'lanzamiento', 'legal', 'juegos'].map(p => '/' + p + '.html').concat('/', '/profe.html\\?id=*') },
      { not: { selector_matches: '[target=_blank],[download],.franja-lz a' } }] }, eagerness: 'moderate' }] });
    document.head.append(r);
    };
    if (document.prerendering) {
      // Entre que se prepara y se abre puede cambiar el tema, la zona, un favorito o la cuenta: entonces se carga de nuevo
      const huella = () => { try { return Object.keys(localStorage).filter(k => /^(tema|favs|clasuno-zona|clasuno-ciudad|busquedas|sesion|avisame)$/.test(k) || /^sb-.*auth-token$/.test(k)).sort().map(k => k + (/^sb-/.test(k) ? '' : localStorage.getItem(k))).join('|') + (sessionStorage.getItem('franja-fuera') || ''); } catch (e) { return ''; } };
      const antes = huella();
      document.addEventListener('prerenderingchange', () => { if (huella() !== antes) location.reload(); else preparar(); }, { once: true });
    } else preparar();
  }

  // La web como app instalable (service worker, «Instalar la app», arranque): assets/app.js
  const app = document.createElement('script'); app.src = 'assets/app.js'; document.body.append(app);
// Prelanzamiento (franja con la fecha, hoja «Apúntate», cuenta atrás): assets/lanzamiento.js
const lz = document.createElement('script'); lz.src = 'assets/lanzamiento.js'; document.body.append(lz);
})();
