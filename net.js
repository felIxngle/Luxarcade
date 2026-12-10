/* Netz: Raum-Nachrichten über Supabase Realtime (Broadcast). Mit ?local läuft alles über BroadcastChannel (nur zum Testen im selben Browser). */
window.Net = (() => {
'use strict';
const cfg = window.ARCADE_CONFIG || {}, local = /[?&]local\b/.test(location.search), id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');
let cp = null;
const client = () => cp || (cp = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm').then(({ createClient }) =>
  createClient(cfg.url, cfg.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, realtime: { params: { eventsPerSecond: 20 } } })));
function open(code, onmsg, onstatus) {
  const h = { id, send() {}, close() {} };
  if (local) { const bc = new BroadcastChannel('mp-' + code); bc.onmessage = e => { const d = e.data; if (d && typeof d === 'object' && !Array.isArray(d) && !(d.to && d.to !== id)) { try { onmsg(d); } catch (x) { console.warn(x); } } }; h.send = o => bc.postMessage(o); h.close = () => bc.close(); setTimeout(() => onstatus('ok'), 0); return h; }
  let ch = null, closed = false, ready = false;
  client().then(sb => {
    if (closed) return;
    ch = sb.channel('mp-' + code, { config: { broadcast: { self: false, ack: false } } });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => { if (!payload || typeof payload !== 'object' || Array.isArray(payload) || (payload.to && payload.to !== id)) return; try { onmsg(payload); } catch (e) { console.warn(e); } });
    ch.subscribe(st => { if (st === 'SUBSCRIBED') { ready = true; onstatus('ok'); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') onstatus('error'); else if (st === 'CLOSED' && !closed) onstatus('closed'); });
  }).catch(() => onstatus('error'));
  h.send = o => { if (ch && ready) ch.send({ type: 'broadcast', event: 'm', payload: o }); };
  h.close = () => { closed = true; try { ch && ch.unsubscribe(); } catch (e) {} };
  return h;
}
return { open, id, local };
})();
