/* Kritzel-Party: deutscher Wortpool. Eigene Begriffe, keine geschützten Namen.
   Format je Kategorie: 'Wort:Schwierigkeit' (1 = leicht, 2 = mittel, 3 = schwer).
   Läuft im Browser (window.KritzelWords) und in Node (module.exports, für Tests). */
(function (root) {
'use strict';
const CATS = {
  alltag: 'Alltag', tiere: 'Tiere', essen: 'Essen', berufe: 'Berufe', dinge: 'Gegenstände',
  orte: 'Orte', pop: 'Popkultur', figuren: 'Figuren', sport: 'Sport'
};
const RAW = {
  alltag: 'Zähneputzen:2,Einkaufen:1,Kochen:1,Duschen:1,Schlafen:1,Aufwachen:2,Geburtstag:1,Hochzeit:2,Umzug:3,Stau:2,Picknick:2,Grillen:1,Staubsaugen:2,Bügeln:3,Joggen:2,Selfie:2,Videoanruf:3,Hausaufgaben:3,Frühstück:1,Schnupfen:3,Feierabend:3,Urlaub:2,Weihnachten:1,Ostern:2,Silvester:2,Zelten:2,Sonnenbrand:2,Schneeballschlacht:3,Gassi gehen:3,Mittagsschlaf:3',
  tiere: 'Hund:1,Katze:1,Maus:1,Elefant:1,Giraffe:1,Pinguin:1,Krokodil:2,Schildkröte:2,Schnecke:1,Biene:1,Spinne:1,Fisch:1,Hai:1,Wal:1,Oktopus:2,Eule:2,Papagei:2,Flamingo:2,Känguru:2,Igel:2,Eichhörnchen:2,Fledermaus:2,Chamäleon:3,Faultier:3,Seepferdchen:3,Qualle:2,Nashorn:2,Zebra:1,Frosch:1,Schmetterling:2,Lama:2,Dachs:3',
  essen: 'Pizza:1,Banane:1,Apfel:1,Brezel:2,Eis:1,Burger:1,Pommes:1,Spaghetti:2,Torte:1,Croissant:2,Ananas:1,Wassermelone:2,Karotte:1,Brokkoli:2,Popcorn:2,Sushi:2,Döner:2,Currywurst:2,Spiegelei:2,Zuckerwatte:3,Lebkuchen:3,Käse:1,Toast:2,Gurke:1,Erdbeere:1,Kartoffel:1,Donut:1,Müsli:3,Schnitzel:2,Knödel:3',
  berufe: 'Arzt:1,Polizist:1,Koch:1,Pilot:1,Bäcker:2,Lehrer:1,Friseur:2,Gärtner:2,Maler:2,Astronaut:1,Zahnarzt:2,Tierarzt:2,Bauarbeiter:2,Feuerwehrmann:1,Mechaniker:2,Kellner:2,Fotograf:2,Taucher:2,Detektiv:2,Briefträger:2,Schornsteinfeger:3,Imker:3,Dirigent:3,Bankkaufmann:3,Programmierer:3,Hausmeister:3,Kapitän:2,Bibliothekar:3,Tänzerin:2,Sänger:2',
  dinge: 'Kühlschrank:1,Waschmaschine:2,Regenschirm:1,Schlüssel:1,Brille:1,Wecker:1,Laptop:1,Handy:1,Kamera:2,Gitarre:1,Trompete:2,Fahrrad:1,Rucksack:2,Kerze:1,Lampe:1,Toaster:2,Staubsauger:2,Schere:1,Hammer:1,Zahnbürste:2,Kopfhörer:2,Fernbedienung:3,Bügeleisen:3,Luftballon:1,Teleskop:3,Kompass:3,Sanduhr:3,Leiter:2,Mikrofon:2,Koffer:2,Socke:1,Krone:1,Anker:2,Badewanne:2',
  orte: 'Strand:1,Schule:1,Krankenhaus:2,Bahnhof:2,Flughafen:2,Kino:2,Zoo:1,Bauernhof:2,Leuchtturm:2,Burg:1,Insel:1,Wüste:2,Dschungel:2,Vulkan:1,Höhle:2,Kirche:2,Supermarkt:2,Spielplatz:2,Schwimmbad:2,Friedhof:3,Bibliothek:3,Freizeitpark:3,Iglu:1,Pyramide:1,Tankstelle:3,Zirkus:2,Bäckerei:2,Gefängnis:3,Weltall:2,Bergwerk:3',
  pop: 'Videospiel:2,Influencer:3,Podcast:3,Emoji:2,Karaoke:3,Disco:2,Rockstar:2,Meme:3,Livestream:3,Talentshow:3,Cosplay:3,Spielkonsole:2,Hashtag:3,Smartwatch:3,Drohne:2,Comic:2,Boyband:3,Festival:2,Graffiti:2,Skateboard:2,Autogramm:3,Zeichentrick:3,Fanclub:3,Kinofilm:2,Roter Teppich:3,Schatzkarte:2,Zauberstab:2,Raumschiff:1,Lichtschwert:2,Popstar:2',
  figuren: 'Pirat:1,Ninja:2,Ritter:1,Prinzessin:1,Hexe:1,Vampir:2,Zombie:2,Roboter:1,Alien:1,Gespenst:1,Mumie:2,Werwolf:3,Einhorn:1,Drache:1,Superheld:2,Zauberer:2,Clown:1,Cowboy:2,Wikinger:2,Meerjungfrau:2,Elfe:3,Zwerg:2,Riese:2,Schneemann:1,Weihnachtsmann:1,Osterhase:2,König:1,Dinosaurier:1,Engel:2,Teufel:2',
  sport: 'Fußball:1,Tennis:2,Schwimmen:1,Skifahren:2,Boxen:2,Surfen:2,Basketball:1,Golf:2,Bogenschießen:3,Fechten:3,Yoga:2,Klettern:2,Tauchen:2,Reiten:2,Eishockey:3,Bowling:2,Tischtennis:3,Marathon:3,Hantel:1,Pokal:1,Schiedsrichter:3,Fallschirm:2,Trampolin:2,Elfmeter:3,Medaille:2'
};
const list = [];
for (const c of Object.keys(RAW)) for (const e of RAW[c].split(',')) { const [w, d] = e.split(':'); list.push({ w, c, d: +d }); }
/* Kombi-Chaos: links eine Figur, ein Beruf oder ein Tier – rechts ein Gegenstand, ein Ort oder etwas zu essen. */
const COMBO_A = ['figuren', 'berufe', 'tiere'], COMBO_B = ['dinge', 'orte', 'essen'];
const api = { CATS, list, COMBO_A, COMBO_B };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KritzelWords = api;
})(this);
