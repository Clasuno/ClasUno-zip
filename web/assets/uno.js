/* Uno, la mascota de ClasUno Kids: un búho con birrete.
   UNO.svg() devuelve el dibujo; UNO.vivo(nodo) le da vida: parpadea, saluda con el ala, sigue el ratón con los ojos
   y, si el nodo es un botón, al pulsarlo salta y cambia lo que dice el bocadillo (data-bocadillo apunta a él).
   Con «reducir movimiento» activado en el sistema, se queda quieto. */
window.UNO = (() => {
  const svg = () => `<svg class="uno-svg" viewBox="0 0 220 240" aria-hidden="true" focusable="false">
    <ellipse class="uno-sombra" cx="110" cy="230" rx="58" ry="7"/>
    <g class="uno-cuerpo">
      <path class="uno-ala-i" d="M44 118C20 148 26 192 62 198C52 172 52 146 44 118Z"/>
      <g class="uno-ala-d"><path d="M176 118C200 148 194 192 158 198C168 172 168 146 176 118Z"/></g>
      <ellipse cx="110" cy="132" rx="72" ry="82" fill="#2F9BEA"/>
      <ellipse cx="110" cy="160" rx="46" ry="48" fill="#DFF1FF"/>
      <path d="M86 150q6 7 12 0M104 150q6 7 12 0M122 150q6 7 12 0M95 166q6 7 12 0M113 166q6 7 12 0M104 182q6 7 12 0" fill="none" stroke="#9FD0F5" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="82" cy="110" rx="32" ry="31" fill="#DFF1FF"/><ellipse cx="138" cy="110" rx="32" ry="31" fill="#DFF1FF"/>
      <g class="uno-ojos">
        <circle cx="82" cy="110" r="25" fill="#fff"/><circle cx="138" cy="110" r="25" fill="#fff"/>
        <g class="uno-pupilas"><circle cx="82" cy="112" r="12" fill="#1F2A44"/><circle cx="138" cy="112" r="12" fill="#1F2A44"/>
          <circle cx="86" cy="107" r="4" fill="#fff"/><circle cx="142" cy="107" r="4" fill="#fff"/></g>
      </g>
      <path d="M103 130h14l-7 12z" fill="#FFB020" stroke="#FFB020" stroke-width="5" stroke-linejoin="round"/>
      <ellipse cx="58" cy="140" rx="9" ry="6" fill="#FF8FA3" opacity=".75"/><ellipse cx="162" cy="140" rx="9" ry="6" fill="#FF8FA3" opacity=".75"/>
      <ellipse cx="90" cy="212" rx="13" ry="6" fill="#FFB020"/><ellipse cx="130" cy="212" rx="13" ry="6" fill="#FFB020"/>
      <path d="M80 58v16q30 14 60 0V58l-30 12z" fill="#2B3A5C"/>
      <path d="M56 50l54-22 54 22-54 22z" fill="#1F2A44"/>
      <g class="uno-borla"><path d="M110 50l38 6v24" fill="none" stroke="#FFC83D" stroke-width="3.5" stroke-linecap="round"/><path d="M142 78h12l-2 14h-8z" fill="#FFC83D"/></g>
      <circle cx="110" cy="50" r="4.5" fill="#FFC83D"/>
    </g>
  </svg>`;

  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FRASES = ['¡Hola! Soy Uno. ¿Hacemos los deberes juntos?', '¡Las tablas de multiplicar, chupadas!', 'Leer un ratito cada día es mi superpoder.',
    '¿Sabías que los búhos giran la cabeza casi entera?', 'Si algo no lo entiendes, se pregunta. ¡Siempre!', '¡Mochila lista para mañana!'];

  // Los ojos miran hacia el ratón (o el dedo), como mucho 5 unidades del dibujo
  const mirar = [];
  addEventListener('pointermove', e => mirar.forEach(p => {
    const r = p.getBoundingClientRect(); if (!r.width) return;
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, k = Math.min(5, d / 40);
    p.style.transform = `translate(${(dx / d * k).toFixed(2)}px,${(dy / d * k).toFixed(2)}px)`;
  }), { passive: true });

  function vivo(nodo, { frases = FRASES } = {}) {
    if (!nodo) return;
    nodo.insertAdjacentHTML('afterbegin', svg());
    if (quieto()) { nodo.classList.add('uno-quieto'); } else { nodo.classList.add('uno-vivo'); mirar.push(nodo.querySelector('.uno-pupilas')); }
    const bocadillo = nodo.dataset.bocadillo && document.getElementById(nodo.dataset.bocadillo);
    nodo.addEventListener('animationend', e => { if (e.animationName === 'unoSalta') nodo.classList.remove('uno-salta'); });
    if (nodo.tagName === 'BUTTON') {
      let i = 0;
      nodo.addEventListener('click', () => {
        if (!quieto()) { nodo.classList.remove('uno-salta'); void nodo.offsetWidth; nodo.classList.add('uno-salta'); }
        if (bocadillo) { i = (i + 1) % frases.length; bocadillo.textContent = frases[i]; bocadillo.classList.remove('nuevo'); void bocadillo.offsetWidth; bocadillo.classList.add('nuevo'); }
      });
    }
  }
  return { svg, vivo, FRASES };
})();
