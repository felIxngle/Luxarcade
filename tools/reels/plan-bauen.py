#!/usr/bin/env python3
"""Erzeugt tools/reels/plan.json. Neue Reels einfach unten anhängen: (Spiel, Spielweise, Hook, [Texte], Schlussfrage, Bildunterschrift[, Extras]).
Spielweise None = Bots spielen gegeneinander. Termine: Montag, Mittwoch, Freitag ab START."""
import json, os, datetime as D
START = D.date(2027, 1, 4)
R = [
# Woche 1 (4.1.)
('g2048','ecke','Der Trick bei 2048 heißt Ecke.',['Größte Zahl in eine Ecke','Nur links und unten wischen','Nach oben: nur im Notfall'],'Schaffst du die 2048?','Eine Ecke, zwei Richtungen, fertig ist die Ordnung. Wie hoch kommst du?'),
('knife','takt','Ein Messer zu früh. Vorbei.',['Tippen wirft','Nie ein steckendes treffen','Danach dreht sie andersrum'],'Welche Stufe schaffst du?','Geduld gegen Drehscheibe. Schreib deine Stufe in die Kommentare.',{'takt':40}),
('heimlauf',None,'Freundschaft endet bei diesem Spiel.',['Sechs würfeln, Figur raus','Wer trifft, wirft raus','Zurück ins Haus'],'Wen wirfst du raus?','Heimlauf: der Klassiker zum Rauswerfen, online mit bis zu vier Leuten. Markier dein erstes Opfer.'),
# 2
('hus',None,'Dieses Spiel kennt hier fast keiner.',['Gespielt in Namibia','Steine säen, Runde um Runde','Volle Mulde? Weiter säen'],'Schon mal gehört?','Hus gehört zur großen Mancala-Familie. Regeln lernst du in zwei Minuten.'),
('fruit','schneiden','Alles schneiden. Nur eins nicht.',['Jede Frucht ein Punkt','Drei Leben','Eine Bombe beendet alles'],'Dein Rekord?','Kurze Schnitte sind sicherer als wilde. Glaubst du nicht? Probier es.'),
('uno',None,'Eine Karte noch. Dann das.',['Farbe oder Zahl legen','Bots oder Freunde','Raum auf, Code schicken'],'Wer verliert bei euch immer?','Letzte Karte: Kartenspiel im Browser, ohne App und ohne Konto.'),
# 3
('reversi',None,'Wer hier führt, verliert oft.',['Wenige Steine sind gut','Ecken sind für immer','Feld davor? Finger weg'],'Wusstest du das?','Bei Reversi zählt am Anfang nicht die Menge. Die ganze Strategie steht im Ratgeber auf der Seite.'),
('stack','takt','Wie hoch, bevor es wackelt?',['Tippen setzt ab','Überstand fällt weg','Jede Etage wird schmaler'],'Wie viele Etagen schaffst du?','Ein Tipp pro Etage. Mehr Regeln gibt es nicht.',{'takt':42}),
('wuerfel',None,'Drei Würfe. Fünf Würfel. Ein Problem.',['Gute Würfel halten','Rest nochmal','63 oben bringt 35 extra'],'Was streichst du zuerst?','Fünf Würfel mit Wertungsblatt, solo gegen Bots oder mit Freunden.'),
# 4
('muehle',None,'Zwei Mühlen, ein Stein. Aus.',['Drei in einer Reihe','Stein auf, Stein zu','Jedes Mal fliegt einer raus'],'Kennst du die Zwickmühle?','Zwickmühle heißt sie wirklich wegen dieses Spiels. Wie du eine baust, steht im Ratgeber.'),
('balloon','tippen','Drei weg und es ist vorbei.',['Ballons platzen','Zwei dürfen entkommen','Immer den obersten zuerst'],'Wie viele erwischst du?','Kurze Pause, neuer Rekord.',{'takt':12}),
('domino',None,'Omas Lieblingsspiel. Nur ohne Gnade.',['Gleiche Augen anlegen','Nichts passt? Ziehen','Wer zuerst leer ist, gewinnt'],'Wer spielt mit?','Domino für zwei bis vier, im Browser. Schick den Link in die Familiengruppe.'),
# 5 (1.2.)
('chain','tippen','Nur ein Tipp. Wie weit reicht er?',['40 Punkte','Ein Tipp zündet','Der Rest passiert allein'],'Wie viele triffst du?','Du hast genau einen Versuch. Warte auf den Haufen.',{'takt':150,'vorlauf':0}),
('tttnet',None,'So verlierst du nie wieder.',['Gegner in der Ecke?','Du nimmst die Mitte','Dann blocken, blocken, blocken'],'Glaubst du nicht?','Tic-Tac-Toe ist durchgerechnet. Die fünf Regeln stehen im Ratgeber.'),
('bluff',None,'Einer am Tisch lügt.',['Du siehst nur deine Würfel','Gebote werden immer höher','Lüge rufen kostet Mut'],'Erkennst du den Bluff?','Lügenwürfel für zwei bis sechs. Perfekt für den Freitagabend.'),
# 6 (Rosenmontag 8.2., Valentin 14.2.)
('schlund','kreisen','Helau! Hier wird alles verschluckt.',['Klein anfangen','Laternen, Bänke, Autos','Größer werden'],'Was frisst du zuerst?','Goldschlund: Du bist das Loch. Alaaf, helau und guten Appetit.'),
('memgrid','tippen','Schau genau hin. Nur einmal.',['Felder leuchten kurz','Dann bist du dran','Merk dir die Form'],'Bis zu welcher Stufe?','Merk dir Figuren, nicht einzelne Felder. Das hilft sofort.'),
('paarnet',None,'Valentinstag: Wer findet mehr Paare?',['Zwei Karten umdrehen','Paar? Nochmal','Gedächtnis gegen Liebe'],'Wer gewinnt bei euch?','Am Sonntag ist Valentinstag. Ein Raum, zwei Handys, ein Verlierer spült ab.'),
# 7
('backgammon',None,'Genau dieser Abstand ist gefährlich.',['Sechs Felder: 17 von 36','Sieben Felder: nur 6 von 36','Ein Feld macht den Unterschied'],'Hättest du das gewusst?','Trefferchancen bei Backgammon, ganz ohne Mathe-Studium. Mehr im Ratgeber.'),
('gravity','takt','Boden oder Decke? Entscheide dich.',['Ein Tipp dreht alles','Früher drehen als gedacht','Es wird schneller'],'Wie viele Meter?','Schwerkraft auf Knopfdruck.',{'takt':36}),
('leiter',None,'Fast oben. Dann kommt die Schlange.',['Würfeln und hoffen','Leitern hoch','Schlangen runter'],'Glück oder Pech?','Das Leiterspiel braucht null Können. Genau deshalb gewinnen auch Kinder.'),
# 8
('schachnet',None,'Schach. Aber der Link ist die Einladung.',['Raum aufmachen','Code schicken','Losspielen, ohne Konto'],'Wen forderst du heraus?','Schach online mit Freunden, direkt im Browser.'),
('cps','takt','Zehn Sekunden Vollgas.',['Uhr startet beim ersten Tipp','Gleichmäßig schlägt Sprint','Nicht verkrampfen'],'Wie viele schaffst du?','Klicktempo-Test. Schreib deine Zahl drunter.',{'takt':4}),
('maumau',None,'Sieben! Und du ziehst.',['Farbe oder Wert','7 zieht zwei, 8 setzt aus','Bube wünscht'],'Welche Hausregel fehlt?','Mau-Mau online. Verrat uns eure seltsamste Hausregel.'),
# 9 (1.3.)
('dame',None,'Er muss schlagen. Und verliert.',['Schlagen ist Pflicht','Stein anbieten','Zwei zurückholen'],'Fällst du darauf rein?','Der Schlagzwang ist keine Strafe, sondern deine beste Waffe. Ratgeber auf der Seite.'),
('arrows','pfeile','Links! Nein, das andere Links!',['Wisch in Pfeilrichtung','30 Sekunden','Fehler kosten Zeit'],'Wie viele Punkte?','Klingt einfach. Ist es genau vier Sekunden lang.'),
('flotte',None,'Treffer. Und du weißt noch nicht wo.',['Schiffe verstecken','Abwechselnd schießen','Treffer? Weiter suchen'],'Wo versteckst du dein größtes?','Flottenduell gegen Freunde oder Bots.'),
# 10 (Pi-Tag 14.3.)
('mathrush','raten','Eine Ziffer verrät dir alles.',['47 + 38 endet auf 5','Weil 7 + 8 = 15','Falsche Antworten fliegen raus'],'Kopf oder Taschenrechner?','Zum Pi-Tag am Sonntag: Kopfrechnen, aber mit Abkürzung.'),
('jump','takt','Spring. Nein, später.',['Nur vom Boden','Kein Doppelsprung','Es wird schneller'],'Wie weit rollst du?','Der einfachste Knopf der Welt und trotzdem immer zu früh.',{'takt':34}),
('kalaha',None,'Ein Zug, dann gleich noch einer.',['Letzter Stein ins eigene Haus?','Dann bist du nochmal dran','Ketten gewinnen'],'Wie viele Züge in Folge?','Kalaha: in einer Minute gelernt, schwer wegzulegen.'),
# 11
('fuenf',None,'Vier reichen hier nicht.',['Fünf in einer Reihe','Zwei offene Reihen bauen','Blocken geht nur einmal'],'Tic-Tac-Toe zu leicht?','Fünf in einer Reihe ist Tic-Tac-Toe für Fortgeschrittene.'),
('dodge','seitlich','Nicht treffen lassen. Das war’s.',['Kleine Schritte','Nach oben schauen','Mitte ist sicherer'],'Wie viele Sekunden?','Jede Sekunde bringt zehn Punkte.'),
('blackjack',None,'Noch eine Karte? Echt jetzt?',['So nah wie möglich an 21','Drüber ist raus','Nur um Chips, nie um Geld'],'Ziehst du bei 16?','Blackjack mit Spielchips. Kein echtes Geld, nur Nerven.'),
# 12 (Ostern 28.3.)
('popstar','tippen','Zehn auf einmal bringen 90 Punkte.',['Zwei Steine: 2 Punkte','Fünf Steine: 20','Zehn Steine: 90'],'Kannst du warten?','Geduld wird hier wörtlich belohnt.',{'takt':26}),
('catch','ziehen','Fangen. Außer das Runde da.',['Juwelen in den Pokal','Zwei dürfen fallen','Bombe? Vorbei'],'Wie viele fängst du?','Jedes fünfte Stück ungefähr ist eine Bombe.'),
('heimlauf',None,'Osterbesuch? Handy raus, alle mitspielen.',['Ein Raum, vier Leute','Code reicht','Oma gewinnt sowieso'],'Wer sitzt mit am Tisch?','Frohe Ostern! Heimlauf geht auch, wenn die Familie verteilt sitzt.',{'vorlauf':40}),
# 13 (Ostermontag 29.3.)
('c4net',None,'Der erste Stein entscheidet.',['Mittlere Spalte','Mehr Reihen als überall sonst','Seit 1988 durchgerechnet'],'Wo fängst du an?','Wer beginnt und perfekt spielt, gewinnt immer. Der Weg dahin steht im Ratgeber.'),
('flap','takt','Null Punkte sind völlig normal.',['Tippen hält dich oben','Lücke suchen','Ruhig bleiben'],'Kommst du über zehn?','Schreib deinen ersten Versuch drunter. Ehrlich.',{'takt':17}),
('quizroyale',None,'Zehn Fragen. Keine Eile.',['Alle antworten gleichzeitig','Richtig zählt, nicht schnell','Raten kostet nichts'],'Wer ist euer Quizkönig?','Quiz Royale für zwei bis vier Leute.'),
# 14 (5.4.)
('snake','pfeile','Jeder kann Snake. Oder?',['Äpfel fressen','Länger werden','Nicht in dich selbst'],'Wie lang wirst du?','Das Spiel vom alten Handy, jetzt in 3D-Optik.'),
('stopwatch','takt','Stoppen, ohne die Uhr zu sehen.',['Uhr geht zu','Weiterzählen','Tippen'],'Wie nah kommst du ran?','Eine Zehntelsekunde daneben kostet rund 40 Punkte.',{'takt':236}),
('boxes',None,'Nie den dritten Strich ziehen.',['Vierter Strich schließt','Kästchen gehört dir','Und du bist nochmal dran'],'Schulheft-Erinnerungen?','Käsekästchen, diesmal ohne Ärger mit dem Lehrer.'),
# 15
('hus',None,'32 Mulden. Ein einziger Zug.',['Säen gegen den Uhrzeigersinn','Volle Mulde nimmt mit','So lange, bis es leer wird'],'Wie lang wird dein längster?','Ein guter Zug bei Hus kann mehrere Runden durch deine beiden Reihen laufen.',{'vorlauf':30}),
('whack','tippen','Hau drauf. Fehler sind gratis.',['Neun Löcher','30 Sekunden','Danebenhauen kostet nichts'],'Wie viele erwischst du?','Jahrmarkt für die Hosentasche.',{'takt':8}),
('wuerfel',None,'So selten ist ein Fünfling.',['Drei Würfe, nur darauf gespielt','Knapp 5 von 100','Aus vier gleichen: 1 von 6'],'Hattest du schon einen?','Wahrscheinlichkeit zum Mitfiebern. Mehr Zahlen im Ratgeber.',{'vorlauf':30}),
# 16
('sudoku4','tippen','Sudoku in 30 Sekunden?',['Nur vier mal vier','Jede Zahl einmal','Perfekt zum Anfangen'],'Traust du dir das große zu?','Mini-Sudoku: dieselbe Logik, ein Zehntel der Zeit.'),
('orbit','takt','Zwei Bahnen. Eine ist falsch.',['Tippen wechselt','Rote Steine meiden','Sie blinken vorher'],'Wie lange überlebst du?','Ein Tipp zu viel und du bist wieder da, wo du wegwolltest.',{'takt':44}),
('bluff',None,'Die Eins zählt immer mit.',['Einser sind Joker','Darum sind Gebote höher möglich','Rechne sie mit ein'],'Bluffst du oder rechnest du?','Der eine Satz, mit dem du bei Lügenwürfel besser wirst.',{'vorlauf':26}),
# 17
('reversi',None,'Ein Stein dreht das halbe Brett.',['Einklemmen dreht um','In alle Richtungen','Ein Zug kippt das Brett'],'Hast du das kommen sehen?','Reversi: Bis zum letzten Stein ist nichts entschieden.',{'vorlauf':34}),
('stroop','raten','Sag die Farbe, nicht das Wort.',['ROT steht da','Aber welche Farbe hat es?','Dein Kopf will lesen'],'Wie viele schaffst du?','Das heißt Stroop-Effekt und ist seit 1935 bekannt.'),
('domino',None,'Lange Wochenenden sind Domino-Zeit.',['Zwei bis vier Leute','Runden bis 50 Punkte','Bots füllen auf'],'Wer legt den Letzten?','Der Mai kommt. Schick den Raumcode in die Gruppe.',{'vorlauf':22}),
# 18 (Muttertag 9.5.)
('dame',None,'Die Dame zieht, so weit sie will.',['Letzte Reihe erreichen','Stein wird Dame','Beliebig weit schräg'],'Opferst du einen Stein dafür?','Eine frühe Dame ist oft einen Stein wert.',{'vorlauf':60}),
('tapdot','tippen','Der Ring schließt sich. Jetzt!',['Punkt treffen','Bevor der Ring zu ist','Es wird immer schneller'],'Wie viele Treffer?','Drei Leben. Zögern kostet mehr als Danebentippen.',{'takt':10}),
('paarnet',None,'Muttertag: Mama gewinnt das eh.',['Raum aufmachen','Code an Mama','Haushoch verlieren'],'Wer hat das bessere Gedächtnis?','Am Sonntag ist Muttertag. Blumen und eine Revanche.',{'vorlauf':30}),
# 19 (Pfingsten 16.5.)
('backgammon',None,'Sechs nebeneinander. Niemand kommt durch.',['Zwei Steine sperren ein Feld','Sechs Felder in Folge','Das nennt man Prime'],'Schon mal eine gebaut?','Die Mauer bei Backgammon: Keine Sechs hilft da raus.',{'vorlauf':60}),
('flood','tippen','16 Züge. Eine Farbe. Schaffst du’s?',['Oben links starten','Nachbarn schlucken','Seltene Farben zuerst'],'Wie viele Züge brauchst du?','Jeder gesparte Zug bringt 20 Punkte.',{'takt':34}),
('uno',None,'Pfingsten, vier Leute, eine Karte.',['Letzte Karte legen','Oder ziehen','Und ziehen. Und ziehen.'],'Wer zieht bei euch am meisten?','Langes Wochenende, kurzes Spiel, lange Diskussion.',{'vorlauf':30}),
# 20
('muehle',None,'Nur noch drei Steine? Jetzt wird’s gefährlich.',['Mit drei Steinen springst du','Auf jedes freie Feld','Noch ist nichts verloren'],'Schon mal so gedreht?','Mit drei Steinen darfst du bei Mühle springen. Viele geben genau dann auf.',{'vorlauf':70}),
('countdots','raten','Wie viele waren das?',['Eine Sekunde schauen','Bis vier siehst du sofort','Danach: Grüppchen bilden'],'Hast du mitgezählt?','Bis etwa vier erfasst jeder auf einen Blick. Danach wird es ein Spiel.'),
('leiter',None,'Ein Wurf, und alles ist weg.',['Oben wohnen Schlangen','Unten stehen Leitern','Dazwischen: Hoffnung'],'Was war dein tiefster Fall?','Glücksspiel ohne Einsatz. Nur der Stolz leidet.',{'vorlauf':50}),
# 21
('schachnet',None,'Die Mitte gehört dir. Oder ihm.',['Bauern in die Mitte','Springer raus','Dann rochieren'],'Hältst du dich daran?','Drei Regeln für die ersten zehn Züge.',{'vorlauf':16}),
('pump','raten','Wann hörst du auf?',['Jeder Stoß 10 Punkte','Platzt er, ist alles weg','Rechnerisch: nach etwa zehn'],'Gierig oder vorsichtig?','Die ersten drei Stöße halten immer. Danach wird es Mathematik.',{'takt':22}),
('flotte',None,'Schieß nicht einfach drauflos.',['Nur jedes zweite Feld','Schachbrett statt Zufall','Kein Schiff passt dazwischen'],'Welche Taktik hast du?','Solange kein Schiff nur ein Feld lang ist, reicht das Schachbrettmuster.',{'vorlauf':24}),
# 22 (31.5.)
('g2048','ecke','Tausend Züge bis zur 2048.',['Pro Zug kommt eine Kachel','Meist eine Zwei','Eile bringt nichts'],'Wie weit warst du schon?','Ungefähr tausend Züge brauchst du. Mach zwischendurch Pause.',{'vorlauf':12}),
('higherlower','raten','Höher oder tiefer? Rechne kurz.',['Bei einer 4: höher','Stimmt in 10 von 13 Fällen','Bei der 7: Münzwurf'],'Wie lang ist deine Serie?','Gleichstand zählt als richtig, deshalb sind die Chancen besser, als man denkt.'),
('blitz',None,'Zu früh ist auch verloren.',['Warten','Grün? Tippen!','Fünf Runden'],'Schlägst du deine Freunde?','Reaktionsduell für zwei bis sechs Leute.'),
# 23
('kalaha',None,'Leere Mulde, volle Beute.',['Letzter Stein in leere eigene Mulde','Alles gegenüber gehört dir','Vorher zählen!'],'Hast du sie gesehen?','Der Fangzug bei Kalaha. Wer zählt, gewinnt.',{'vorlauf':16}),
('rhythm','tippen','Triff den Takt oder verlier ihn.',['Vier Bahnen','Im richtigen Moment tippen','Serie halten'],'Wie lang ist deine Serie?','Ton an lohnt sich.'),
('maumau',None,'Freitag, Balkon, Mau-Mau.',['Zwei bis vier Leute','Oder Bots','Ohne Anmeldung'],'Spielst du Bube auf Bube?','Sommerabend, ein Link, alle dabei.',{'vorlauf':18}),
# 24
('fuenf',None,'Offene Drei? Sofort blocken.',['Drei mit zwei freien Enden','Wird zur offenen Vier','Dann ist es zu spät'],'Wärst du rechtzeitig dran?','Die wichtigste Warnung bei Fünf in einer Reihe.',{'vorlauf':18}),
('aim','tippen','Jedes Ziel wird kleiner.',['30 Sekunden','Treffer: 10 Punkte','Daneben: eine Sekunde weg'],'Maus oder Finger?','Genau schlägt schnell. Fast immer.',{'takt':18}),
('wuerfel',None,'Welches Feld opferst du zuerst?',['Einser tun kaum weh','Fünfling lange aufheben','Oben zählt der Bonus'],'Einser oder Fünfling?','Die Frage, an der sich jeder Spieleabend teilt.',{'vorlauf':44}),
# 25 (Sommeranfang 21.6.)
('schlund','kreisen','Sommeranfang. Das Loch hat Hunger.',['Kleines zuerst','Dann Autos','Dann Gegner'],'Wie groß wirst du?','Goldschlund: eine Runde Chaos für die Mittagspause.',{'vorlauf':12}),
('breakout','ziehen','Ein Ball. Zu viele Steine.',['Schläger bewegen','Juwelen zerschlagen','Nicht fallen lassen'],'Welches Level?','Der Klassiker aus den Siebzigern, frisch poliert.'),
('tttnet',None,'Zwei Siege. Mehr brauchst du nicht.',['Drei in einer Reihe','Danach fängt der andere an','Wer zuerst zwei hat'],'Eine Minute Zeit?','Das schnellste Duell der Seite.'),
# 26 (28.6.)
('dame',None,'Halbzeit 2027. Was spielst du am liebsten?',['Dame','Mühle','Oder doch was Schnelles?'],'Schreib dein Lieblingsspiel!','Wir planen die zweite Jahreshälfte. Dein Wunschspiel gehört in die Kommentare.',{'vorlauf':20}),
('tunnel','ziehen','Schau nicht auf die Kugel.',['Schau nach vorn','Kleine Bewegungen','Es wird enger'],'Wie viele Meter?','Der eine Tipp, der sofort hilft.'),
('heimlauf',None,'Ferien. Auto. Handy. Rauswerfen.',['Vier Spieler, vier Handys','Oder zwei Figuren, schnelles Spiel','Kein Download nötig'],'Wer fährt mit?','Die Urlaubs-Edition: ein Link reicht, für die ganze Rückbank.',{'vorlauf':60}),
]
TAGS = {'brett': '#brettspiele #spieleabend', 'schnell': '#minispiele #challenge'}
reels = []
for i, x in enumerate(R):
    sp, weise, hook, texte, schluss, text = x[:6]; w, t = divmod(i, 3)
    r = {'nr': i + 1, 'datum': (START + D.timedelta(days=7 * w + 2 * t)).isoformat(), 'spiel': sp, 'hook': hook, 'texte': texte, 'schluss': schluss,
         'text': f"{text}\n\nKostenlos im Browser: luxarcade.de", 'tags': f"#luxarcade #browsergame {TAGS['schnell' if weise else 'brett']}"}
    if weise: r['spielweise'] = weise
    if len(x) > 6: r.update(x[6])
    assert len(hook) <= 48 and len(texte) == 3 and all(len(t) <= 40 for t in texte), (i + 1, hook)
    reels.append(r)
adressen = {'snake': '/snake.html', 'g2048': '/2048.html', 'flap': '/flap.html', 'breakout': '/breakout.html', 'schlund': '/schlund.html'}
json.dump({'hinweis': 'Erzeugt von plan-bauen.py', 'adressen': adressen, 'reels': reels}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plan.json'), 'w'), ensure_ascii=False, indent=1)
print(len(reels), 'Reels,', reels[0]['datum'], 'bis', reels[-1]['datum'])
