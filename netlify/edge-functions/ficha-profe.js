// Vista previa de la ficha de cada profe al compartir su enlace (WhatsApp, Instagram, Telegram, Google…).
// Los que hacen la vista previa no ejecutan JavaScript: leen el HTML tal cual. Así que, cuando el que pide
// profe.html?id=… es uno de ellos, esta función de Netlify (Edge Function, se publica sola con cada push)
// cambia el título, el texto y la imagen por los del profe: «Laura Méndez · Clases de Matemáticas en Chamberí».
// A las familias se les sirve la página tal cual (sin esperar a nada). Si algo falla, también.
// Solo usa la clave pública (la misma de web/assets/supa.js) y la lista pública de profes aprobados.

const SB = 'https://zlugjjcoatjdvvepilhx.supabase.co';
const CLAVE = 'sb_publishable_lOPLTjFBizSW4zwLd34L6w_B4GWWTAb';
const WEB = 'https://clasuno.com/';
const ROBOTS = /whatsapp|facebookexternalhit|facebot|meta-externalagent|instagram|telegrambot|twitterbot|linkedinbot|slackbot|discordbot|skypeuripreview|applebot|googlebot|bingbot|duckduckbot|yandex|pinterest|redditbot|embedly|vkshare|viber|line\/|snapchat|signal/i;

const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const corta = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
// «Matemáticas», «Matemáticas y Física», «Matemáticas, Física y Química»…
const lista = xs => xs.length < 2 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + (/ y /.test(xs[xs.length - 1]) ? ' y de ' : ' y ') + xs[xs.length - 1];
const euros = n => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')) + ' €/hora';

export async function buscarProfe(id) {
  const r = await fetch(SB + '/rest/v1/rpc/profes_publicos', {
    method: 'POST', headers: { apikey: CLAVE, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(2500)
  });
  if (!r.ok) return null;
  const todos = await r.json();
  return Array.isArray(todos) ? todos.find(p => p && p.id === id) || null : null;
}

// Cambia las etiquetas de la página por las del profe (la página trae las genéricas: ver web/profe.html)
export function ponerProfe(html, p, id) {
  const nombre = corta(p.nombre || 'Profe', 60);
  const asig = (Array.isArray(p.subjects) ? p.subjects : []).filter(Boolean).slice(0, 3);
  const zona = p.zone ? ' en ' + p.zone : '';
  const titulo = corta(nombre + (asig.length ? ' · Clases de ' + lista(asig) : ' · Profe particular') + zona, 110);
  const precio = Number(p.price) || 0;
  const datos = [[p.degree, p.center].filter(Boolean).join(', '), precio ? euros(precio) : ''].filter(Boolean).join(' · ');
  // Su primera clase, como la ha elegido (supabase/14-primera-clase.sql; si no hay dato, a prueba)
  const pct = [10, 20, 25, 30, 50].includes(Number(p.primera_pct)) ? Number(p.primera_pct) : 0;
  const primera = { prueba: 'La primera clase es a prueba.', gratis: 'La primera clase es gratis.', normal: '',
    descuento: pct ? `La primera clase tiene un ${pct} % de descuento.` : 'La primera clase es a prueba.' }[p.primera || 'prueba'] ?? 'La primera clase es a prueba.';
  const texto = corta([p.headline, datos, primera].filter(Boolean).join(' · ').replace(/\.\s·/g, ' ·'), 200);
  const foto = typeof p.avatar === 'string' && p.avatar.startsWith(SB + '/storage/') && !/["'<>()\\\s]/.test(p.avatar) ? p.avatar : '';
  const url = WEB + 'profe.html?id=' + encodeURIComponent(id);
  const meta = (prop, valor) => { html = html.replace(new RegExp('(<meta (?:property|name)="' + prop + '" content=")[^"]*(">)'), (_, a, b) => a + esc(valor) + b); };

  html = html.replace(/<title>[^<]*<\/title>/, '<title>' + esc(titulo + ' | ClasUno') + '</title>');
  meta('description', texto);
  meta('og:type', 'profile');
  meta('og:title', titulo);
  meta('og:description', texto);
  if (foto) {
    // La foto del profe es cuadrada: se enseña en pequeño al lado del texto
    meta('og:image', foto);
    meta('og:image:alt', 'Foto de ' + nombre);
    meta('twitter:card', 'summary');
    html = html.replace(/<meta property="og:image:width"[^>]*>/, '').replace(/<meta property="og:image:height"[^>]*>/, '');
  }
  html = html.replace(/(<meta property="og:description"[^>]*>)/, '$1\n<meta property="og:url" content="' + esc(url) + '"><link rel="canonical" href="' + esc(url) + '">');
  // Datos para Google (schema.org): la clase particular que ofrece este profe, con su precio y su zona.
  // Son los mismos datos que enseña la ficha a todo el mundo; no se añade nada privado.
  const ld = {
    '@context': 'https://schema.org', '@type': 'Service', name: titulo, serviceType: 'Clases particulares', url, description: texto,
    provider: { '@type': 'Person', name: nombre, jobTitle: 'Profe particular', ...(foto ? { image: foto } : {}), ...(p.headline ? { description: corta(p.headline, 160) } : {}) },
    broker: { '@type': 'Organization', name: 'ClasUno', url: WEB },
    ...(p.zone ? { areaServed: { '@type': 'Place', name: corta(p.zone, 80) } } : {}),
    ...(precio ? { offers: { '@type': 'Offer', price: precio.toFixed(2), priceCurrency: 'EUR', description: 'Precio por hora de clase' } } : {})
  };
  html = html.replace('</head>', '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n</head>');
  return html;
}

export default async (request, context) => {
  const res = await context.next();
  try {
    const id = new URL(request.url).searchParams.get('id') || '';
    if (!ROBOTS.test(request.headers.get('user-agent') || '') || !/^[\w-]{1,64}$/.test(id)) return res;
    if (res.status !== 200 || !(res.headers.get('content-type') || '').includes('text/html')) return res;
    const p = await buscarProfe(id);
    if (!p) return res;
    const original = await res.text();
    let html = original;
    try { html = ponerProfe(original, p, id); } catch (e) { /* se sirve la página tal cual */ }
    const cab = new Headers(res.headers); cab.delete('content-length'); cab.delete('etag');
    return new Response(html, { status: 200, headers: cab });
  } catch (e) {
    return res;
  }
};

export const config = { path: ['/profe.html', '/profe'] };
