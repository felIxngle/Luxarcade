/* Rudelnacht – Verschlüsselung (WebCrypto).
   Der Raum läuft über einen offenen Kanal: Wer den Raumcode kennt, kann alle Nachrichten mitlesen. Deshalb:
   - Jedes Gerät hat ein eigenes Schlüsselpaar (ECDH P-256). Daraus entsteht mit dem Raumgerät ein gemeinsamer
     AES-GCM-Schlüssel, den kein Dritter kennt. Rollen und Nachtwahl laufen nur darüber, in beide Richtungen.
   - Die Spielerkennung ist der Hash des öffentlichen Schlüssels. Eine fremde Kennung zu behaupten nützt ohne den Schlüssel nichts.
   - Öffentliches (wer lebt, Meldungen) ist mit einem Raumschlüssel verschlüsselt und vom Raumgerät signiert (ECDSA).
   - Pakete werden auf feste Längen aufgefüllt, damit ihre Größe keine Rolle verrät. */
const sub = globalThis.crypto && crypto.subtle, enc = new TextEncoder(), dec = new TextDecoder();
export const moeglich = () => !!sub;
export const b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' }, SG = { name: 'ECDSA', namedCurve: 'P-256' }, SH = { name: 'ECDSA', hash: 'SHA-256' };
const hash = async s => new Uint8Array(await sub.digest('SHA-256', enc.encode(s)));

export async function kennung(pub) { return Array.from(await hash('rn-id|' + pub)).slice(0, 12).map(b => (b % 36).toString(36)).join(''); }
export async function neueIdentitaet(jwk) {
  let priv, j = jwk;
  if (!j) { const k = await sub.generateKey(EC, true, ['deriveBits']); j = await sub.exportKey('jwk', k.privateKey); priv = k.privateKey; }
  else priv = await sub.importKey('jwk', j, EC, true, ['deriveBits']);
  const pub = await sub.importKey('jwk', { kty: j.kty, crv: j.crv, x: j.x, y: j.y }, EC, true, []), roh = b64(new Uint8Array(await sub.exportKey('raw', pub)));
  return { jwk: j, priv, pub: roh, id: await kennung(roh) };
}
export async function neueSignatur(jwk) {
  let priv, j = jwk;
  if (!j) { const k = await sub.generateKey(SG, true, ['sign', 'verify']); j = await sub.exportKey('jwk', k.privateKey); priv = k.privateKey; }
  else priv = await sub.importKey('jwk', j, SG, true, ['sign']);
  const pub = await sub.importKey('jwk', { kty: j.kty, crv: j.crv, x: j.x, y: j.y }, SG, true, ['verify']);
  return { jwk: j, priv, pub: b64(new Uint8Array(await sub.exportKey('raw', pub))) };
}
export const pruefSchluessel = pub => sub.importKey('raw', unb64(pub), SG, false, ['verify']);
export const signiere = async (s, text) => b64(new Uint8Array(await sub.sign(SH, s.priv, enc.encode(text))));
export const stimmtSignatur = (key, sig, text) => sub.verify(SH, key, unb64(sig), enc.encode(text));
/* Fingerabdruck des Raumgeräts. Steht im Einladungslink hinter dem # und geht damit an keinen Server. */
export const fingerabdruck = async (code, pub, spub) => b64(await hash(['rn-fp', code, pub, spub].join('|'))).slice(0, 16);

export async function paarSchluessel(ich, fremd, code, hostPub, gastPub) {
  const pub = await sub.importKey('raw', unb64(fremd), EC, false, []), roh = await sub.deriveBits({ name: 'ECDH', public: pub }, ich.priv, 256);
  const k = await sub.importKey('raw', roh, 'HKDF', false, ['deriveKey']);
  return sub.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('rudelnacht|' + code), info: enc.encode(hostPub + '|' + gastPub) }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export const neuerRaumschluessel = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export const raumSchluessel = roh => sub.importKey('raw', unb64(roh), 'AES-GCM', false, ['encrypt', 'decrypt']);

export const laenge = o => enc.encode(JSON.stringify(o)).length;
/* art bindet jedes Paket an Zweck und Richtung: ein Paket lässt sich nicht als anderes wieder einspielen */
export async function schliesse(key, art, o, block = 256, min = 0) {
  const t = enc.encode(JSON.stringify(o)), n = Math.max(min, Math.ceil((t.length + 4) / block) * block), u = new Uint8Array(n);
  new DataView(u.buffer).setUint32(0, t.length); u.set(t, 4);
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await sub.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(art) }, key, u)), r = new Uint8Array(12 + c.length);
  r.set(iv); r.set(c, 12); return b64(r);
}
export async function oeffne(key, art, s) {
  const r = unb64(s), u = new Uint8Array(await sub.decrypt({ name: 'AES-GCM', iv: r.subarray(0, 12), additionalData: enc.encode(art) }, key, r.subarray(12)));
  const n = new DataView(u.buffer).getUint32(0); if (n > u.length - 4) throw new Error('Paket');
  return JSON.parse(dec.decode(u.subarray(4, 4 + n)));
}
