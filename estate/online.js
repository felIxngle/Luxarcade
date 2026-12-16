/* Lux Estate – Online-Anbindung. Jede Aktion geht an die Edge Function "estate"; sie prüft den Zug,
   rechnet ihn mit demselben Regelwerk und speichert den Stand. Alle Mitspieler bekommen Änderungen über Supabase Realtime. */
let sbp = null, chan = null;
const client = () => sbp || (sbp = (async () => {
  if (!window.Arcade || !Arcade.enabled || typeof Arcade.client !== 'function') return null;
  return Arcade.client();
})());

async function call(body) {
  try {
    const sb = await client(); if (!sb) return { ok: false, err: 'Online-Spiele sind gerade nicht verfügbar.' };
    const { data: ses } = await sb.auth.getSession();
    if (!ses || !ses.session) return { ok: false, err: 'Bitte melde dich zuerst an.' };
    const { data, error } = await sb.functions.invoke('estate', { body });
    if (error) {
      let msg = 'Keine Verbindung zum Spielserver.', j = null;
      try { j = await error.context.json(); if (j && j.err) msg = j.err; } catch (e) {}
      return { ok: false, err: msg, game: j && j.game, stale: !!(j && j.stale) };
    }
    if (!data || !data.ok) return { ok: false, err: (data && data.err) || 'Unbekannter Fehler.' };
    return data;
  } catch (e) { return { ok: false, err: 'Keine Verbindung zum Spielserver.' }; }
}

export const create = token => call({ op: 'create', token });
export const join = (code, token) => call({ op: 'join', code, token });
export const get = id => call({ op: 'get', id });
export const lobby = (g, o) => call(Object.assign({ id: g.id }, o));
export const start = g => call({ op: 'start', id: g.id });
export const leave = g => call({ op: 'leave', id: g.id });
export const resign = g => call({ op: 'resign', id: g.id });
export const act = (g, a) => call({ op: 'act', id: g.id, ver: g.ver, a });
const nudge = id => call({ op: 'nudge', id });
export async function mine() { if (!window.Arcade || !Arcade.user || !Arcade.user()) return []; const r = await call({ op: 'mine' }); return r.ok ? r.games : []; }

/* Änderungen am Spiel abonnieren. Bei jeder Änderung holt der Browser den Stand über die Function (dort wird "me" berechnet). */
let watchdog = null, statusCb = null;
/* Einmalig registriert, damit mehrere Online-Spiele nacheinander keine doppelten Listener anhäufen */
const reconnect = () => { if (!document.hidden && statusCb) statusCb('reconnect'); };
addEventListener('online', reconnect);
document.addEventListener('visibilitychange', reconnect);
export async function listen(id, onGame, onStatus) {
  leaveChannel(); statusCb = onStatus || null;
  const sb = await client(); if (!sb) return;
  let pending = false;
  const pull = async () => { if (pending) return; pending = true; const r = await get(id); pending = false; if (r.ok) onGame(r.game); };
  chan = sb.channel('estate-' + id)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'estate_games', filter: 'id=eq.' + id }, () => pull())
    .subscribe(st => { if (st === 'SUBSCRIBED') pull(); else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') statusCb && statusCb('error'); });
  /* Sicherheitsnetz: falls Realtime ausfällt oder ein Mitspieler nicht reagiert, regelmäßig nachsehen und anstupsen */
  watchdog = setInterval(async () => {
    if (document.hidden) return;
    const r = await nudge(id);
    if (r.ok && r.game) onGame(r.game);
  }, 20000);
}
export function leaveChannel() {
  if (watchdog) clearInterval(watchdog); watchdog = null; statusCb = null;
  if (chan) { try { chan.unsubscribe(); } catch (e) {} chan = null; }
}
