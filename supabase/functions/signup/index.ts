// lux.arcade – Konto anlegen (Supabase Edge Function "signup", verify_jwt = false).
// Stand wie in Supabase deployt. Erlaubt nur Anfragen von luxarcade.de (CORS).
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = new Set([
  "https://luxarcade.de",
  "https://www.luxarcade.de",
]);
const RESERVED = ["admin", "arcade", "support", "moderator", "system", "spieler", "root"];
const MAX_PER_HOUR = 5;          // neue Konten pro IP und Stunde
const MAX_GLOBAL_PER_HOUR = 200; // neue Konten insgesamt pro Stunde (Sicherung gegen verteilte Massenanmeldungen)
const WEAK = new Set([
  "12345678", "123456789", "1234567890", "87654321", "12341234", "11111111", "00000000",
  "password", "password1", "passwort", "passwort1", "qwertzui", "qwertyui", "qwertz123", "qwerty123",
  "abcdefgh", "abcd1234", "iloveyou", "1q2w3e4r", "asdfghjk", "hallo123", "fussball", "lux.arcade", "luxarcade",
]);

// Echte Client-IP: cf-connecting-ip setzt der vorgelagerte Proxy selbst. In x-forwarded-for ist nur der
// letzte Eintrag vertrauenswuerdig, der erste ist vom Client frei waehlbar.
function clientIp(req: Request): string {
  const cf = (req.headers.get("cf-connecting-ip") ?? "").trim();
  if (cf) return cf.slice(0, 64);
  const xff = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return (xff[xff.length - 1] ?? "unknown").slice(0, 64);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") ?? "";
  const cors = {
    "Access-Control-Allow-Origin": ORIGINS.has(origin) ? origin : "https://luxarcade.de",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  const send = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return send(405, { error: "Nur POST erlaubt." });

  let body: { username?: unknown; password?: unknown };
  try { body = await req.json(); } catch { return send(400, { error: "Ungültige Anfrage." }); }
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[A-Za-z0-9_.-]{3,20}$/.test(username)) return send(400, { error: "Benutzername: 3–20 Zeichen aus Buchstaben, Zahlen, _ . -" });
  if (RESERVED.some((r) => username.toLowerCase().includes(r))) return send(400, { error: "Dieser Benutzername ist nicht erlaubt." });
  if (password.length < 8 || password.length > 72) return send(400, { error: "Passwort: 8–72 Zeichen." });
  const pl = password.toLowerCase();
  if (WEAK.has(pl) || pl === username.toLowerCase() || /^(.)\1+$/.test(password)) {
    return send(400, { error: "Dieses Passwort ist zu einfach. Bitte wähle ein anderes." });
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Begrenzung pro IP und insgesamt
  const ip = clientIp(req);
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await admin.from("signup_attempts").select("id", { count: "exact", head: true }).eq("ip", ip).gt("created_at", since);
  if ((count ?? 0) >= MAX_PER_HOUR) return send(429, { error: "Zu viele neue Konten. Bitte später erneut versuchen." });
  const { count: all } = await admin.from("signup_attempts").select("id", { count: "exact", head: true }).gt("created_at", since);
  if ((all ?? 0) >= MAX_GLOBAL_PER_HOUR) return send(429, { error: "Gerade melden sich sehr viele an. Bitte später erneut versuchen." });
  await admin.from("signup_attempts").insert({ ip });
  await admin.from("signup_attempts").delete().lt("created_at", new Date(Date.now() - 86400_000).toISOString());

  // Auch Namen sperren, die ein Google-/Apple-Konto gewählt hat (supabase/011_social_login.sql)
  const { data: vergeben } = await admin.rpc("username_taken", { p_name: username });
  if (vergeben === true) return send(409, { error: "Dieser Benutzername ist schon vergeben." });

  const { error } = await admin.auth.admin.createUser({
    email: `${username.toLowerCase()}@spieler.arcade.invalid`,
    password,
    email_confirm: true,
    app_metadata: { username },
  });
  if (error) {
    const m = (error.message ?? "").toLowerCase();
    if (m.includes("already") || m.includes("exists") || m.includes("registered")) return send(409, { error: "Dieser Benutzername ist schon vergeben." });
    console.error("createUser", error.message);
    return send(500, { error: "Konto konnte nicht erstellt werden." });
  }
  return send(200, { ok: true });
});
