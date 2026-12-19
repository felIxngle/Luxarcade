/* Lux Estate – Regelwerk. Reines JavaScript ohne Browser- oder Server-Abhängigkeiten:
   läuft im Browser (Spiel gegen Bots) und unverändert in der Supabase-Edge-Function (Online-Spiel, Server entscheidet).
   Kopie: supabase/functions/estate/rules.js muss identisch bleiben (siehe estate/README.md). */

export const START_CASH = 15000, PASS_START = 2000, JAIL_FINE = 500, JAIL = 10, GOTO_JAIL = 30, MAX_HOUSES = 5;
export const COLORS = ['#9a6b3f', '#7cc6e6', '#d66a92', '#e98a3a', '#c8323c', '#e6c13f', '#2e9e5b', '#2f5fd0'];
export const GROUP_NAMES = ['Bronze', 'Azur', 'Rosé', 'Amber', 'Rubin', 'Sonne', 'Smaragd', 'Saphir'];
export const HOUSE_COST = [500, 500, 1000, 1000, 1500, 1500, 2000, 2000];
export const PLAYER_COLORS = ['#d6ad55', '#3fb47a', '#4b8df0', '#b06cf0', '#e0604f', '#3fc9c9'];
export const TOKENS = [
  { id: 'ecar', name: 'Elektro-Limousine' }, { id: 'scooter', name: 'E-Scooter' }, { id: 'sneaker', name: 'Sneaker' },
  { id: 'hat', name: 'Goldener Zylinder' }, { id: 'duck', name: 'Goldene Ente' }, { id: 'sport', name: 'Sportwagen' },
  { id: 'watch', name: 'Luxusuhr' }, { id: 'rocket', name: 'Rakete' }, { id: 'diamond', name: 'Diamant' }, { id: 'king', name: 'Schach-König' }
];
export const TOKEN_IDS = TOKENS.map(t => t.id);

/* Mietstaffel aus dem Kaufpreis: [unbebaut, 1–4 Häuser, Hotel] */
const rentsFor = p => { const b = Math.round(p / 140) * 10; return [b, b * 5, b * 15, b * 40, b * 52, b * 64].map(v => Math.round(v / 10) * 10); };
const P = (name, g, price) => ({ type: 'prop', name, g, price, rents: rentsFor(price), house: HOUSE_COST[g] });
const J = name => ({ type: 'jet', name, price: 2000 });
const U = name => ({ type: 'util', name, price: 1500 });

export const BOARD = [
  { type: 'start', name: 'Start' },
  P('Hafengasse', 0, 600), { type: 'vault', name: 'Tresor' }, P('Kupferweg', 0, 700), { type: 'tax', name: 'Einkommensabgabe', amount: 2000 },
  J('Jet-Terminal Nord'),
  P('Atelierplatz', 1, 1000), { type: 'fortune', name: 'Fortuna' }, P('Galerieweg', 1, 1000), P('Museumsufer', 1, 1200),
  { type: 'jail', name: 'Gefängnis' },
  P('Weinbergstraße', 2, 1400), U('Stromwerk'), P('Rosengarten', 2, 1400), P('Opernring', 2, 1600),
  J('Jet-Terminal Ost'),
  P('Seepromenade', 3, 1800), { type: 'vault', name: 'Tresor' }, P('Jachtclub', 3, 1800), P('Leuchtturmkai', 3, 2000),
  { type: 'lounge', name: 'VIP-Lounge' },
  P('Theaterplatz', 4, 2200), { type: 'fortune', name: 'Fortuna' }, P('Kasinoallee', 4, 2200), P('Grand Boulevard', 4, 2400),
  J('Jet-Terminal Süd'),
  P('Goldkai', 5, 2600), P('Sonnenhang', 5, 2600), U('Glasfasernetz'), P('Panoramaweg', 5, 2800),
  { type: 'gotojail', name: 'Ab ins Gefängnis' },
  P('Villenviertel', 6, 3000), P('Parkresidenz', 6, 3000), { type: 'vault', name: 'Tresor' }, P('Diamantenhof', 6, 3200),
  J('Jet-Terminal West'),
  { type: 'fortune', name: 'Fortuna' }, P('Kronenhöhe', 7, 3500), { type: 'tax', name: 'Prunkabgabe', amount: 1000 }, P('Penthouse-Ring', 7, 4000)
];
BOARD.forEach((t, i) => { t.i = i; });
export const GROUPS = COLORS.map((_, g) => BOARD.filter(t => t.g === g && t.type === 'prop').map(t => t.i));
export const BUYABLE = t => !!BOARD[t] && (BOARD[t].type === 'prop' || BOARD[t].type === 'jet' || BOARD[t].type === 'util');

/* ---------- Editionen ----------
   Gleiche Regeln, Preise und Felder – nur andere Namen. s.ed merkt sich die Edition im Spielstand,
   damit Verlauf, Karten und Brett online wie offline dieselben Namen zeigen.
   streets: 22 Straßen in Brettreihenfolge (billig → teuer), stations: 4 Verkehrsfelder, utils: 2 Versorger. */
const ED = {
  lux: { name: 'Lux Classic', city: 'Lux Estate', tag: 'Das Original', flag: '◆', station: ['Jet-Terminal', 'Jet-Terminals', 'zum nächsten Jet-Terminal'] },
  erfurt: { name: 'Erfurt', city: 'Erfurt', tag: 'Thüringens Landeshauptstadt', flag: 'DE', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Herrenberg', 'Moskauer Platz', 'Magdeburger Allee', 'Nordhäuser Straße', 'Leipziger Straße', 'Juri-Gagarin-Ring', 'Bahnhofstraße', 'Löberstraße',
      'Michaelisstraße', 'Marktstraße', 'Wenigemarkt', 'Anger', 'Schlösserstraße', 'Fischmarkt', 'Gotthardtstraße', 'Allerheiligenstraße', 'Brühler Garten',
      'Egapark', 'Petersberg', 'Domplatz', 'Domstufen', 'Krämerbrücke'],
    stations: ['Hauptbahnhof', 'Bahnhof Erfurt-Nord', 'Flughafen Erfurt-Weimar', 'Stadtbahn Anger'], utils: ['Elektrizitätswerk', 'Wasserwerk'] },
  berlin: { name: 'Berlin', city: 'Berlin', tag: 'Hauptstadt', flag: 'DE', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Hermannstraße', 'Sonnenallee', 'Karl-Marx-Straße', 'Turmstraße', 'Müllerstraße', 'Schönhauser Allee', 'Kastanienallee', 'Oranienstraße',
      'Bergmannstraße', 'Simon-Dach-Straße', 'Torstraße', 'Friedrichstraße', 'Potsdamer Platz', 'Alexanderplatz', 'Hackescher Markt', 'Gendarmenmarkt', 'Museumsinsel',
      'Tauentzienstraße', 'Grunewald', 'Kurfürstendamm', 'Pariser Platz', 'Unter den Linden'],
    stations: ['Hauptbahnhof', 'Ostbahnhof', 'Flughafen BER', 'Südkreuz'], utils: ['Elektrizitätswerk', 'Wasserwerk'] },
  muenchen: { name: 'München', city: 'München', tag: 'Weltstadt mit Herz', flag: 'DE', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Hasenbergl', 'Neuperlach', 'Landsberger Straße', 'Dachauer Straße', 'Schleißheimer Straße', 'Lindwurmstraße', 'Sendlinger Straße', 'Leopoldstraße',
      'Gärtnerplatz', 'Viktualienmarkt', 'Odeonsplatz', 'Ludwigstraße', 'Englischer Garten', 'Prinzregentenstraße', 'Kaufingerstraße', 'Neuhauser Straße', 'Theatinerstraße',
      'Nymphenburg', 'Bogenhausen', 'Herzogpark', 'Marienplatz', 'Maximilianstraße'],
    stations: ['Hauptbahnhof', 'Ostbahnhof', 'Flughafen MUC', 'Bahnhof Pasing'], utils: ['Isarkraftwerk', 'Wasserwerk'] },
  hamburg: { name: 'Hamburg', city: 'Hamburg', tag: 'Tor zur Welt', flag: 'DE', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Veddel', 'Wilhelmsburg', 'Wandsbeker Chaussee', 'Steindamm', 'Reeperbahn', 'Schulterblatt', 'Ottenser Hauptstraße', 'Landungsbrücken',
      'Speicherstadt', 'HafenCity', 'Fischmarkt', 'Spitalerstraße', 'Mönckebergstraße', 'Rathausmarkt', 'Große Bleichen', 'Neuer Wall', 'Jungfernstieg',
      'Eppendorfer Baum', 'Harvestehude', 'Blankenese', 'Ballindamm', 'Elbchaussee'],
    stations: ['Hauptbahnhof', 'Dammtor', 'Flughafen HAM', 'Bahnhof Altona'], utils: ['Elektrizitätswerk', 'Wasserwerk'] },
  wien: { name: 'Wien', city: 'Wien', tag: 'Österreich', flag: 'AT', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Favoritenstraße', 'Simmeringer Hauptstraße', 'Ottakringer Straße', 'Thaliastraße', 'Meidlinger Hauptstraße', 'Neubaugasse', 'Naschmarkt', 'Mariahilfer Straße',
      'Praterstraße', 'Prater', 'Landstraßer Hauptstraße', 'Josefstädter Straße', 'Wiedner Hauptstraße', 'Schottenring', 'Döbling', 'Hietzing', 'Grinzing',
      'Kärntner Straße', 'Graben', 'Kohlmarkt', 'Ringstraße', 'Stephansplatz'],
    stations: ['Hauptbahnhof', 'Westbahnhof', 'Flughafen Schwechat', 'Praterstern'], utils: ['Elektrizitätswerk', 'Wasserwerk'] },
  newyork: { name: 'New York', city: 'New York', tag: 'USA', flag: 'US', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Fordham Road', 'Grand Concourse', 'Flatbush Avenue', 'Atlantic Avenue', 'Bedford Avenue', 'Canal Street', 'Bowery', 'Delancey Street',
      'Broadway', '42nd Street', 'Times Square', 'Battery Park', 'Brooklyn Bridge', 'Wall Street', 'Greenwich Village', 'SoHo', 'Tribeca',
      'Central Park West', 'Madison Avenue', 'Park Avenue', 'Billionaires’ Row', 'Fifth Avenue'],
    stations: ['Grand Central', 'Penn Station', 'JFK Airport', 'LaGuardia Airport'], utils: ['Power Plant', 'Water Works'] },
  madrid: { name: 'Madrid', city: 'Madrid', tag: 'España', flag: 'ES', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Puente de Vallecas', 'Lavapiés', 'Calle de Embajadores', 'Calle de Toledo', 'La Latina', 'Malasaña', 'Chueca', 'Calle de Fuencarral',
      'Calle Mayor', 'Plaza Mayor', 'Puerta del Sol', 'Plaza de España', 'Calle de Alcalá', 'Gran Vía', 'Retiro', 'Plaza de Cibeles', 'Paseo del Prado',
      'Calle de Velázquez', 'Paseo de la Castellana', 'Calle de Serrano', 'La Moraleja', 'Calle de Ortega y Gasset'],
    stations: ['Atocha', 'Chamartín', 'Aeropuerto Barajas', 'Príncipe Pío'], utils: ['Central Eléctrica', 'Canal de Agua'] },
  koeln: { name: 'Köln', city: 'Köln', tag: 'Rheinmetropole', flag: 'DE', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Chorweiler', 'Kalk', 'Mülheimer Freiheit', 'Neusser Straße', 'Venloer Straße', 'Ehrenstraße', 'Zülpicher Straße', 'Aachener Straße',
      'Severinstraße', 'Südstadt', 'Belgisches Viertel', 'Friesenplatz', 'Rheinauhafen', 'Heumarkt', 'Alter Markt', 'Rheinpark', 'Dom-Roncalliplatz',
      'Hohenzollernbrücke', 'Hohe Straße', 'Schildergasse', 'Marienburg', 'Hohenzollernring'],
    stations: ['Hauptbahnhof', 'Messe/Deutz', 'Flughafen Köln/Bonn', 'Bahnhof Süd'], utils: ['Rheinenergie', 'Wasserwerk'] },
  paris: { name: 'Paris', city: 'Paris', tag: 'France', flag: 'FR', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Belleville', 'Rue de Ménilmontant', 'Rue Oberkampf', 'Canal Saint-Martin', 'Montmartre', 'Pigalle', 'Rue Mouffetard', 'Quartier Latin',
      'Rue de Rivoli', 'Le Marais', 'Place des Vosges', 'Jardin du Luxembourg', 'Place de la Concorde', 'Louvre', 'Pont Alexandre III', 'Champ-de-Mars',
      'Tour Eiffel', 'Trocadéro', 'Place Vendôme', 'Rue du Faubourg Saint-Honoré', 'Avenue Montaigne', 'Champs-Élysées'],
    stations: ['Gare du Nord', 'Gare de Lyon', 'Aéroport Charles-de-Gaulle', 'Gare Montparnasse'], utils: ['Centrale Électrique', 'Château d’Eau'] },
  london: { name: 'London', city: 'London', tag: 'United Kingdom', flag: 'GB', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Old Kent Road', 'Whitechapel Road', 'Brick Lane', 'Camden Market', 'Portobello Road', 'Angel Islington', 'Borough Market', 'Tate Modern',
      'Tower Bridge', 'Shoreditch', 'Covent Garden', 'Trafalgar Square', 'Leicester Square', 'Piccadilly', 'Oxford Street', 'Regent Street', 'Bond Street',
      'Whitehall', 'Westminster', 'Buckingham Palace', 'Kensington Palace Gardens', 'Mayfair'],
    stations: ['King’s Cross', 'Paddington', 'Heathrow Airport', 'Liverpool Street'], utils: ['Battersea Power', 'Thames Water'] },
  rom: { name: 'Rom', city: 'Roma', tag: 'Italia', flag: 'IT', station: ['Station', 'Stationen', 'zur nächsten Station'],
    streets: ['Via Casilina', 'Pigneto', 'San Lorenzo', 'Testaccio', 'Via Tiburtina', 'Monti', 'Campo de’ Fiori', 'Trastevere',
      'Pantheon', 'Piazza Navona', 'Fontana di Trevi', 'Circo Massimo', 'Fori Imperiali', 'Colosseo', 'Via del Corso', 'Piazza di Spagna', 'Via Veneto',
      'Parioli', 'Aventino', 'Villa Borghese', 'Via Appia Antica', 'Via Condotti'],
    stations: ['Roma Termini', 'Roma Tiburtina', 'Aeroporto Fiumicino', 'Roma Ostiense'], utils: ['Centrale Elettrica', 'Acquedotto'] }
};
const PROP_T = BOARD.filter(t => t.type === 'prop').map(t => t.i), JET_T = BOARD.filter(t => t.type === 'jet').map(t => t.i), UTIL_T = BOARD.filter(t => t.type === 'util').map(t => t.i);
Object.values(ED).forEach(e => {
  e.names = BOARD.map(t => t.name);
  if (e.streets) PROP_T.forEach((t, k) => { e.names[t] = e.streets[k]; });
  if (e.stations) JET_T.forEach((t, k) => { e.names[t] = e.stations[k]; });
  if (e.utils) UTIL_T.forEach((t, k) => { e.names[t] = e.utils[k]; });
});
export const EDITIONS = ED;
export const EDITION_IDS = Object.keys(ED);
export const edition = s => ED[s && s.ed] || ED.lux;
export const tname = (s, t) => edition(s).names[t];
/* Platzhalter in Kartentexten: {24} = Name von Feld 24, {next} = „zum nächsten …“ Verkehrsfeld */
export const cardText = (s, txt) => String(txt).replace(/\{(\d+|next)\}/g, (m, k) => k === 'next' ? edition(s).station[2] : tname(s, +k));

/* Karten: k = Art, v = Wert */
export const FORTUNE = [
  { text: 'Privatjet gechartert: Rücke vor bis Start.', k: 'goto', v: 0 },
  { text: 'Premierenabend: Rücke vor zum Feld „{24}“.', k: 'goto', v: 24 },
  { text: 'Einladung zum Dinner: Rücke vor zum Feld „{11}“.', k: 'goto', v: 11 },
  { text: 'Penthouse-Besichtigung: Rücke vor zum Feld „{39}“.', k: 'goto', v: 39 },
  { text: 'Fahr {next}. Gehört das Feld jemandem, zahlst du die doppelte Gebühr.', k: 'nearjet' },
  { text: 'Fahr zum nächsten Versorger. Gehört er jemandem, zahlst du das Zehnfache deines Wurfs.', k: 'nearutil' },
  { text: 'Deine Aktien zahlen Dividende: +500.', k: 'cash', v: 500 },
  { text: 'Freikarte: Du kommst einmal kostenlos aus dem Gefängnis.', k: 'free' },
  { text: 'Falsch abgebogen: Gehe 3 Felder zurück.', k: 'back', v: 3 },
  { text: 'Steuerprüfung! Gehe direkt ins Gefängnis, ohne über Start zu ziehen.', k: 'jail' },
  { text: 'Renovierung: Zahle 250 pro Haus und 1.000 pro Hotel.', k: 'repair', v: [250, 1000] },
  { text: 'Zu schnell unterwegs auf „{16}“: −150.', k: 'cash', v: -150 },
  { text: 'Reise ab „{5}“: Rücke dorthin vor. Ziehst du über Start, bekommst du 2.000.', k: 'goto', v: 5 },
  { text: 'Du wirst Vorsitz im Golfclub: Zahle jedem Mitspieler 500.', k: 'payeach', v: 500 },
  { text: 'Dein Baukredit ist abbezahlt: +1.500.', k: 'cash', v: 1500 }
];
export const VAULT = [
  { text: 'Dein Start-up wird übernommen: +2.000.', k: 'cash', v: 2000 },
  { text: 'Kunstauktion: Dein Gemälde bringt +1.000.', k: 'cash', v: 1000 },
  { text: 'Yacht-Wartung: −1.000.', k: 'cash', v: -1000 },
  { text: 'Concierge-Gebühr: −500.', k: 'cash', v: -500 },
  { text: 'Freikarte: Du kommst einmal kostenlos aus dem Gefängnis.', k: 'free' },
  { text: 'Insiderhandel? Gehe direkt ins Gefängnis.', k: 'jail' },
  { text: 'Rücke vor bis Start.', k: 'goto', v: 0 },
  { text: 'Gala-Abend: Jeder Mitspieler zahlt dir 200.', k: 'collecteach', v: 200 },
  { text: 'Steuererstattung: +200.', k: 'cash', v: 200 },
  { text: 'Lebensversicherung wird fällig: +1.000.', k: 'cash', v: 1000 },
  { text: 'Privatklinik: −1.000.', k: 'cash', v: -1000 },
  { text: 'Internat der Kinder: −500.', k: 'cash', v: -500 },
  { text: 'Beraterhonorar: +250.', k: 'cash', v: 250 },
  { text: 'Fassadensanierung: Zahle 400 pro Haus und 1.150 pro Hotel.', k: 'repair', v: [400, 1150] },
  { text: 'Zweiter Platz beim Concours d’Élégance: +100.', k: 'cash', v: 100 },
  { text: 'Erbschaft: +1.000.', k: 'cash', v: 1000 }
];

export const fmt = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('de-DE') + ' L';
const clone = o => JSON.parse(JSON.stringify(o));
let rnd = Math.random;
const isInt = n => Number.isInteger(n);

/* ---------- Spielstand ---------- */
export function newGame(seats, opts) {
  opts = opts || {};
  const n = Math.max(2, Math.min(6, seats.length));
  const players = seats.slice(0, n).map((s, i) => ({
    name: String(s.name || 'Spieler ' + (i + 1)).slice(0, 24), token: TOKEN_IDS.includes(s.token) ? s.token : TOKEN_IDS[i],
    color: PLAYER_COLORS[i], cash: START_CASH, pos: 0, jail: 0, free: 0, out: false, bot: s.bot || null, uid: s.uid || null, afk: 0
  }));
  const ed = EDITIONS[opts.edition] ? opts.edition : 'lux';
  const rounds = isInt(opts.rounds) && opts.rounds >= 5 && opts.rounds <= 60 ? opts.rounds : 0;
  return {
    v: 1, ed, players, own: Array(40).fill(-1), lv: Array(40).fill(0), mort: Array(40).fill(0),
    cur: 0, phase: 'roll', dice: [0, 0], dbl: 0, round: 1, maxRounds: rounds, turns: 0,
    auction: null, debt: null, trade: null, card: null, after: null, last: null, util: 0,
    log: [], ev: [], seq: 0, winner: -1, tradeCool: Array(n).fill(-9), at: 0
  };
}

/* ---------- Hilfen ---------- */
export const alive = s => s.players.map((p, i) => i).filter(i => !s.players[i].out);
export const ownsAll = (s, p, g) => GROUPS[g].every(t => s.own[t] === p);
export const countType = (s, p, type) => BOARD.filter(t => t.type === type && s.own[t.i] === p).length;
export function rentOf(s, t, roll, mult) {
  const b = BOARD[t], o = s.own[t];
  if (o < 0 || s.mort[t]) return 0;
  if (b.type === 'prop') { const l = s.lv[t]; return l === 0 ? (ownsAll(s, o, b.g) ? b.rents[0] * 2 : b.rents[0]) : b.rents[l]; }
  if (b.type === 'jet') return 250 * Math.pow(2, countType(s, o, 'jet') - 1) * (mult || 1);
  if (b.type === 'util') return roll * (mult === 10 ? 100 : countType(s, o, 'util') === 2 ? 100 : 40);
  return 0;
}
export const mortValue = t => Math.floor(BOARD[t].price / 2);
export const unmortCost = t => Math.ceil(BOARD[t].price * 0.55 / 10) * 10;
export function worth(s, p) {
  let w = s.players[p].cash;
  BOARD.forEach(t => { if (s.own[t.i] === p) { w += s.mort[t.i] ? mortValue(t.i) : t.price; if (t.type === 'prop') w += s.lv[t.i] * t.house; } });
  return w;
}
/* Was ein Spieler durch Verkauf und Hypotheken höchstens flüssig machen kann */
export function liquid(s, p) {
  let w = s.players[p].cash;
  BOARD.forEach(t => { if (s.own[t.i] === p) { if (t.type === 'prop') w += s.lv[t.i] * Math.floor(t.house / 2); if (!s.mort[t.i]) w += mortValue(t.i); } });
  return w;
}
export function canBuild(s, p, t) {
  const b = BOARD[t];
  if (!b || b.type !== 'prop' || s.own[t] !== p || !ownsAll(s, p, b.g) || s.lv[t] >= MAX_HOUSES) return false;
  const gr = GROUPS[b.g];
  if (gr.some(x => s.mort[x])) return false;
  if (s.lv[t] > Math.min(...gr.map(x => s.lv[x]))) return false;
  return s.players[p].cash >= b.house;
}
export function canSellHouse(s, p, t) {
  const b = BOARD[t];
  if (!b || b.type !== 'prop' || s.own[t] !== p || s.lv[t] <= 0) return false;
  return s.lv[t] >= Math.max(...GROUPS[b.g].map(x => s.lv[x]));
}
export function canMortgage(s, p, t) {
  const b = BOARD[t];
  if (!BUYABLE(t) || s.own[t] !== p || s.mort[t]) return false;
  return !(b.type === 'prop' && GROUPS[b.g].some(x => s.lv[x] > 0));
}
export const canUnmortgage = (s, p, t) => BUYABLE(t) && s.own[t] === p && !!s.mort[t] && s.players[p].cash >= unmortCost(t);

/* Wer ist gerade am Zug (für die aktuelle Entscheidung)? */
export function actor(s) {
  if (s.phase === 'over') return -1;
  if (s.trade) return s.trade.to;
  if (s.phase === 'auction') return s.auction.act[s.auction.i];
  if (s.phase === 'debt') return s.debt.who;
  return s.cur;
}

/* Alle Züge, die ein Spieler jetzt machen darf (für Oberfläche, Bots und Prüfung) */
export function legal(s, p) {
  const out = [];
  if (actor(s) !== p) return out;
  const me = s.players[p];
  if (s.trade) return [{ a: 'accept' }, { a: 'reject' }];
  if (s.phase === 'auction') return [{ a: 'bid' }, { a: 'pass' }];
  if (s.phase === 'buy') { out.push({ a: 'decline' }); if (me.cash >= BOARD[me.pos].price) out.push({ a: 'buy' }); }
  if (s.phase === 'roll') { out.push({ a: 'roll' }); if (me.jail) { if (me.cash >= JAIL_FINE) out.push({ a: 'payjail' }); if (me.free) out.push({ a: 'usefree' }); } }
  if (s.phase === 'end') out.push({ a: 'end' });
  if (s.phase === 'debt') { if (me.cash >= s.debt.amount) out.push({ a: 'paydebt' }); out.push({ a: 'bankrupt' }); }
  if (s.phase === 'roll' || s.phase === 'end' || s.phase === 'debt' || s.phase === 'buy') {
    for (let t = 0; t < 40; t++) {
      if (s.phase !== 'debt' && s.phase !== 'buy' && canBuild(s, p, t)) out.push({ a: 'build', t });
      if (canSellHouse(s, p, t)) out.push({ a: 'sell', t });
      if (canMortgage(s, p, t)) out.push({ a: 'mortgage', t });
      if (s.phase !== 'debt' && canUnmortgage(s, p, t)) out.push({ a: 'unmortgage', t });
    }
  }
  if ((s.phase === 'roll' || s.phase === 'end') && !s.trade) out.push({ a: 'offer' });
  return out;
}

/* ---------- Ein Zug ----------
   act(state, spieler, aktion, rng) → { ok, err, state }. Der übergebene Stand bleibt unverändert.
   rng: () => Zahl in [0,1) – im Browser Math.random, auf dem Server crypto. */
export function act(state, p, a, rng) {
  if (!a || typeof a !== 'object' || typeof a.a !== 'string') return { ok: false, err: 'Ungültige Aktion' };
  if (!isInt(p) || p < 0 || p >= state.players.length) return { ok: false, err: 'Unbekannter Spieler' };
  if (state.phase === 'over') return { ok: false, err: 'Das Spiel ist vorbei' };
  if (actor(state) !== p) return { ok: false, err: 'Du bist nicht am Zug' };
  const s = clone(state);
  s.ev = []; s.seq++;
  const r = rng || Math.random; rnd = r;
  const err = step(s, p, a, r);
  if (!err && s.phase !== 'over' && s.turns > 1500) endGame(s);
  if (err) return { ok: false, err };
  if (s.log.length > 60) s.log = s.log.slice(-60);
  return { ok: true, state: s };
}

const log = (s, txt) => { s.log.push(txt); };
const ev = (s, e) => { s.ev.push(e); };
const name = (s, p) => s.players[p].name;

function step(s, p, a, r) {
  const me = s.players[p], t = a.t;
  if (['build', 'sell', 'mortgage', 'unmortgage'].includes(a.a) && !(isInt(t) && t >= 0 && t < 40)) return 'Ungültiges Feld';
  switch (a.a) {
    case 'roll': {
      if (s.phase !== 'roll') return 'Jetzt nicht würfeln';
      const d1 = 1 + Math.floor(r() * 6), d2 = 1 + Math.floor(r() * 6), dbl = d1 === d2;
      s.dice = [d1, d2]; ev(s, { k: 'dice', p, d: [d1, d2] });
      if (me.jail) {
        if (dbl) { me.jail = 0; log(s, `${name(s, p)} würfelt einen Pasch und kommt frei.`); ev(s, { k: 'free', p }); moveBy(s, p, d1 + d2); s.dbl = 0; return afterLand(s, p, false); }
        me.jail++;
        if (me.jail > 3) {
          log(s, `${name(s, p)} muss nach drei Versuchen ${fmt(JAIL_FINE)} zahlen.`);
          me.jail = 0;
          s.after = 'end';
          return chargeTag(s, p, JAIL_FINE, -1, 'jailmove:' + (d1 + d2));
        }
        log(s, `${name(s, p)} bleibt im Gefängnis (${d1}+${d2}).`); s.phase = 'end'; return null;
      }
      if (dbl) { s.dbl++; if (s.dbl >= 3) { log(s, `${name(s, p)} würfelt dreimal Pasch und muss ins Gefängnis.`); toJail(s, p); s.phase = 'end'; return null; } }
      else s.dbl = 0;
      moveBy(s, p, d1 + d2);
      return afterLand(s, p, dbl);
    }
    case 'payjail':
      if (s.phase !== 'roll' || !me.jail || me.cash < JAIL_FINE) return 'Nicht möglich';
      pay(s, p, -1, JAIL_FINE); me.jail = 0; log(s, `${name(s, p)} zahlt ${fmt(JAIL_FINE)} und ist frei.`); ev(s, { k: 'free', p }); return null;
    case 'usefree':
      if (s.phase !== 'roll' || !me.jail || !me.free) return 'Nicht möglich';
      me.free--; me.jail = 0; log(s, `${name(s, p)} nutzt eine Freikarte.`); ev(s, { k: 'free', p }); return null;
    case 'buy': {
      if (s.phase !== 'buy') return 'Nichts zu kaufen';
      const b = BOARD[me.pos];
      if (me.cash < b.price) return 'Nicht genug Geld';
      pay(s, p, -1, b.price); s.own[me.pos] = p; log(s, `${name(s, p)} kauft ${tname(s, me.pos)} für ${fmt(b.price)}.`); ev(s, { k: 'buy', p, t: me.pos });
      return finishLanding(s, p);
    }
    case 'decline': {
      if (s.phase !== 'buy') return 'Nichts abzulehnen';
      const act = alive(s).filter(i => s.players[i].cash > 0);
      const order = [];
      for (let k = 1; k <= s.players.length; k++) { const i = (p + k) % s.players.length; if (act.includes(i)) order.push(i); }
      log(s, `${tname(s, me.pos)} wird versteigert.`);
      if (!order.length) return finishLanding(s, p);
      s.auction = { t: me.pos, bid: 0, lead: -1, act: order, i: 0, after: s.after };
      s.phase = 'auction'; ev(s, { k: 'auction', t: me.pos });
      return null;
    }
    case 'bid': {
      if (s.phase !== 'auction') return 'Keine Versteigerung';
      const au = s.auction, amt = a.v;
      if (!isInt(amt) || amt <= au.bid || amt < 10 || amt > me.cash) return 'Ungültiges Gebot';
      au.bid = amt; au.lead = p; ev(s, { k: 'bid', p, v: amt });
      au.i = (au.i + 1) % au.act.length;
      return checkAuction(s);
    }
    case 'pass': {
      if (s.phase !== 'auction') return 'Keine Versteigerung';
      const au = s.auction;
      au.act.splice(au.i, 1); if (au.i >= au.act.length) au.i = 0;
      ev(s, { k: 'pass', p });
      return checkAuction(s);
    }
    case 'build':
      if (s.phase !== 'roll' && s.phase !== 'end') return 'Jetzt nicht bauen';
      if (!canBuild(s, p, t)) return 'Hier kannst du nicht bauen';
      pay(s, p, -1, BOARD[t].house); s.lv[t]++;
      log(s, `${name(s, p)} baut ${s.lv[t] === 5 ? 'ein Hotel' : 'ein Haus'} auf ${tname(s, t)}.`); ev(s, { k: 'build', p, t, lv: s.lv[t] });
      return null;
    case 'sell':
      if (!['roll', 'end', 'debt', 'buy'].includes(s.phase)) return 'Jetzt nicht';
      if (!canSellHouse(s, p, t)) return 'Hier kannst du nichts verkaufen';
      s.lv[t]--; me.cash += Math.floor(BOARD[t].house / 2);
      log(s, `${name(s, p)} verkauft ein Gebäude auf ${tname(s, t)}.`); ev(s, { k: 'build', p, t, lv: s.lv[t], sold: true }); ev(s, { k: 'pay', from: -1, to: p, v: Math.floor(BOARD[t].house / 2) });
      return null;
    case 'mortgage':
      if (!['roll', 'end', 'debt', 'buy'].includes(s.phase)) return 'Jetzt nicht';
      if (!canMortgage(s, p, t)) return 'Keine Hypothek möglich';
      s.mort[t] = 1; me.cash += mortValue(t); log(s, `${name(s, p)} nimmt eine Hypothek auf ${tname(s, t)}.`); ev(s, { k: 'mort', p, t, on: 1 }); ev(s, { k: 'pay', from: -1, to: p, v: mortValue(t) });
      return null;
    case 'unmortgage':
      if (s.phase !== 'roll' && s.phase !== 'end') return 'Jetzt nicht';
      if (!canUnmortgage(s, p, t)) return 'Nicht möglich';
      pay(s, p, -1, unmortCost(t)); s.mort[t] = 0; log(s, `${name(s, p)} löst die Hypothek auf ${tname(s, t)} ab.`); ev(s, { k: 'mort', p, t, on: 0 });
      return null;
    case 'end': {
      if (s.phase !== 'end') return 'Zug noch nicht fertig';
      nextTurn(s); return null;
    }
    case 'paydebt': {
      if (s.phase !== 'debt' || me.cash < s.debt.amount) return 'Noch nicht genug Geld';
      const d = s.debt; s.debt = null;
      payTo(s, p, d.to, d.amount);
      s.phase = d.phase; s.after = d.after;
      if (d.next) return resume(s, p, d.next);
      return null;
    }
    case 'bankrupt': {
      if (s.phase !== 'debt') return 'Jetzt nicht';
      const to = s.debt.to;
      bankrupt(s, p, to === 'all' ? -1 : to);
      return null;
    }
    case 'offer': return offer(s, p, a);
    case 'accept': case 'reject': {
      const tr = s.trade;
      if (!tr) return 'Kein Angebot';
      s.trade = null;
      if (a.a === 'reject') { log(s, `${name(s, p)} lehnt das Angebot von ${name(s, tr.from)} ab.`); ev(s, { k: 'trade', ok: false, from: tr.from, to: tr.to }); return null; }
      if (!tradeValid(s, tr)) { log(s, 'Das Angebot ist nicht mehr gültig.'); ev(s, { k: 'trade', ok: false, from: tr.from, to: tr.to }); return null; }
      tr.give.forEach(x => { s.own[x] = tr.to; }); tr.get.forEach(x => { s.own[x] = tr.from; });
      s.players[tr.from].cash += tr.cashGet - tr.cashGive; s.players[tr.to].cash += tr.cashGive - tr.cashGet;
      log(s, `${name(s, tr.from)} und ${name(s, tr.to)} handeln.`); ev(s, { k: 'trade', ok: true, from: tr.from, to: tr.to, give: tr.give, get: tr.get });
      return null;
    }
    case 'resign': return 'Nicht möglich';
    default: return 'Unbekannte Aktion';
  }
}

function offer(s, p, a) {
  if (s.phase !== 'roll' && s.phase !== 'end') return 'Handeln geht nur in deinem Zug';
  const to = a.to, give = Array.isArray(a.give) ? a.give : [], get = Array.isArray(a.get) ? a.get : [];
  const cashGive = isInt(a.cashGive) ? a.cashGive : 0, cashGet = isInt(a.cashGet) ? a.cashGet : 0;
  if (!isInt(to) || to === p || !s.players[to] || s.players[to].out) return 'Ungültiger Partner';
  if (give.length > 12 || get.length > 12 || (!give.length && !get.length && !cashGive && !cashGet)) return 'Leeres Angebot';
  if (cashGive < 0 || cashGet < 0 || cashGive > 1e7 || cashGet > 1e7) return 'Ungültiger Betrag';
  const tr = { from: p, to, give: [...new Set(give)], get: [...new Set(get)], cashGive, cashGet };
  if (!tradeValid(s, tr)) return 'Dieses Angebot ist nicht möglich';
  s.trade = tr; s.tradeCool[p] = s.turns;
  log(s, `${name(s, p)} macht ${name(s, to)} ein Angebot.`); ev(s, { k: 'offer', from: p, to });
  return null;
}
export function tradeValid(s, tr) {
  const ok = (x, o) => isInt(x) && BUYABLE(x) && s.own[x] === o && !(BOARD[x].type === 'prop' && GROUPS[BOARD[x].g].some(y => s.lv[y] > 0));
  return tr.give.every(x => ok(x, tr.from)) && tr.get.every(x => ok(x, tr.to)) &&
    s.players[tr.from].cash >= tr.cashGive && s.players[tr.to].cash >= tr.cashGet && !s.players[tr.to].out && !s.players[tr.from].out;
}

function checkAuction(s) {
  const au = s.auction;
  const done = au.act.length === 0 || (au.act.length === 1 && au.lead === au.act[0]);
  if (!done) return null;
  s.auction = null;
  if (au.lead >= 0) { pay(s, au.lead, -1, au.bid); s.own[au.t] = au.lead; log(s, `${name(s, au.lead)} ersteigert ${tname(s, au.t)} für ${fmt(au.bid)}.`); ev(s, { k: 'buy', p: au.lead, t: au.t, auction: true }); }
  else log(s, `Niemand bietet auf ${tname(s, au.t)}.`);
  s.after = au.after;
  return finishLanding(s, s.cur);
}

function pay(s, from, to, v) {
  if (from >= 0) s.players[from].cash -= v;
  if (to >= 0) s.players[to].cash += v;
  ev(s, { k: 'pay', from, to, v });
}
function payTo(s, from, to, v) {
  if (to === 'all') { const others = alive(s).filter(i => i !== from); others.forEach(i => pay(s, from, i, v / others.length)); }
  else pay(s, from, to, v);
}
/* Fortsetzungen nach einer Schuld (serialisierbar, damit der Stand JSON bleibt) */
function resume(s, p, tag) {
  if (tag === 'land') return finishLanding(s, p);
  if (tag.startsWith('jailmove:')) { const n = +tag.slice(9); moveBy(s, p, n); return afterLand(s, p, false); }
  return null;
}

function moveBy(s, p, n) {
  const me = s.players[p], from = me.pos;
  let to = (from + n) % 40; if (to < 0) to += 40;
  if (n > 0 && from + n >= 40) { me.cash += PASS_START; log(s, `${name(s, p)} zieht über Start: +${fmt(PASS_START)}.`); ev(s, { k: 'move', p, from, to, n }); ev(s, { k: 'pay', from: -1, to: p, v: PASS_START, start: true }); }
  else ev(s, { k: 'move', p, from, to, n });
  me.pos = to;
}
function moveTo(s, p, to, passStart) {
  const me = s.players[p], from = me.pos;
  const n = ((to - from) % 40 + 40) % 40;
  if (passStart && to < from) { me.cash += PASS_START; ev(s, { k: 'move', p, from, to, n }); ev(s, { k: 'pay', from: -1, to: p, v: PASS_START, start: true }); log(s, `${name(s, p)} zieht über Start: +${fmt(PASS_START)}.`); }
  else ev(s, { k: 'move', p, from, to, n, jump: !passStart });
  me.pos = to;
}
function toJail(s, p) { const me = s.players[p]; ev(s, { k: 'jail', p, from: me.pos }); me.pos = JAIL; me.jail = 1; s.dbl = 0; }

/* Nach dem Ziehen: Feld auswerten. dbl = Pasch, dann noch einmal würfeln. */
function afterLand(s, p, dbl, mult) {
  s.after = dbl ? 'roll' : 'end';
  return land(s, p, mult);
}
function finishLanding(s, p) {
  if (s.phase === 'over') return null;
  const me = s.players[p];
  if (me.out) return null;
  s.phase = me.jail ? 'end' : (s.after || 'end');
  return null;
}
function land(s, p, mult) {
  const me = s.players[p], b = BOARD[me.pos];
  s.phase = 'land';
  switch (b.type) {
    case 'prop': case 'jet': case 'util': {
      const o = s.own[me.pos];
      if (o < 0) { s.phase = 'buy'; return null; }
      if (o === p || s.mort[me.pos] || s.players[o].out) return finishLanding(s, p);
      const roll = s.dice[0] + s.dice[1];
      const rent = rentOf(s, me.pos, roll, mult);
      log(s, `${name(s, p)} zahlt ${fmt(rent)} Miete an ${name(s, o)}.`);
      return chargeTag(s, p, rent, o, 'land');
    }
    case 'tax': log(s, `${name(s, p)} zahlt ${tname(s, me.pos)}: ${fmt(b.amount)}.`); return chargeTag(s, p, b.amount, -1, 'land');
    case 'gotojail': log(s, `${name(s, p)} muss ins Gefängnis.`); toJail(s, p); s.after = 'end'; return finishLanding(s, p);
    case 'fortune': case 'vault': return drawCard(s, p, b.type);
    default: return finishLanding(s, p);
  }
}
function chargeTag(s, p, amount, to, tag) {
  const me = s.players[p];
  if (amount <= 0) return resume(s, p, tag);
  if (me.cash >= amount) { payTo(s, p, to, amount); return resume(s, p, tag); }
  if (liquid(s, p) < amount) { log(s, `${name(s, p)} kann ${fmt(amount)} nicht aufbringen und ist bankrott.`); bankrupt(s, p, to === 'all' ? -1 : to); return null; }
  s.debt = { who: p, to, amount, phase: 'land', after: s.after, next: tag };
  s.phase = 'debt';
  log(s, `${name(s, p)} muss ${fmt(amount)} zahlen und Geld beschaffen.`); ev(s, { k: 'debt', p, v: amount });
  return null;
}
function drawCard(s, p, deck) {
  const list = deck === 'fortune' ? FORTUNE : VAULT;
  const c = list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
  const text = cardText(s, c.text);
  s.card = { deck, text }; ev(s, { k: 'card', p, deck, text });
  log(s, `${name(s, p)}: ${text}`);
  const me = s.players[p];
  switch (c.k) {
    case 'goto': moveTo(s, p, c.v, true); return land(s, p);
    case 'back': moveBy(s, p, -c.v); return land(s, p);
    case 'nearjet': { let t = me.pos; do { t = (t + 1) % 40; } while (BOARD[t].type !== 'jet'); moveTo(s, p, t, true); return land(s, p, 2); }
    case 'nearutil': { let t = me.pos; do { t = (t + 1) % 40; } while (BOARD[t].type !== 'util'); moveTo(s, p, t, true); return land(s, p, 10); }
    case 'cash': if (c.v >= 0) { pay(s, -1, p, c.v); return finishLanding(s, p); } return chargeTag(s, p, -c.v, -1, 'land');
    case 'free': me.free++; return finishLanding(s, p);
    case 'jail': toJail(s, p); s.after = 'end'; return finishLanding(s, p);
    case 'repair': { let h = 0, ho = 0; for (let t = 0; t < 40; t++) if (s.own[t] === p) { if (s.lv[t] === 5) ho++; else h += s.lv[t]; } return chargeTag(s, p, h * c.v[0] + ho * c.v[1], -1, 'land'); }
    case 'payeach': { const n = alive(s).length - 1; return chargeTag(s, p, c.v * n, 'all', 'land'); }
    case 'collecteach': {
      alive(s).filter(i => i !== p).forEach(i => { const v = Math.min(c.v, Math.max(0, s.players[i].cash)); if (v > 0) pay(s, i, p, v); });
      return finishLanding(s, p);
    }
  }
  return finishLanding(s, p);
}

function bankrupt(s, p, to) {
  const me = s.players[p];
  ev(s, { k: 'bankrupt', p, to });
  log(s, `${name(s, p)} ist bankrott${to >= 0 ? ' – alles geht an ' + name(s, to) : ''}.`);
  for (let t = 0; t < 40; t++) {
    if (s.own[t] !== p) continue;
    if (s.lv[t]) { me.cash += s.lv[t] * Math.floor(BOARD[t].house / 2); s.lv[t] = 0; }
    if (to >= 0) s.own[t] = to; else { s.own[t] = -1; s.mort[t] = 0; }
  }
  if (to >= 0) { s.players[to].cash += Math.max(0, me.cash); s.players[to].free += me.free; }
  me.cash = 0; me.free = 0; me.out = true; me.jail = 0;
  if (s.debt && s.debt.who === p) s.debt = null;
  else if (s.debt && s.debt.to === p) s.debt.to = -1;
  if (s.trade && (s.trade.from === p || s.trade.to === p)) s.trade = null;
  if (s.auction) {
    const au = s.auction; const idx = au.act.indexOf(p);
    if (idx >= 0) { au.act.splice(idx, 1); if (au.i >= au.act.length) au.i = 0; }
    if (au.lead === p) { au.lead = -1; au.bid = 0; }
  }
  if (alive(s).length <= 1) { endGame(s); return; }
  if (s.cur === p) { s.auction = null; s.debt = null; nextTurn(s); }
  else if (s.auction) checkAuction(s);
}

function nextTurn(s) {
  const n = s.players.length;
  let i = s.cur;
  for (let k = 0; k < n; k++) { i = (i + 1) % n; if (!s.players[i].out) break; }
  if (i <= s.cur) s.round++;
  s.cur = i; s.dbl = 0; s.phase = 'roll'; s.after = null; s.card = null; s.turns++;
  ev(s, { k: 'turn', p: i, round: s.round });
  if (s.maxRounds && s.round > s.maxRounds) { s.round = s.maxRounds; endGame(s); }
}

function endGame(s) {
  const al = alive(s);
  let best = al[0], bw = -Infinity;
  al.forEach(i => { const w = worth(s, i); if (w > bw) { bw = w; best = i; } });
  s.winner = best; s.phase = 'over'; s.trade = null; s.auction = null; s.debt = null;
  log(s, `${name(s, best)} gewinnt mit einem Vermögen von ${fmt(bw)}!`);
  ev(s, { k: 'over', p: best });
}

/* Ein Spieler verlässt das Spiel (Online: Aufgeben). Funktioniert auch, wenn er nicht am Zug ist. */
export function resign(state, p) {
  const s = clone(state); s.ev = []; s.seq++;
  if (s.phase === 'over' || !s.players[p] || s.players[p].out) return { ok: false, err: 'Nicht möglich' };
  log(s, `${name(s, p)} gibt auf.`);
  bankrupt(s, p, -1);
  return { ok: true, state: s };
}

