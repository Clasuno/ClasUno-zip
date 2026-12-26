/* Bienvenida de la app: qué es ClasUno, en tres pantallas, para quien la abre por primera vez sin cuenta.
   La carga app.js solo si index.html lo ha pedido en su cabecera (clase .con-bienvenida en <html>): abierta como app
   (instalada o nativa), sin sesión y sin haberla visto. Termina en «Crear cuenta gratis»; quien prefiere mirar antes, a la portada.
   Con la sesión iniciada no hay presentación: la app es el panel (irAlPanel, en index.html).
   Estilo: estilo.css → «Bienvenida». */
(() => {
  const U = window.U, html = document.documentElement;
  if (!U) return html.classList.remove('con-bienvenida');
  const visto = () => { try { localStorage.setItem('app-bienvenida', '1'); } catch (e) {} };
  const b = document.createElement('div');
  b.className = 'bienvenida'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'Bienvenida a ClasUno');
  const pantallas = [
    ['Un profe de confianza, cerca de casa', 'Clases particulares de Primaria a la universidad, en casa u online. El precio se ve antes de escribir.',
      `<div class="bv-hoja bv-profe"><i style="background:#0B6B4C">L</i><span><b>Laura</b><small>Matemáticas · ESO</small></span><em>18 €</em></div>
       <div class="bv-hoja bv-profe"><i style="background:#2F5AA8">D</i><span><b>Daniel</b><small>Inglés · Bachillerato</small></span><em>15 €</em></div>`],
    ['Los deberes, con una foto', 'Te enseña en qué paso está el fallo y te da una pista para que lo intentes tú. Gratis.',
      `<div class="bv-hoja bv-ej"><span>2x + 6 = 14</span><span class="mal">2x = 14 + 6</span><small>${U.icono('ayuda', 'ico-app')} Al pasar el 6, cambia de signo</small></div>`],
    ['Sabes cómo va cada clase', 'Después de cada clase, un informe: qué han visto, qué cuesta y qué toca ahora.',
      `<div class="bv-hoja bv-inf"><b>Ecuaciones</b><div><i style="height:34%"></i><i style="height:48%"></i><i style="height:62%"></i><i style="height:86%"></i></div><small>Seguridad en el tema, clase a clase</small></div>`]
  ];
  b.innerHTML = `<div class="bv-cab"><span class="bv-logo"><img src="assets/marca/icono.svg" alt="" width="28" height="28">clasuno<i>.</i></span><button type="button" class="bv-saltar">Saltar</button></div>
    <div class="bv-pista" tabindex="0" aria-label="Qué es ClasUno">${pantallas.map(([t, p, m]) => `<section><div class="bv-dibujo" aria-hidden="true">${m}</div><h2>${t}</h2><p>${p}</p></section>`).join('')}</div>
    <div class="bv-pie"><div class="bv-puntos" aria-hidden="true">${pantallas.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>
      <button type="button" class="boton bv-sigue">Seguir</button>
      <p class="bv-entrar">¿Ya tienes cuenta? <a href="entrar.html">Entrar</a></p></div>`;
  document.body.append(b);
  html.classList.add('con-hoja'); html.classList.remove('con-bienvenida');
  const pista = b.querySelector('.bv-pista'), puntos = [...b.querySelectorAll('.bv-puntos i')], sigue = b.querySelector('.bv-sigue'), saltar = b.querySelector('.bv-saltar');
  const actual = () => Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth));
  const pintar = () => {
    const n = actual(), fin = n >= puntos.length - 1; puntos.forEach((p, i) => p.classList.toggle('on', i === n));
    sigue.textContent = fin ? 'Crear cuenta gratis' : 'Seguir'; saltar.textContent = fin ? 'Mirar sin cuenta' : 'Saltar';
  };
  const cerrar = () => { visto(); b.classList.add('fuera'); html.classList.remove('con-hoja'); setTimeout(() => b.remove(), 400); };
  pista.addEventListener('scroll', pintar, { passive: true });
  sigue.onclick = () => { const n = actual(); if (n >= puntos.length - 1) { visto(); location.href = 'entrar.html?alta=familia'; } else pista.scrollTo({ left: (n + 1) * pista.clientWidth, behavior: 'smooth' }); };
  saltar.onclick = cerrar;
  b.querySelector('.bv-entrar a').addEventListener('click', visto);
})();
