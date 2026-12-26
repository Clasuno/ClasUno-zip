/* Inicio de la app para quien aún no tiene cuenta (lo carga index.html solo cuando se abre como app: instalada o nativa).
   En la app no se enseña la portada larga de la web: se ve esta pantalla, con lo que se puede hacer ya.
   - La primera vez, una bienvenida de tres pantallas (se salta con «Saltar» y no vuelve a salir).
   - Con la sesión iniciada no se usa: la app va directa a Mi panel (index.html, en la cabecera).
   - «Plan de estudio» (index.html#plan) enseña solo ese apartado de la portada: clase .ver-herramienta en <html>.
   Estilo: estilo.css → «Inicio de la app». */
(() => {
  const U = window.U, D = window.D, L = window.LANZA, html = document.documentElement;
  const main = document.querySelector('main'); if (!main || !U || !D) return;
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return '1'; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const flecha = U.icono('flecha', 'ico-app chev');
  const fila = (h, ic, t, s) => `<a href="${h}"><span class="ico-fila">${U.icono(ic, 'ico-app')}</span><span>${t}${s ? `<small>${s}</small>` : ''}</span>${flecha}</a>`;

  // ---------- Pantalla de inicio ----------
  const s = document.createElement('section');
  s.className = 'inicio-app envoltura'; s.setAttribute('aria-label', 'Inicio');
  const abierto = !L || L.abierto();
  s.innerHTML = `
    <h1>¿Qué necesitas hoy?</h1>
    <form class="ia-busca" action="buscar.html" role="search">
      ${U.icono('buscar', 'ico-app')}<input name="q" type="search" enterkeyhint="search" autocomplete="off" aria-label="Busca un profe con tus palabras" placeholder="Mates de 3º ESO en Chamberí">
    </form>
    <div class="ia-asigs" role="list" aria-label="Asignaturas">${D.ASIG.map(a => `<a role="listitem" href="buscar.html?asig=${a.id}" style="--c:${U.esc(a.c)}"><i>${U.iconoAsig(a.id, 'ico-app')}</i><span>${U.esc(a.nombre)}</span></a>`).join('')}</div>
    <div class="sigue hoja ia-sigue" hidden></div>
    <div class="ia-dos">
      <a class="hoja" href="deberes.html">${window.OBJ ? OBJ('camara') : ''}<b>Corregir deberes</b><small>Con una foto</small></a>
      <a class="hoja" href="index.html#plan" data-ver-plan>${window.OBJ ? OBJ('calendario') : ''}<b>Plan de estudio</b><small>Para cada examen</small></a>
    </div>
    <div class="ia-cuenta hoja">
      <b>${abierto ? 'Crea tu cuenta gratis' : `Abrimos el ${U.esc(L.fecha)}`}</b>
      <p>${abierto ? 'Escribe a los profes, reserva y sigue cada clase desde aquí.' : `Con tu cuenta, gratis, reservas desde el ${U.esc(L.anticipadoCorto)}.`}</p>
      <div><a class="boton" href="entrar.html?alta=familia">Crear cuenta</a><a class="boton sec" href="entrar.html">Entrar</a></div>
    </div>
    <h2>Más para estudiar</h2>
    <div class="lista-caja">
      ${fila('grupos.html', 'grupos', 'Grupos de estudio', 'De 2 a 4 alumnos, hasta la mitad de precio')}
      ${fila('kids.html', 'estrella', 'ClasUno Kids', 'Profes para Primaria')}
      ${fila('juegos.html', 'clases', 'Juegos de Uno', 'Para repasar jugando, de 1º a 6º de Primaria')}
    </div>
    <h2>¿Das clases?</h2>
    <div class="lista-caja">
      ${fila('alta-profe.html', 'persona', 'Crear mi perfil de profe')}
      ${fila('dar-clases.html', 'ingresos', 'Cuánto te llega de cada clase')}
    </div>`;
  main.prepend(s);
  s.querySelector('.ia-busca').addEventListener('submit', e => { if (!e.target.q.value.trim()) { e.preventDefault(); location.href = 'buscar.html'; } });

  // El plan de estudio vive en la portada: se enseña solo ese apartado
  if (window.pintarSigue) window.pintarSigue(); // sus últimas búsquedas y profes (index.html)
  const segunAncla = () => {
    const ver = /^#(plan|corrector)$/.test(location.hash);
    html.classList.toggle('ver-herramienta', ver);
    if (ver) scrollTo(0, 0);
    U.pintarCuenta();
  };
  addEventListener('hashchange', segunAncla); addEventListener('popstate', segunAncla);
  s.querySelector('[data-ver-plan]').addEventListener('click', () => setTimeout(segunAncla, 60));
  segunAncla();

  // ---------- Bienvenida (una sola vez) ----------
  if (leer('app-bienvenida') || location.hash) return;
  const b = document.createElement('div');
  b.className = 'bienvenida'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'Bienvenida a ClasUno');
  const pantallas = [
    ['Un profe cerca de casa', 'Filtra por asignatura, curso y barrio. El precio se ve antes de escribir, y no hay cuotas.',
      `<div class="bv-hoja bv-profe"><i style="background:#0B6B4C">L</i><span><b>Laura</b><small>Matemáticas · ESO</small></span><em>18 €</em></div>
       <div class="bv-hoja bv-profe"><i style="background:#2F5AA8">D</i><span><b>Daniel</b><small>Inglés · Bachillerato</small></span><em>15 €</em></div>`],
    ['Los deberes, con una foto', 'Te enseña en qué paso está el fallo y te da una pista para que lo intentes tú. Gratis.',
      `<div class="bv-hoja bv-ej"><span>2x + 6 = 14</span><span class="mal">2x = 14 + 6</span><small>${U.icono('ayuda', 'ico-app')} Al pasar el 6, cambia de signo</small></div>`],
    ['Sabes cómo va cada clase', 'Después de cada clase, un informe: qué han visto, qué cuesta y qué toca ahora.',
      `<div class="bv-hoja bv-inf"><b>Ecuaciones</b><div><i style="height:34%"></i><i style="height:48%"></i><i style="height:62%"></i><i style="height:86%"></i></div><small>Seguridad en el tema, clase a clase</small></div>`]
  ];
  b.innerHTML = `<button type="button" class="bv-saltar">Saltar</button>
    <div class="bv-pista" tabindex="0" aria-label="Qué puedes hacer">${pantallas.map(([t, p, m]) => `<section><div class="bv-dibujo" aria-hidden="true">${m}</div><h2>${t}</h2><p>${p}</p></section>`).join('')}</div>
    <div class="bv-pie"><div class="bv-puntos" aria-hidden="true">${pantallas.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>
      <button type="button" class="boton bv-sigue">Seguir</button>
      <p class="bv-entrar">¿Ya tienes cuenta? <a href="entrar.html">Entrar</a></p></div>`;
  document.body.append(b);
  html.classList.add('con-hoja');
  const pista = b.querySelector('.bv-pista'), puntos = [...b.querySelectorAll('.bv-puntos i')], sigue = b.querySelector('.bv-sigue');
  const actual = () => Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth));
  const pintar = () => { const n = actual(); puntos.forEach((p, i) => p.classList.toggle('on', i === n)); sigue.textContent = n === puntos.length - 1 ? 'Empezar' : 'Seguir'; };
  const cerrar = () => { guardar('app-bienvenida', '1'); b.classList.add('fuera'); html.classList.remove('con-hoja'); setTimeout(() => b.remove(), 400); };
  pista.addEventListener('scroll', pintar, { passive: true });
  sigue.onclick = () => { const n = actual(); if (n >= puntos.length - 1) cerrar(); else pista.scrollTo({ left: (n + 1) * pista.clientWidth, behavior: 'smooth' }); };
  b.querySelector('.bv-saltar').onclick = cerrar;
  b.querySelector('.bv-entrar a').addEventListener('click', () => guardar('app-bienvenida', '1'));
})();
