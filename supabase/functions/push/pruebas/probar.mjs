// Pruebas de la función «push» sin mandar nada a nadie: node supabase/functions/push/pruebas/probar.mjs (Node 22.18 o más)
// Comprueba el cifrado con el ejemplo oficial del RFC 8291, las firmas, lo que se manda a Apple, Google y los navegadores, y quién puede llamar.
import assert from 'node:assert/strict';
const b64u = b => Buffer.from(b).toString('base64url'), C = crypto.subtle;
const pem = b => `-----BEGIN PRIVATE KEY-----\n${Buffer.from(b).toString('base64').match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----`;

// Claves inventadas para la prueba
const EC = { name: 'ECDSA', namedCurve: 'P-256' }, RSA = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const vapid = await C.generateKey(EC, true, ['sign', 'verify']), apple = await C.generateKey(EC, true, ['sign', 'verify']), google = await C.generateKey(RSA, true, ['sign', 'verify']);
const env = { PUSH_PRUEBAS: '1', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'servicio', PUSH_CLAVE: 'clave-larga',
  VAPID_PUBLICA: b64u(await C.exportKey('raw', vapid.publicKey)), VAPID_PRIVADA: (await C.exportKey('jwk', vapid.privateKey)).d,
  APNS_CLAVE: pem(await C.exportKey('pkcs8', apple.privateKey)), APNS_KEY_ID: 'KID1234567', APNS_TEAM_ID: 'TEAM123456',
  FCM_CUENTA: JSON.stringify({ project_id: 'proyecto', client_email: 'a@b.iam.gserviceaccount.com', private_key: pem(await C.exportKey('pkcs8', google.privateKey)) }) };
globalThis.Deno = { env: { get: k => env[k] }, serve() { throw new Error('no debía arrancar'); } };
const { cifrarWeb, atender } = await import('../index.ts');

// 1. RFC 8291, apéndice A
const punto = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', pub = Buffer.from(punto, 'base64url');
const jwk = { kty: 'EC', crv: 'P-256', x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33)) }, ecdh = { name: 'ECDH', namedCurve: 'P-256' };
const par = { publicKey: await C.importKey('jwk', jwk, ecdh, true, []), privateKey: await C.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, ecdh, true, ['deriveBits']) };
const sale = await cifrarWeb(new TextEncoder().encode('When I grow up, I want to be a watermelon'), 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', { sal: Buffer.from('DGv6ra1nlYgDCS1FRnbzlw', 'base64url'), par });
assert.equal(b64u(sale), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
console.log('✓ cifrado del RFC 8291');

// 2. Un aviso a tres dispositivos (y uno que ya no existe)
const ua = await C.generateKey(ecdh, true, ['deriveBits']), claves = { p256dh: b64u(await C.exportKey('raw', ua.publicKey)), auth: b64u(crypto.getRandomValues(new Uint8Array(16))) };
const lista = [{ id: 1, plataforma: 'web', token: 'https://fcm.googleapis.com/fcm/send/abc', claves }, { id: 2, plataforma: 'android', token: 'tokenAndroid', claves: null }, { id: 3, plataforma: 'ios', token: 'a1b2', claves: null },
  { id: 4, plataforma: 'web', token: 'https://web.push.apple.com/viejo', claves }, { id: 5, plataforma: 'web', token: 'https://malo.example/', claves }];
let pedidas = [];
globalThis.fetch = async (u, o = {}) => {
  u = String(u); pedidas.push({ u, o });
  if (u.includes('/rest/v1/dispositivos') && o.method === 'DELETE') return new Response(null, { status: 204 });
  if (u.includes('/rest/v1/dispositivos')) return Response.json(lista);
  if (u.includes('/auth/v1/user')) return o.headers.Authorization === 'Bearer a.b.c' ? Response.json({ id: 'yo' }) : new Response('', { status: 401 });
  if (u.includes('oauth2.googleapis.com')) return Response.json({ access_token: 'acceso' });
  if (u.includes('/viejo')) return new Response('', { status: 410 });
  return new Response('{}', { status: u.includes('web') || u.includes('fcm/send') ? 201 : 200 });
};
const pedir = (cuerpo, cab = {}) => atender(new Request('https://f/push', { method: 'POST', headers: cab, body: JSON.stringify(cuerpo) }));
const aviso = { para: '11111111-1111-4111-8111-111111111111', titulo: 'Clase confirmada', texto: 'Laura · mié 7 ene, 17:00', ir: 'panel.html#calendario', tag: 'clase-1' };
assert.equal((await pedir(aviso, { 'x-clave-push': 'otra-clave!' })).status, 401);
assert.equal((await pedir(aviso)).status, 400); assert.equal(pedidas.length, 0);
const r = await (await pedir(aviso, { 'x-clave-push': 'clave-larga' })).json();
assert.deepEqual(r, { ok: true, enviados: 3, bajas: 1, fallos: 1 });
assert.ok(!pedidas.some(p => p.u.includes('malo.example')), 'nunca se llama a una dirección que no sea de un navegador');
assert.ok(pedidas.some(p => p.o.method === 'DELETE' && p.u.endsWith('id=eq.4')));
console.log('✓ reparto, bajas y direcciones no permitidas');

const verificar = async (t, clave, alg) => { const [a, b, f] = t.split('.'); assert.ok(await C.verify(alg, clave, Buffer.from(f, 'base64url'), Buffer.from(a + '.' + b)), 'firma'); return JSON.parse(Buffer.from(b, 'base64url')); };
const de = x => pedidas.find(p => p.u.includes(x)).o, ES = { name: 'ECDSA', hash: 'SHA-256' };
// Navegador: firma válida y el navegador puede abrir el mensaje
const w = de('fcm/send'), v = await verificar(w.headers.Authorization.match(/t=([^,]+)/)[1], vapid.publicKey, ES);
assert.equal(v.aud, 'https://fcm.googleapis.com'); assert.ok(v.exp - Date.now() / 1000 < 86400); assert.ok(/^[\w-]{1,32}$/.test(w.headers.Topic));
{ const b = Buffer.from(w.body), sal = b.subarray(0, 16), suya = b.subarray(21, 86), mia = Buffer.from(claves.p256dh, 'base64url');
  const comun = await C.deriveBits({ name: 'ECDH', public: await C.importKey('raw', suya, ecdh, false, []) }, ua.privateKey, 256);
  const h = async (salt, ikm, info, n) => C.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await C.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8);
  const ikm = await h(Buffer.from(claves.auth, 'base64url'), comun, Buffer.concat([Buffer.from('WebPush: info\0'), mia, suya]), 32);
  const k = await C.importKey('raw', await h(sal, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['decrypt']);
  const claro = Buffer.from(await C.decrypt({ name: 'AES-GCM', iv: await h(sal, ikm, Buffer.from('Content-Encoding: nonce\0'), 12) }, k, b.subarray(86)));
  assert.equal(claro.at(-1), 2); assert.deepEqual(JSON.parse(claro.subarray(0, -1)), { titulo: aviso.titulo, texto: aviso.texto, ir: aviso.ir, tag: aviso.tag }); }
console.log('✓ navegadores: firma VAPID y mensaje que se abre');
const g = await verificar(new URLSearchParams(de('oauth2').body).get('assertion'), google.publicKey, 'RSASSA-PKCS1-v1_5'); assert.ok(g.scope.endsWith('firebase.messaging'));
const m = JSON.parse(de('/v1/projects/proyecto/messages:send').body).message; assert.equal(m.token, 'tokenAndroid'); assert.equal(m.data.ir, aviso.ir); assert.equal(m.android.notification.channel_id, 'avisos');
console.log('✓ Android: cuenta de servicio y mensaje');
const i = de('api.push.apple.com'); assert.equal((await verificar(i.headers.authorization.slice(7), apple.publicKey, ES)).iss, 'TEAM123456'); assert.equal(i.headers['apns-topic'], 'com.clasuno.app'); assert.equal(JSON.parse(i.body).aps.alert.title, aviso.titulo);
console.log('✓ iPhone: firma y mensaje');

// 3. Desde la web
assert.deepEqual(await (await pedir({ tipo: 'estado' })).json(), { ok: true, ios: true, android: true, web: env.VAPID_PUBLICA });
assert.equal((await pedir({ tipo: 'prueba' }, { authorization: 'Bearer sb_publishable_x' })).status, 401);
assert.equal((await pedir({ tipo: 'prueba' }, { authorization: 'Bearer x.y.z' })).status, 401);
assert.equal((await (await pedir({ tipo: 'prueba' }, { authorization: 'Bearer a.b.c' })).json()).enviados, 3);
assert.equal((await pedir({ tipo: 'prueba' }, { authorization: 'Bearer a.b.c' })).status, 429);
pedidas = []; await pedir({ ...aviso, ir: 'https://malo.example' }, { 'x-clave-push': 'clave-larga' });
assert.equal(JSON.parse(de('messages:send').body).message.data.ir, 'panel.html', 'solo se abren páginas nuestras');
console.log('✓ quién puede llamar y a dónde lleva el aviso\nTodo bien');
