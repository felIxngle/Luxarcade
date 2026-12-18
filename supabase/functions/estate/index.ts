// Lux Estate – Spielserver (Supabase Edge Function "estate").
// Der Server ist die einzige Instanz, die den Spielstand ändert: Er prüft jeden Zug mit demselben Regelwerk wie der Browser
// (rules.js, bots.js – identische Kopien aus /estate), würfelt mit crypto und spielt die Bots. Browser senden nur Wünsche.
import { createClient } from "npm:@supabase/supabase-js@2";
import * as R from "./rules.js";
import { botMove, botTurnOf, autoMove } from "./bots.js";

const ORIGINS = new Set(["https://luxarcade.de", "https://www.luxarcade.de"]);
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LEVELS = ["easy", "normal", "hard"];
const BOT_NAMES = ["Anna", "Luca", "Max", "Sofia", "Noah"];
const LEVEL_DE: Record<string, string> = { easy: "Einfach", normal: "Normal", hard: "Schwer" };
const AFK_MS = 90_000;

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });

function headers(origin: string) {
  return {
    "Access-Control-Allow-Origin": ORIGINS.has(origin) ? origin : "https://luxarcade.de",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
}
const rng = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
const code6 = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHA[b % ALPHA.length]).join("");
const isInt = (n: unknown): n is number => Number.isInteger(n);

type Seat = { uid: string | null; name: string; token: string; bot: string | null };
type Row = { id: string; code: string; host: string; status: string; members: string[]; seats: Seat[]; rounds: number; edition?: string; state: any; ver: number; turn_at: string; updated_at: string };

/* Was der Browser zu sehen bekommt: keine Nutzer-IDs, dafür "me" und "isHost" */
function view(g: Row, uid: string) {
  const me = g.seats.findIndex((s) => s.uid === uid);
  let state = g.state;
  if (state) state = { ...state, players: state.players.map((p: any) => { const { uid: _u, ...rest } = p; return rest; }) };
  return {
    id: g.id, code: g.code, status: g.status, ver: g.ver, rounds: g.rounds, edition: g.edition || "lux", isHost: g.host === uid, me,
    seats: g.seats.map((s, i) => ({ name: s.name, token: s.token, bot: s.bot, me: i === me })),
    state,
  };
}

/* Bots (und abwesende Menschen nach Ablauf der Bedenkzeit) spielen lassen, Ereignisse sammeln */
function runBots(state: any, events: any[]) {
  for (let k = 0; k < 400 && state.phase !== "over"; k++) {
    const p = botTurnOf(state);
    if (p < 0) break;
    const a = botMove(state, p, state.players[p].bot, rng);
    const r = a && R.act(state, p, a, rng);
    if (!r || !r.ok) { // Sicherheitsnetz: nie hängen bleiben
      const fb = autoMove(state, p);
      const r2 = fb && R.act(state, p, fb, rng);
      if (!r2 || !r2.ok) break;
      state = r2.state;
    } else state = r.state;
    events.push(...state.ev);
  }
  return state;
}

async function load(id: unknown): Promise<Row | null> {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data } = await admin.from("estate_games").select("*").eq("id", id).maybeSingle();
  return data as Row | null;
}
/* Optimistisch speichern: nur wenn niemand dazwischen geschrieben hat */
async function save(g: Row, patch: Partial<Row>) {
  const { data, error } = await admin.from("estate_games").update({ ...patch, ver: g.ver + 1, updated_at: new Date().toISOString(), turn_at: new Date().toISOString() }).eq("id", g.id).eq("ver", g.ver).select("*").maybeSingle();
  if (error) throw error;
  return data as Row | null;
}

function freeToken(seats: Seat[], want?: unknown) {
  const taken = new Set(seats.map((s) => s.token));
  if (typeof want === "string" && R.TOKEN_IDS.includes(want) && !taken.has(want)) return want;
  return R.TOKEN_IDS.find((t: string) => !taken.has(t)) || R.TOKEN_IDS[0];
}

Deno.serve(async (req) => {
  const H = headers(req.headers.get("origin") || "");
  const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: H });
  const fail = (err: string, status = 400, extra: Record<string, unknown> = {}) => out({ ok: false, err, ...extra }, status);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
  if (req.method !== "POST") return fail("Nur POST", 405);

  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt || jwt.startsWith("sb_")) return fail("Bitte melde dich an.", 401);
  const { data: ud, error: ue } = await admin.auth.getUser(jwt);
  if (ue || !ud?.user) return fail("Bitte melde dich an.", 401);
  const user = ud.user, uid = user.id;
  const name = String(user.app_metadata?.username || user.user_metadata?.full_name || user.user_metadata?.name || "Spieler").slice(0, 24);

  let body: any;
  try { body = await req.json(); } catch { return fail("Ungültige Anfrage"); }
  if (!body || typeof body !== "object" || JSON.stringify(body).length > 4000) return fail("Ungültige Anfrage");
  const op = body.op;

  try {
    if (op === "mine") {
      const { data } = await admin.from("estate_games").select("code,status,state->round,updated_at").contains("members", [uid]).in("status", ["lobby", "play"]).order("updated_at", { ascending: false }).limit(5);
      return out({ ok: true, games: (data || []).map((g: any) => ({ code: g.code, status: g.status, round: g.round || 1 })) });
    }

    if (op === "create") {
      const { count } = await admin.from("estate_games").select("id", { count: "exact", head: true }).eq("host", uid).in("status", ["lobby", "play"]);
      if ((count || 0) >= 5) return fail("Du hast schon fünf offene Räume. Beende oder verlasse erst einen davon.");
      /* Aufräumen: alte Räume löschen */
      await admin.from("estate_games").delete().lt("updated_at", new Date(Date.now() - 14 * 864e5).toISOString());
      const seats: Seat[] = [{ uid, name, token: freeToken([], body.token), bot: null }];
      for (let k = 0; k < 5; k++) {
        const { data, error } = await admin.from("estate_games").insert({ code: code6(), host: uid, members: [uid], seats, rounds: 20 }).select("*").maybeSingle();
        if (!error && data) return out({ ok: true, game: view(data as Row, uid) });
      }
      return fail("Raum konnte nicht erstellt werden.", 500);
    }

    if (op === "join") {
      const code = String(body.code || "").toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(code)) return fail("Ungültiger Code.");
      for (let k = 0; k < 3; k++) {
        const { data: g0 } = await admin.from("estate_games").select("*").eq("code", code).maybeSingle();
        const g = g0 as Row | null;
        if (!g) return fail("Diesen Raum gibt es nicht (mehr).", 404);
        if (g.members.includes(uid)) return out({ ok: true, game: view(g, uid) });
        if (g.status !== "lobby") return fail("Dieses Spiel läuft schon. Neue Mitspieler können nur im Warteraum dazukommen.");
        if (g.seats.length >= 6) return fail("Der Raum ist voll.");
        const seats = [...g.seats, { uid, name, token: freeToken(g.seats, body.token), bot: null }];
        const s = await save(g, { seats, members: [...g.members, uid] });
        if (s) return out({ ok: true, game: view(s, uid) });
      }
      return fail("Bitte versuche es noch einmal.", 409);
    }

    const g = await load(body.id);
    if (!g || !g.members.includes(uid)) return fail("Raum nicht gefunden.", 404);
    const isHost = g.host === uid, mySeat = g.seats.findIndex((s) => s.uid === uid);

    if (op === "get") return out({ ok: true, game: view(g, uid) });

    /* ----- Warteraum ----- */
    if (["token", "addbot", "rmbot", "rounds", "edition", "start"].includes(op) && g.status !== "lobby") return fail("Das Spiel hat schon begonnen.");
    if (op === "token") {
      if (mySeat < 0) return fail("Kein Platz");
      if (!R.TOKEN_IDS.includes(body.token) || g.seats.some((s, i) => i !== mySeat && s.token === body.token)) return fail("Diese Figur ist schon vergeben.");
      const seats = g.seats.map((s, i) => i === mySeat ? { ...s, token: body.token } : s);
      const s = await save(g, { seats }); return s ? out({ ok: true, game: view(s, uid) }) : fail("Bitte noch einmal versuchen.", 409);
    }
    if (op === "addbot") {
      if (!isHost) return fail("Nur der Gastgeber kann Bots hinzufügen.");
      if (g.seats.length >= 6) return fail("Der Raum ist voll.");
      const level = LEVELS.includes(body.level) ? body.level : "normal";
      const n = g.seats.filter((s) => s.bot).length;
      const seats = [...g.seats, { uid: null, name: `${BOT_NAMES[n % 5]} (${LEVEL_DE[level]})`, token: freeToken(g.seats), bot: level }];
      const s = await save(g, { seats }); return s ? out({ ok: true, game: view(s, uid) }) : fail("Bitte noch einmal versuchen.", 409);
    }
    if (op === "rmbot") {
      if (!isHost) return fail("Nur der Gastgeber kann Bots entfernen.");
      if (!isInt(body.seat) || !g.seats[body.seat] || !g.seats[body.seat].bot) return fail("Kein Bot auf diesem Platz.");
      const seats = g.seats.filter((_, i) => i !== body.seat);
      const s = await save(g, { seats }); return s ? out({ ok: true, game: view(s, uid) }) : fail("Bitte noch einmal versuchen.", 409);
    }
    if (op === "rounds") {
      if (!isHost) return fail("Nur der Gastgeber legt die Spieldauer fest.");
      const r = [0, 10, 20, 30].includes(body.rounds) ? body.rounds : 20;
      const s = await save(g, { rounds: r }); return s ? out({ ok: true, game: view(s, uid) }) : fail("Bitte noch einmal versuchen.", 409);
    }
    if (op === "edition") {
      if (!isHost) return fail("Nur der Gastgeber wählt die Stadt.");
      const e = R.EDITION_IDS.includes(body.edition) ? body.edition : "lux";
      const s = await save(g, { edition: e }); return s ? out({ ok: true, game: view(s, uid) }) : fail("Bitte noch einmal versuchen.", 409);
    }
    if (op === "start") {
      if (!isHost) return fail("Nur der Gastgeber kann starten.");
      if (g.seats.length < 2) return fail("Es braucht mindestens zwei Spieler.");
      let state = R.newGame(g.seats.map((s) => ({ name: s.name, token: s.token, bot: s.bot })), { rounds: g.rounds || 0, edition: g.edition || "lux" });
      state.log.push("Das Spiel beginnt. Viel Glück!");
      const events: any[] = [];
      state = runBots(state, events); state.ev = events;
      const s = await save(g, { status: state.phase === "over" ? "done" : "play", state });
      return s ? out({ ok: true, game: view(s, uid) }) : fail("Bitte noch einmal versuchen.", 409);
    }
    if (op === "leave") {
      if (g.status !== "lobby") return out({ ok: true });
      const seats = g.seats.filter((s) => s.uid !== uid), members = g.members.filter((m) => m !== uid);
      const humans = seats.filter((s) => s.uid);
      if (!humans.length) { await admin.from("estate_games").delete().eq("id", g.id); return out({ ok: true }); }
      const host = isHost ? humans[0].uid! : g.host;
      /* Gastgeber wechselt: neuer Gastgeber rückt auf Platz 1 */
      const ordered = isHost ? [humans[0], ...seats.filter((s) => s !== humans[0])] : seats;
      await save(g, { seats: ordered, members, host });
      return out({ ok: true });
    }

    /* ----- Laufendes Spiel ----- */
    if (g.status !== "play" || !g.state) return op === "nudge" ? out({ ok: true, game: view(g, uid) }) : fail("Das Spiel läuft nicht.");
    if (op === "act") {
      if (mySeat < 0) return fail("Du spielst hier nicht mit.");
      if (body.ver !== g.ver) return fail("Der Spielstand hat sich gerade geändert.", 409, { game: view(g, uid), stale: true });
      const a = body.a;
      if (!a || typeof a !== "object" || typeof a.a !== "string" || a.a === "resign") return fail("Ungültige Aktion");
      const clean: any = { a: a.a };
      for (const k of ["t", "v", "to", "cashGive", "cashGet"]) if (k in a) clean[k] = a[k];
      for (const k of ["give", "get"]) if (Array.isArray(a[k])) clean[k] = a[k].slice(0, 12);
      const r = R.act(g.state, mySeat, clean, rng);
      if (!r.ok) return fail(r.err || "Zug nicht erlaubt", 400, { game: view(g, uid) });
      let state = r.state; state.players[mySeat].afk = 0;
      const events = [...state.ev];
      state = runBots(state, events); state.ev = events;
      const s = await save(g, { state, status: state.phase === "over" ? "done" : "play" });
      return s ? out({ ok: true, game: view(s, uid) }) : fail("Der Spielstand hat sich gerade geändert.", 409, { stale: true });
    }
    if (op === "resign") {
      if (mySeat < 0) return fail("Du spielst hier nicht mit.");
      const r = R.resign(g.state, mySeat);
      if (!r.ok) return fail(r.err || "Nicht möglich");
      let state = r.state; const events = [...state.ev];
      state = runBots(state, events); state.ev = events;
      const s = await save(g, { state, status: state.phase === "over" ? "done" : "play" });
      return s ? out({ ok: true, game: view(s, uid) }) : fail("Bitte noch einmal versuchen.", 409);
    }
    if (op === "nudge") {
      /* Wer zu lange nicht reagiert, bekommt einen vorsichtigen Ersatzzug. Nach drei Aussetzern übernimmt ein Bot den Platz. */
      let state = g.state;
      const p = R.actor(state);
      const idle = Date.now() - new Date(g.turn_at).getTime();
      if (p < 0 || p === mySeat || state.players[p].bot || idle < AFK_MS) return out({ ok: true, game: view(g, uid) });
      const a = autoMove(state, p);
      const r = a && R.act(state, p, a, rng);
      if (!r || !r.ok) return out({ ok: true, game: view(g, uid) });
      state = r.state; const events = [...state.ev];
      const pl = state.players[p]; pl.afk = (pl.afk || 0) + 1;
      if (pl.afk >= 3) { pl.bot = "normal"; pl.name = pl.name.replace(/( \(Bot\))?$/, " (Bot)"); state.log.push(`${pl.name} ist nicht mehr da – ein Bot spielt weiter.`); }
      state = runBots(state, events); state.ev = events;
      const s = await save(g, { state, status: state.phase === "over" ? "done" : "play" });
      return out({ ok: true, game: view(s || g, uid) });
    }
    return fail("Unbekannte Aktion");
  } catch (e) {
    console.error(e);
    return fail("Serverfehler. Bitte versuche es noch einmal.", 500);
  }
});
