/* Rudelnacht – Himmel, Berge, Wald und Schneehänge hinter den Häusern (Canvas). Tageszeiten laufen weich ineinander.
   Bewegung: Schneefall, Nebel, Funkeln. Bei „Bewegung reduzieren“ steht das Bild. */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const Z = (o, m, u, f1, f2, wald, s1, s2, licht, x) => ({ c: [o, m, u, f1, f2, wald, s1, s2, licht].map(hex), ...x });
/* Himmel oben/mitte/unten, Berge hinten/vorn, Wald, Schnee Kante/Fuß, Gestirn · mond/sonne = Höhe (0 oben … 1 weg), st = Sterne, ne = Nebel */
const ZEIT = {
  nacht: Z('#070911', '#121a30', '#2b3355', '#1c2542', '#151c33', '#0b101d', '#4a5784', '#1a2240', '#efe4c8', { mond: .2, sonne: 1.2, st: 1, ne: .16 }),
  morgen: Z('#27264a', '#7a4a5e', '#efb079', '#5d5070', '#453f60', '#25223a', '#cdb4bb', '#6d6284', '#ffe2ae', { mond: 1.2, sonne: .74, st: .12, ne: .4 }),
  tag: Z('#6d8fae', '#a9c0cd', '#e9e2d0', '#8fa5b8', '#7189a0', '#33485a', '#f7f5ef', '#b4c4d2', '#fff6da', { mond: 1.3, sonne: .2, st: 0, ne: .22 }),
  abend: Z('#191a35', '#5c2c44', '#d9803c', '#4a2f4a', '#36253f', '#1b1526', '#b98a92', '#4b3654', '#ffc070', { mond: 1.1, sonne: .82, st: .25, ne: .3 }),
  urteil: Z('#12132a', '#3a2140', '#9c4a3a', '#33233f', '#271c34', '#150f1f', '#8d6c80', '#372a47', '#ff9f5a', { mond: .9, sonne: 1.05, st: .5, ne: .26 })
};
const rgb = (c, a) => a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const saat = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function szene(cv) {
  /* Standbild (Himmel, Berge, Hänge) liegt auf einer eigenen Fläche und wird nur bei Änderungen neu gezeichnet; je Bild kommen nur Sterne, Nebel und Schnee dazu */
  const vorn = cv.getContext('2d'), boden = document.createElement('canvas'), nebel = document.createElement('canvas'), x = boden.getContext('2d'), ruhig = matchMedia('(prefers-reduced-motion:reduce)');
  let W = 0, H = 0, D = 1, ziel = ZEIT.nacht, jetzt = { ...ZEIT.nacht, c: ZEIT.nacht.c.map(c => c.slice()) }, von = null, t0 = 0, reihen = [], horizont = .5, tief = 0, letzt = 0, aus = false, schmutz = true;
  const kreis = (a, b, q, c = x) => c.ellipse(a, b, q, q, 0, 0, 7); // ellipse statt arc: die Seite macht aus vollen Kreisen sonst Kugeln mit Schatten
  const r = saat(77), sterne = Array.from({ length: 130 }, () => [r(), r() * .9, .4 + r() * 1.1, r() * 6.3]), flocken = Array.from({ length: 70 }, () => [r(), r(), .5 + r() * 1.5, .3 + r() * .7, r() * 6.3]);
  function groesse() { const b = cv.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D); boden.width = cv.width; boden.height = cv.height; schmutz = true; }
  const mischung = (a, b, k) => { const o = { c: a.c.map((c, i) => c.map((v, j) => v + (b.c[i][j] - v) * k)) }; for (const n of ['mond', 'sonne', 'st', 'ne']) o[n] = a[n] + (b[n] - a[n]) * k; return o; };
  function berge(y, hoehe, farbe, schnee, s, teile) { // gezackter Grat mit Schneekuppen
    const z = saat(s), p = [[-20, y]]; for (let i = 0; i <= teile; i++) p.push([(i + (z() - .5) * .5) * W / teile, y - hoehe * (i % 2 ? .35 + z() * .3 : .7 + z() * .3)]); p.push([W + 20, y]);
    x.fillStyle = farbe; x.beginPath(); x.moveTo(-20, H); p.forEach(q => x.lineTo(...q)); x.lineTo(W + 20, H); x.fill();
    x.fillStyle = schnee; for (let i = 1; i < p.length - 1; i++) { const [a, b] = p[i], l = p[i - 1], n = p[i + 1]; if (b > l[1] || b > n[1]) continue; const k = .34, g = (q, m) => [a + (q[0] - a) * m, b + (q[1] - b) * m], A = g(l, k), B = g(n, k * 1.2);
      x.beginPath(); x.moveTo(a, b); x.lineTo(...B); x.lineTo(a + (B[0] - a) * .5, b + (B[1] - b) * .72); x.lineTo(a + (B[0] - a) * .1, B[1] * 1.0 + 2); x.lineTo(a + (A[0] - a) * .4, b + (A[1] - b) * .7); x.lineTo(...A); x.fill(); }
  }
  const tanne = (a, y, h, f, s) => { const w = h * .32; x.fillStyle = f; x.beginPath(); for (let i = 0; i < 4; i++) { const o = y - h + h * .19 * i, b = o + h * .36, k = w * (.36 + i * .21); x.moveTo(a, o); x.lineTo(a + k, b); x.quadraticCurveTo(a, b - h * .06, a - k, b); x.closePath(); } x.rect(a - h * .03, y - h * .1, h * .06, h * .1); x.fill();
    if (s) { x.fillStyle = s; x.beginPath(); for (let i = 0; i < 3; i++) { const o = y - h + h * .19 * i, b = o + h * .2, k = w * (.2 + i * .13); x.moveTo(a, o); x.lineTo(a - k, b); x.quadraticCurveTo(a - k * .3, b - h * .05, a, b - h * .01); x.closePath(); } x.fill(); } };
  function hang(y, i, n, c, ruhe) { // Schneehang unter einer Häuserreihe
    const s1 = c[6], s2 = c[7], k = n > 1 ? i / (n - 1) : 1, m = (a, b, q) => a.map((v, j) => v + (b[j] - v) * q), kante = m(m(s1, c[4], .42), s1, .35 + k * .65), fuss = m(m(s2, c[4], .5), s2, k), a = i % 2 ? 9 : -9;
    const g = x.createLinearGradient(0, y - 24, 0, y + 90); g.addColorStop(0, rgb(kante)); g.addColorStop(1, rgb(fuss)); x.fillStyle = g;
    x.beginPath(); x.moveTo(-5, H + 5); x.lineTo(-5, y - 14 - a); x.bezierCurveTo(W * .3, y - 30 + a, W * .62, y - 4 - a, W + 5, y - 20 + a); x.lineTo(W + 5, H + 5); x.fill();
  }
  function male() {
    const c = jetzt.c; x.setTransform(D, 0, 0, D, 0, 0);
    const hz = H * horizont, g = x.createLinearGradient(0, 0, 0, hz + 30); g.addColorStop(0, rgb(c[0])); g.addColorStop(.55, rgb(c[1])); g.addColorStop(1, rgb(c[2])); x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (jetzt.st > .02) { x.fillStyle = '#f6efdf'; for (const [a, b, q] of sterne) if (b > .42) { x.globalAlpha = jetzt.st * .5; x.beginPath(); kreis(a * W, b * hz, q * .75); x.fill(); } x.globalAlpha = 1; }
    const R = Math.min(30, W * .075), scheibe = (a, h, rad, voll) => { const y = 66 + rad + h * Math.max(20, hz - 66 - rad); if (h > 1.15) return; const s = x.createRadialGradient(a, y, rad * .6, a, y, rad * 6.5); s.addColorStop(0, rgb(c[8], .42)); s.addColorStop(.3, rgb(c[8], .13)); s.addColorStop(1, rgb(c[8], 0)); x.fillStyle = s; x.fillRect(0, 0, W, H); x.fillStyle = rgb(c[8]); x.beginPath(); kreis(a, y, rad); x.fill(); if (voll) { x.fillStyle = 'rgba(120,108,84,.16)'; for (const [p, q, z] of [[-.35, -.25, .2], [.3, .2, .27], [.1, -.5, .12], [-.2, .45, .15]]) { x.beginPath(); kreis(a + p * rad, y + q * rad, z * rad); x.fill(); } } };
    scheibe(W * .76, jetzt.mond + (jetzt.mond < 1 ? tief : 0), R, true); scheibe(W * .3, jetzt.sonne, R * .9, false);
    const wasch = (a, q) => rgb(a.map((v, j) => v + (c[6][j] - v) * q));
    berge(hz + 8, Math.min(120, hz * .52), rgb(c[3]), wasch(c[3], .5), 911, 7); berge(hz + 14, Math.min(74, hz * .3), rgb(c[4]), wasch(c[4], .34), 4242, 10);
    const z = saat(99); for (let i = 0; i < Math.ceil(W / 13); i++) tanne(i * 13 + z() * 9, hz + 12 + z() * 8, 20 + z() * 26, rgb(c[5].map((v, j) => v + (c[4][j] - v) * .3)));
    const n = reihen.length || 1; (reihen.length ? reihen : [{ y: hz + 90 }]).forEach((q, i) => {
      hang(q.y, i, n, c); const rand = saat(31 + i * 17), schnee = wasch(c[5], .55);
      for (const [a, h] of [[-4, 58], [16, 38], [W + 2, 62], [W - 20, 36]]) if (q.rand === undefined || Math.min(Math.abs(a), Math.abs(W - a)) < q.rand + 14) tanne(a + (rand() - .5) * 12, q.y + (rand() - .5) * 10, h * (.85 + rand() * .4), rgb(c[5]), schnee);
    });
    nebel.width = 128; nebel.height = 32; const n2 = nebel.getContext('2d'), f = n2.createRadialGradient(64, 64, 4, 64, 64, 62); n2.setTransform(1, 0, 0, .25, 0, 0); f.addColorStop(0, rgb(c[2], jetzt.ne * .55)); f.addColorStop(1, rgb(c[2], 0)); n2.fillStyle = f; n2.fillRect(0, 0, 128, 128);
  }
  function bild(t) {
    const c = vorn; c.setTransform(D, 0, 0, D, 0, 0); c.drawImage(boden, 0, 0, W, H); const hz = H * horizont;
    if (jetzt.st > .02) { c.fillStyle = '#f6efdf'; for (const [a, b, q, f] of sterne) if (b <= .42) { c.globalAlpha = jetzt.st * (.45 + .35 * Math.sin(t / 900 + f)); c.beginPath(); kreis(a * W, b * hz, q * .75, c); c.fill(); } c.globalAlpha = 1; }
    reihen.forEach((q, i) => { const w = W * 1.15; c.drawImage(nebel, W * (.3 + i * .22) + Math.sin(t / 7000 + i * 2) * 40 - w / 2, q.y - 20 - w * .14, w, w * .28); });
    if (!ruhig.matches) { c.fillStyle = '#fff'; for (const f of flocken) { const y = (f[1] + t * .000022 * (1 + f[2])) % 1, a = f[0] * W + Math.sin(t / 1800 + f[4]) * 12; c.globalAlpha = f[3] * .55; c.beginPath(); kreis(a, y * H, f[2] * .85, c); c.fill(); } c.globalAlpha = 1; }
  }
  function lauf(t) {
    if (aus) return; requestAnimationFrame(lauf); if (document.hidden || t - letzt < 32) return; letzt = t;
    if (von) { let k = Math.min(1, (t - t0) / (ruhig.matches ? 1 : 2400)); k = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; jetzt = mischung(von, ziel, k); if (k >= 1) von = null; schmutz = true; }
    if (W && (schmutz || !ruhig.matches)) { const m = () => { if (schmutz) male(); bild(ruhig.matches ? 5000 : t); }; window.__luxRaw ? window.__luxRaw(m) : m(); schmutz = false; } // eigene Farben, ohne den Schmuckfilter der Seite
  }
  new ResizeObserver(groesse).observe(cv); groesse(); requestAnimationFrame(lauf);
  return { zeit(n, sofort) { const z = ZEIT[n] || ZEIT.nacht; if (z === ziel) return; ziel = z; if (sofort) { jetzt = mischung(z, z, 1); von = null; schmutz = true; } else { von = mischung(jetzt, jetzt, 0); t0 = performance.now(); } },
    tief(v) { tief = v; schmutz = true; }, reihen(l, h) { reihen = l; if (h) horizont = h; schmutz = true; }, stop() { aus = true; } };
}
