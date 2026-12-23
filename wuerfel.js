/* lux.arcade – der Würfel auf der Startseite (Three.js aus vendor/three-lux.js).
   Schwarzer Lack mit eingelegten Messing-Augen; die Eins ist das Rauten-L. Er schwebt und dreht sich, würfelt ab und zu von
   selbst und immer beim Antippen. Wird erst nach dem Laden der Seite geholt (siehe index.html). Bis dahin, ohne WebGL und bei
   reduzierter Bewegung steht das Standbild icons/wuerfel.webp da. Außerhalb des Bildes und im Hintergrund-Tab ruht alles.
   starte(buehne) → { schritt(sekunden), wurf(augen), stopp() } */
import * as THREE from './vendor/three-lux.js';

const { Vector3: V, Quaternion: Q } = THREE, PI = Math.PI, RUND = .2, BODEN = -1.3;
const Y = new V(0, 1, 0), klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), weich = t => { t = klemm(t); return t * t * (3 - 2 * t); };

/* Lichtstudio, das sich im Lack spiegelt: weich auslaufende Leuchtwände in einem dunklen Raum */
function studio(renderer) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), px = g.createImageData(64, 64);
  for (let i = 0; i < 4096; i++) { const r = a => weich((1 - Math.abs(a / 31.5 - 1)) * 2.6), h = 255 * r(i % 64) * r(i >> 6); px.data.set([h, h, h, 255], i * 4); }
  g.putImageData(px, 0, 0);
  const t = new THREE.CanvasTexture(c), s = new THREE.Scene(); s.background = new THREE.Color(.03, .028, .026);
  const wand = (x, y, z, b, h, k, farbe) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(farbe).multiplyScalar(k), side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  wand(-6, 4.5, 3.5, 3.2, 5.5, 8, '#fff0d8'); wand(6.5, 2.5, 1, 1.5, 7, 13, '#ffe6c0'); wand(-5.5, 1, -4, 1.4, 7, 9, '#ffe2b4');
  wand(.5, 8, -2, 7, 3, 8, '#fff6e8'); wand(3.2, 3.4, 8, 9, 6.5, 2.1, '#ffedd2'); wand(-4.6, 1.2, 8, 3.2, 8, 2.6, '#ffe3bd'); wand(9, 0, 5, 5, 8, 1, '#ffe3bd');
  /* tief vorn: gibt den senkrechten Seiten Verlauf und dem Rauten-L Glanz */
  wand(-7.5, -1.6, 5.5, 5, 7, 1.25, '#ffeed4'); wand(-1.5, -3.6, 8.5, 5, 4.5, 1.5, '#fff0da'); wand(5.5, -2.6, 6.5, 3.4, 6, 1.7, '#ffe9c8');
  const p = new THREE.PMREMGenerator(renderer), env = p.fromScene(s, .012).texture; p.dispose(); t.dispose();
  return env;
}

function baueWuerfel(env) {
  const w = new THREE.Group();
  const lack = new THREE.MeshPhysicalMaterial({ color: '#070605', roughness: .2, metalness: 0, clearcoat: 1, clearcoatRoughness: .035, envMap: env, envMapIntensity: 1 });
  const messing = new THREE.MeshStandardMaterial({ color: '#e8bf72', roughness: .24, metalness: 1, envMap: env, envMapIntensity: 1.4 });
  const gold = messing.clone(); gold.roughness = .34; gold.envMapIntensity = 3.2;
  const fuge = new THREE.MeshStandardMaterial({ color: '#020201', roughness: .7, envMap: env, envMapIntensity: .3 });
  w.add(new THREE.Mesh(new THREE.RoundedBoxGeometry(2, 2, 2, 10, RUND), lack));

  /* Auge: polierte Messinglinse in einer dunklen Fuge */
  const linse = new THREE.LatheGeometry([[.186, -.02], [.186, .008], [.178, .02], [.15, .034], [.1, .048], [.05, .055], [0, .057]].map(p => new THREE.Vector2(...p)), 48);
  const rand = new THREE.LatheGeometry([[.222, -.01], [.216, .0035], [.186, .0035], [.18, -.01]].map(p => new THREE.Vector2(...p)), 48);
  const a = .52, AUGEN = { 2: [[-a, a], [a, -a]], 3: [[-a, a], [0, 0], [a, -a]], 4: [[-a, a], [a, a], [-a, -a], [a, -a]], 5: [[-a, a], [a, a], [0, 0], [-a, -a], [a, -a]], 6: [[-a, a], [-a, 0], [-a, -a], [a, a], [a, 0], [a, -a]] };
  /* Gegenüberliegende Seiten ergeben sieben */
  const NORMAL = { 1: new V(0, 0, 1), 6: new V(0, 0, -1), 2: new V(1, 0, 0), 5: new V(-1, 0, 0), 3: new V(0, 1, 0), 4: new V(0, -1, 0) };
  const dreh = n => new Q().setFromUnitVectors(new V(0, 0, 1), NORMAL[n]), M = [], stell = new Q().setFromAxisAngle(new V(1, 0, 0), PI / 2);
  for (const n in AUGEN) for (const [x, y] of AUGEN[n]) { const q = dreh(n); M.push(new THREE.Matrix4().compose(new V(x, y, 1).applyQuaternion(q), q.clone().multiply(stell), new V(1, 1, 1))); }
  for (const [geo, mat] of [[linse, messing], [rand, fuge]]) { const i = new THREE.InstancedMesh(geo, mat, M.length); M.forEach((m, k) => i.setMatrixAt(k, m)); i.frustumCulled = false; w.add(i); }

  /* Rauten-L aus dem Logo (64er-Raster), als Relief */
  const u = 1 / 36, P = (x, y) => new THREE.Vector2((x - 32) * u, (32 - y) * u), raute = r => [P(32, 32 - r), P(32 + r, 32), P(32, 32 + r), P(32 - r, 32)];
  const relief = (umriss, loch, hoch) => { const s = new THREE.Shape(umriss); if (loch) s.holes.push(new THREE.Path(loch)); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: hoch, bevelEnabled: true, bevelThickness: .014, bevelSize: .011, bevelOffset: -.011, bevelSegments: 3 }), gold); m.position.z = .995; w.add(m); };
  relief(raute(26), raute(23), .02); relief(raute(20.6), raute(19.5), .008);
  relief([[24, 20], [34, 20], [34, 22], [31, 22], [31, 42], [38, 42], [40, 37], [42, 37], [41, 44], [24, 44], [24, 42], [27, 42], [27, 22], [24, 22]].map(p => P(...p)), null, .026);
  return { w, NORMAL };
}

export function starte(buehne) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }), cv = renderer.domElement;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(27, 1, .1, 60), env = studio(renderer), { w, NORMAL } = baueWuerfel(env);
  szene.add(w);
  const licht = new THREE.DirectionalLight('#fff1da', 1.6); licht.position.set(-4, 6, 5); szene.add(licht);

  /* Boden: Spiegelbild, das nach unten durchsichtig ausläuft, dazu Lichtschein und Schatten. Es gibt bewusst keine deckende
     Bodenfläche: alles außer dem Würfel bleibt durchsichtig, sonst zeichnet sich die Zeichenfläche auf der Seite ab. */
  const matt = new Map(), blass = m => { if (matt.has(m)) return matt.get(m); const k = m.clone(); k.transparent = true; matt.set(m, k);
    k.onBeforeCompile = p => { p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTief;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwp = instanceMatrix * wp;\n#endif\nvTief = (modelMatrix * wp).y;');
      p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTief;').replace('#include <opaque_fragment>', `diffuseColor.a *= .3 * (1. - smoothstep(0., 1.5, ${BODEN.toFixed(3)} - vTief));\n#include <opaque_fragment>`); };
    return k; };
  const spiegel = w.clone(); spiegel.traverse(o => { if (o.material) o.material = blass(o.material); });
  const unten = new THREE.Group(); unten.add(spiegel); unten.scale.y = -1; unten.position.y = 2 * BODEN; szene.add(unten);
  const flaeche = (gr, stufen, extra) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), v = g.createRadialGradient(128, 128, 0, 128, 128, 128); stufen.forEach(([p, f]) => v.addColorStop(p, f)); g.fillStyle = v; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(gr, gr), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, ...extra })); m.rotation.x = -PI / 2; m.position.y = BODEN; szene.add(m); return m; };
  const schein = flaeche(5.2, [[0, 'rgba(212,165,80,.17)'], [.4, 'rgba(212,165,80,.06)'], [1, 'rgba(212,165,80,0)']], { blending: THREE.AdditiveBlending }); schein.renderOrder = -2;
  const schatten = flaeche(4.4, [[0, 'rgba(0,0,0,.95)'], [.38, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); schatten.renderOrder = -1;

  const mass = () => { const b = cv.clientWidth, h = cv.clientHeight; if (!b || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, guete)); renderer.setSize(b, h, false); kamera.aspect = b / h; kamera.position.set(0, 3.2, 9); kamera.lookAt(0, .3, 0); kamera.fov = 31 * Math.max(1, .94 / kamera.aspect); kamera.updateProjectionMatrix(); };

  /* ---------- Bewegung ---------- */
  const lage = n => new Q().setFromUnitVectors(NORMAL[n], Y); /* dreht die Seite n nach oben */
  let guete = 2, zeit = 0, basis = new Q(), gier = -.56, schwebe = 1, warte = 7, flug = null, ruhe = 0, oben = 3, blick = { x: 0, y: 0, zx: 0, zy: 0 };
  const q = new Q(), h1 = new Q(), h2 = new Q(), e1 = new THREE.Euler();
  /* Abstand Mitte–Boden, wenn der Würfel in Lage q gerade aufsetzt */
  const stuetze = k => { const m = new THREE.Matrix4().makeRotationFromQuaternion(k).elements; return (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9])) * (1 - RUND) + RUND; };
  const pose = (ziel, g, b, a) => ziel.setFromEuler(e1.set((.13 * Math.sin(zeit * .7) + .1) * a, 0, .12 * Math.sin(zeit * .53 + 1) * a)).multiply(h2.setFromAxisAngle(Y, g)).multiply(b);
  function wurf(n) {
    if (flug && flug.t < flug.dauer * .75) return;
    n = n || (() => { let k; do k = 1 + Math.floor(Math.random() * 6); while (k === oben); return k; })();
    const s = Math.random() < .5 ? -1 : 1, ziel = -.62 + Math.random() * .3 + Math.floor(Math.random() * 4) * PI / 2;
    flug = { t: 0, dauer: 1.9, von: w.quaternion.clone(), hoehe: w.position.y, basis: lage(n), gier: ziel, nach: new Q().setFromAxisAngle(Y, ziel).multiply(lage(n)), achse: new V(.9 * s, .35, -.55).normalize(), runden: 2, seite: .32 * s }; oben = n; ruhe = 0;
  }
  function schritt(dt) {
    zeit += dt; let x = 0, y;
    if (flug) {
      flug.t += dt; const t = klemm(flug.t / flug.dauer), d = 1 - Math.pow(1 - klemm(t / .86), 2.4);
      q.copy(flug.von).slerp(flug.nach, weich(t / .8)); q.premultiply(h1.setFromAxisAngle(flug.achse, 2 * PI * flug.runden * (d - 1)));
      /* Wurfbogen, zwei kleiner werdende Aufsetzer; die Höhe folgt der Lage, damit nie eine Ecke im Boden steckt */
      const bogen = (a, b, h) => { const k = (t - a) / (b - a); return k >= 0 && k <= 1 ? 4 * h * k * (1 - k) : 0; };
      const start = Math.max(0, flug.hoehe - BODEN - stuetze(flug.von));
      y = BODEN + stuetze(q) + bogen(0, .56, .8) + bogen(.56, .8, .24) + bogen(.8, .94, .06) + start * Math.pow(1 - klemm(t / .56), 2);
      x = flug.seite * Math.sin(PI * klemm(t / .95));
      if (t >= 1) { basis = flug.basis; gier = flug.gier; flug = null; schwebe = 0; ruhe = 1.5; warte = 8 + Math.random() * 4; }
    } else {
      if (ruhe > 0) ruhe -= dt; else schwebe = Math.min(1, schwebe + dt / 2.2);
      const s = weich(schwebe); gier += dt * .34 * s; pose(q, gier, basis, s);
      y = BODEN + stuetze(q) + s * (.2 + .07 * Math.sin(zeit * 1.25));
      if ((warte -= dt) <= 0) wurf();
    }
    /* Zeigt die Maus auf den Würfel, neigt er sich ihr leicht zu */
    blick.x += (blick.zx - blick.x) * Math.min(1, dt * 5); blick.y += (blick.zy - blick.y) * Math.min(1, dt * 5);
    if (!flug) q.premultiply(h1.setFromEuler(e1.set(blick.y * .22 * weich(schwebe), blick.x * .3 * weich(schwebe), 0)));
    w.quaternion.copy(q); w.position.set(x, y, 0); spiegel.quaternion.copy(q); spiegel.position.copy(w.position);
    const hoch = klemm((y - BODEN - stuetze(q)) / 1.1); schatten.position.x = schein.position.x = x; schatten.scale.setScalar(.92 + hoch * .5); schatten.material.opacity = 1 - hoch * .72;
    renderer.render(szene, kamera);
  }

  /* ---------- Antrieb: läuft nur, wenn die Bühne sichtbar ist ---------- */
  let sichtbar = false, bild = 0, letzt = 0, lahm = 0, ende = false;
  const lauf = t => { bild = 0; if (ende || !sichtbar || document.hidden) return; const roh = (t - letzt) / 1000; letzt = t;
    if (roh > .034 && roh < .5) { if (++lahm > 40 && guete > 1) { guete = Math.max(1, guete - .5); lahm = 0; mass(); } } else lahm = Math.max(0, lahm - 1); /* schwaches Gerät: gröber zeichnen */
    schritt(Math.min(.05, roh)); bild = requestAnimationFrame(lauf); };
  const an = () => { if (!bild && !ende && sichtbar && !document.hidden) { letzt = performance.now(); bild = requestAnimationFrame(lauf); } };
  const io = new IntersectionObserver(e => { sichtbar = e[e.length - 1].isIntersecting; an(); }), ro = new ResizeObserver(() => { mass(); if (!bild) schritt(0); });
  function stopp() { if (ende) return; ende = true; cancelAnimationFrame(bild); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', an); buehne.classList.remove('lebt'); cv.remove(); renderer.dispose(); }
  const zeige = e => { const r = buehne.getBoundingClientRect(); blick.zx = klemm((e.clientX - r.left) / r.width * 2 - 1, -1); blick.zy = klemm((e.clientY - r.top) / r.height * 2 - 1, -1); };
  buehne.addEventListener('click', () => { if (!ende) wurf(); });
  buehne.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') zeige(e); }); buehne.addEventListener('pointerleave', () => { blick.zx = blick.zy = 0; });
  cv.addEventListener('webglcontextlost', stopp); /* zurück zum Standbild */
  buehne.appendChild(cv); mass(); schritt(0); buehne.classList.add('lebt');
  document.addEventListener('visibilitychange', an); io.observe(buehne); ro.observe(buehne);
  return { schritt, wurf, stopp };
}
