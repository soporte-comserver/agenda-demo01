// Sesión simple del panel: una contraseña (ADMIN_PASSWORD) y una cookie firmada.
// Usa Web Crypto para funcionar tanto en el middleware como en las rutas de API.

export const COOKIE = 'sesion_fisio';

export async function tokenEsperado() {
  const secreto = process.env.SESSION_SECRET || '';
  const clave = process.env.ADMIN_PASSWORD || '';
  if (secreto.length < 16 || !clave) return null;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const firma = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`panel:${clave}`));
  return [...new Uint8Array(firma)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sesionValida(valor) {
  const esperado = await tokenEsperado();
  if (!esperado || !valor || valor.length !== esperado.length) return false;
  let dif = 0;
  for (let i = 0; i < valor.length; i++) dif |= valor.charCodeAt(i) ^ esperado.charCodeAt(i);
  return dif === 0;
}
