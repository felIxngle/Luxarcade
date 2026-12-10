/* Netz: Raum-Nachrichten über Supabase Realtime (Broadcast). Mit ?local läuft alles über BroadcastChannel (nur zum Testen im selben Browser). */
window.Net = (() => {
'use strict';
const cfg = window.ARCADE_CONFIG || {}, local = /[?&]local\b/.test(location.search), id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('');
let cp = null;
const client = () => cp || (cp = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm').then(({ createClient }) =>
  createClient(cfg.url, cfg.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, realtime: { params: { eventsPerSecond: 20 } } })));
function open(code, onmsg, onstatus) {
  code = String(code == null ? '' : code).slice(0, 64);
  const okMsg = d => { if (typeof onmsg !== 'function') return; try { onmsg(d); } catch (x) { console.warn(x); } };
  const okStatus = s => { if (typeof onstatus === 'function') { try { onstatus(s); } catch (x) { console.warn(x); } } };
  const h = { id, send() {}, close() {} };
  if (local) { const bc = new BroadcastChannel('mp-' + code); bc.onmessage = e => { const d = e.data; if (d && typeof d === 'object' && !Array.isArray(d) && !(d.to && d.to !== id)) okMsg(d); }; h.send = o => { try { bc.postMessage(o); } catch (x) { console.warn(x); } }; h.close = () => { try { bc.close(); } catch (x) {} }; setTimeout(() => okStatus('ok'), 0); return h; }
  let ch = null, closed = false, ready = false;
  client().then(sb => {
    if (closed) return;
    ch = sb.channel('mp-' + code, { config: { broadcast: { self: false, ack: false } } });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => { if (!payload || typeof payload !== 'object' || Array.isArray(payload) || (payload.to && payload.to !== id)) return; okMsg(payload); });
    ch.subscribe(st => { if (closed) return; if (st === 'SUBSCRIBED') { ready = true; okStatus('ok'); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') okStatus('error'); else if (st === 'CLOSED' && !closed) okStatus('closed'); });
  }).catch(() => okStatus('error'));
  h.send = o => { if (ch && ready) { try { ch.send({ type: 'broadcast', event: 'm', payload: o }); } catch (x) { console.warn(x); } } };
  h.close = () => { closed = true; try { ch && ch.unsubscribe(); } catch (e) {} };
  return h;
}
return { open, id, local };
})();
