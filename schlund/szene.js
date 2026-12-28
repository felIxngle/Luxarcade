/* Goldschlund – 3D-Szene (Three.js aus vendor/three-lux.js): Nachtstadt in Onyx, Gold und Elfenbein.
   Alles ist prozedural. Objekte je Art als InstancedMesh (fest gefärbt / eingefärbt / leuchtend). Die Löcher sind echte
   Öffnungen: Boden, Schatten und Lichtpfützen verwerfen im Shader alle Pixel innerhalb eines Lochs, darunter liegt der Schacht.
   Klassisches Skript: THREE wird übergeben, damit die Seite auch als einzelne Datei gebündelt werden kann. */
(() => {
'use strict';
const PI = Math.PI, TAU = PI * 2;
const C = { gold: '#d4af37', goldL: '#f6e3a1', goldD: '#8a6a22', ivory: '#efe6d2', marble: '#c9bfa9', onyx: '#1c1916', onyx2: '#3a342c', walnut: '#7a4b28', smaragd: '#23805a', smaragdD: '#145239', saphir: '#2f63b8', rot: '#a02a40', glas: '#ffd57e', glasD: '#6d5327' };
const TINTS = {
  haus: ['#a04a55', '#3f7563', '#46669a', '#b18f5e'], villa: ['#d9cdb0', '#c4a574', '#d9cdb0', '#9aa9bd'], auto: ['#a1223f', '#228059', '#eadfc2', '#3460ad'],
  stand: ['#b03248', '#24905f', '#7d4fb8', '#2f6fd0'], juwel: ['#ff4766', '#35e59c', '#5a9dff', '#bd85ff'], turm: ['#d6cbb0', '#b08a58', '#8d79ad', '#789c91'], kuebel: ['#c62f48', '#efe6d2', '#8b5bd6', '#e09a2b']
};

function create(THREE, canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor('#0b0a09', 1);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#0b0a09', 60, 140);
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 420);
  scene.add(new THREE.HemisphereLight('#c3bde0', '#3a2a14', 1.9));
  const sun = new THREE.DirectionalLight('#ffe6b8', 2.1); sun.position.set(-35, 60, 28); scene.add(sun);

  const owned = []; /* alles, was mit dispose() freigegeben werden muss */
  const own = x => { owned.push(x); return x; };

  /* ---------- Loch-Ausschnitt im Shader ---------- */
  const holeU = { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, 0)) };
  const cut = mat => {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uHoles = holeU;
      sh.vertexShader = 'varying vec2 vSchlund;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 sw = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n sw = instanceMatrix * sw;\n#endif\n vSchlund = (modelMatrix * sw).xz; }');
      sh.fragmentShader = 'uniform vec3 uHoles[6];\nvarying vec2 vSchlund;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfor (int i = 0; i < 6; i++) { if (uHoles[i].z > 0.0 && distance(vSchlund, uHoles[i].xy) < uHoles[i].z) discard; }');
    };
    mat.customProgramCacheKey = () => 'schlund-cut';
    return mat;
  };

  /* ---------- Texturen ---------- */
  const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.__off = 1; c.width = w; c.height = h; const g = c.getContext('2d'); const run = () => draw(g, w, h); if (window.__luxRaw) window.__luxRaw(run); else run(); const t = own(new THREE.CanvasTexture(c)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const radial = stops => canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(s => r.addColorStop(s[0], s[1])); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const shadowTex = radial([[0, 'rgba(0,0,0,.75)'], [.45, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]);
  const glowTex = radial([[0, 'rgba(255,255,255,1)'], [.3, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]);

  /* Boden: Straßen, Gehwege, Quartiere mit Intarsien */
  function paintGround(g, N, W) {
    const E = W.HALF * 2 + 4, k = N / E, X = v => (v + E / 2) * k;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rect = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect(X(x0), X(z0), (x1 - x0) * k, (z1 - z0) * k); };
    const line = (x0, z0, x1, z1, col, w, dash) => { g.strokeStyle = col; g.lineWidth = w * k; g.setLineDash(dash ? dash.map(d => d * k) : []); g.beginPath(); g.moveTo(X(x0), X(z0)); g.lineTo(X(x1), X(z1)); g.stroke(); g.setLineDash([]); };
    const circ = (x, z, r, col, w) => { g.beginPath(); g.arc(X(x), X(z), r * k, 0, TAU); if (w) { g.strokeStyle = col; g.lineWidth = w * k; g.stroke(); } else { g.fillStyle = col; g.fill('nonzero'); } }; /* fill mit Argument: die globale Canvas-Optik (depth.js) würde Kreise sonst zu Kugeln machen */
    const diamond = (x, z, r, col, w) => { g.beginPath(); g.moveTo(X(x), X(z - r)); g.lineTo(X(x + r), X(z)); g.lineTo(X(x), X(z + r)); g.lineTo(X(x - r), X(z)); g.closePath(); if (w) { g.strokeStyle = col; g.lineWidth = w * k; g.stroke(); } else { g.fillStyle = col; g.fill('nonzero'); } };
    rect(-E / 2, -E / 2, E / 2, E / 2, '#17141d');
    rect(-W.HALF, -W.HALF, W.HALF, W.HALF, '#2b261f');
    const edges = [-W.HALF, -37.5, -12.5, 12.5, 37.5, W.HALF];
    W.PLAN.forEach((row, j) => [...row].forEach((code, i) => {
      const x0 = edges[i] + (i ? 2.5 : 0), x1 = edges[i + 1] - (i < 4 ? 2.5 : 0), z0 = edges[j] + (j ? 2.5 : 0), z1 = edges[j + 1] - (j < 4 ? 2.5 : 0), cx = W.BLOCKS[i], cz = W.BLOCKS[j];
      const base = { p: '#163528', g: '#1d3a30', h: '#332b22', v: '#1f3327', m: '#3a2a1e', t: '#2d2534', u: '#2e2c33', w: '#262a36', c: '#3a3124' }[code];
      rect(x0 + 1.3, z0 + 1.3, x1 - 1.3, z1 - 1.3, base);
      for (let n = 0; n < 520; n++) { const sx = x0 + 1.3 + rnd() * (x1 - x0 - 2.9), sz = z0 + 1.3 + rnd() * (z1 - z0 - 2.9); rect(sx, sz, sx + .35, sz + .35, rnd() > .5 ? 'rgba(255,240,200,.05)' : 'rgba(0,0,0,.14)'); }
      if (code === 'p' || code === 'g') { line(cx - 8, cz - 8, cx + 8, cz + 8, '#4a4232', 1.3); line(cx + 8, cz - 8, cx - 8, cz + 8, '#4a4232', 1.3); circ(cx, cz, 4.4, '#4a4232', 1.4); circ(cx, cz, 2.6, '#3b3427'); circ(cx, cz, 2.6, 'rgba(212,175,55,.55)', .14); }
      else if (code === 'h' || code === 'w') { line(cx, z0 + 1.3, cx, z1 - 1.3, '#4a4030', 3); line(x0 + 1.3, cz, x1 - 1.3, cz, '#4a4030', 3); diamond(cx, cz, 2.2, 'rgba(212,175,55,.5)', .14); }
      else if (code === 'v') { rect(cx - 9, cz - 5.2, cx + 9, cz + 5.2, '#3d362a'); line(cx - 9, cz + 3.8, cx + 9, cz + 3.8, 'rgba(212,175,55,.3)', .1); line(cx - 9, cz - 3.8, cx + 9, cz - 3.8, 'rgba(212,175,55,.3)', .1); }
      else if (code === 'm') { for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if ((a + b) % 2 === 0) diamond(cx + a * 1.9, cz + b * 1.9, 1.3, 'rgba(255,220,160,.06)'); }
      else { for (const r of [8.4, 6.2, 4.2]) circ(cx, cz, r, 'rgba(212,175,55,.42)', .12); for (let a = 0; a < 16; a++) { const an = a / 16 * TAU; line(cx + Math.cos(an) * 4.2, cz + Math.sin(an) * 4.2, cx + Math.cos(an) * (a % 2 ? 6.2 : 8.4), cz + Math.sin(an) * (a % 2 ? 6.2 : 8.4), 'rgba(246,227,161,.28)', .1); } }
      g.strokeStyle = 'rgba(212,175,55,.38)'; g.lineWidth = .12 * k; g.strokeRect(X(x0 + 1.6), X(z0 + 1.6), (x1 - x0 - 3.2) * k, (z1 - z0 - 3.2) * k);
    }));
    /* Gehwegfugen, dann Straßen */
    for (const s of W.ROADS) { for (const o of [-3.15, 3.15]) { rect(s + o - .7, -W.HALF, s + o + .7, W.HALF, '#494235'); rect(-W.HALF, s + o - .7, W.HALF, s + o + .7, '#494235'); }
      for (let a = -W.HALF; a < W.HALF; a += 1.4) { for (const o of [-3.15, 3.15]) { line(s + o - .7, a, s + o + .7, a, 'rgba(0,0,0,.3)', .07); line(a, s + o - .7, a, s + o + .7, 'rgba(0,0,0,.3)', .07); } } }
    for (const s of W.ROADS) { rect(s - 2.5, -W.HALF, s + 2.5, W.HALF, '#17151d'); rect(-W.HALF, s - 2.5, W.HALF, s + 2.5, '#17151d'); }
    for (const s of W.ROADS) for (const o of [-2.35, 2.35]) { line(s + o, -W.HALF, s + o, W.HALF, 'rgba(212,175,55,.45)', .12); line(-W.HALF, s + o, W.HALF, s + o, 'rgba(212,175,55,.45)', .12); }
    for (const s of W.ROADS) { line(s, -W.HALF, s, W.HALF, 'rgba(246,227,161,.3)', .16, [1.2, 1.8]); line(-W.HALF, s, W.HALF, s, 'rgba(246,227,161,.3)', .16, [1.2, 1.8]); }
    for (const a of W.ROADS) for (const b of W.ROADS) { rect(a - 2.4, b - 2.4, a + 2.4, b + 2.4, '#1d1a22'); diamond(a, b, 2.2, 'rgba(212,175,55,.7)', .16); diamond(a, b, 1.3, 'rgba(212,175,55,.3)'); circ(a, b, .35, '#d4af37'); }
    for (const [d, w] of [[0, .5], [1.1, .16]]) { g.strokeStyle = '#d4af37'; g.lineWidth = w * k; g.strokeRect(X(-W.HALF - d), X(-W.HALF - d), (W.HALF + d) * 2 * k, (W.HALF + d) * 2 * k); }
    return E;
  }

  /* ---------- Geometrie-Baukasten ---------- */
  const col = new THREE.Color(), mtx = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), vp = new THREE.Vector3(), vs = new THREE.Vector3();
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, n = 10) => new THREE.CylinderGeometry(rt, rb, h, n);
  const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
  const sph = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b);
  const dome = (r, a = 14, b = 6) => new THREE.SphereGeometry(r, a, b, 0, TAU, 0, PI / 2);
  const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
  const oct = r => new THREE.OctahedronGeometry(r);
  const tor = (r, t, n = 16, m = 5) => { const g = new THREE.TorusGeometry(r, t, m, n); g.rotateX(PI / 2); return g; };
  const disc = (r, n = 10) => { const g = new THREE.CircleGeometry(r, n); g.rotateX(-PI / 2); return g; };

  function builder() {
    const P = { lit: [], tint: [], glow: [] };
    const add = (to, geo, color, o = {}) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); geo.dispose();
      eul.set(o.rx || 0, o.ry || 0, o.rz || 0); quat.setFromEuler(eul); mtx.compose(vp.set(o.x || 0, o.y || 0, o.z || 0), quat, vs.set(o.sx || 1, o.sy || 1, o.sz || 1)); g.applyMatrix4(mtx); P[to].push({ g, color, facet: o.facet }); };
    return { l: (geo, color, o) => add('lit', geo, color, o), t: (geo, color, o) => add('tint', geo, color || '#ffffff', o), g: (geo, color, o) => add('glow', geo, color, o), P };
  }
  function merge(parts) {
    let n = 0; parts.forEach(p => n += p.g.attributes.position.count);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), clr = new Float32Array(n * 3); let o = 0, f = 3;
    parts.forEach(p => { const m = p.g.attributes.position.count; pos.set(p.g.attributes.position.array, o * 3); nor.set(p.g.attributes.normal.array, o * 3); col.set(p.color);
      for (let i = 0; i < m; i++) { let s = 1; if (p.facet) s = .55 + .75 * (((Math.floor(i / 3) * 7 + f) % 9) / 9); clr[(o + i) * 3] = col.r * s; clr[(o + i) * 3 + 1] = col.g * s; clr[(o + i) * 3 + 2] = col.b * s; }
      o += m; f += 2; p.g.dispose(); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(clr, 3)); return own(g);
  }

  /* Fensterraster an allen vier Seiten eines Quaders */
  function windows(b, half, ys, xs, w, h, skipDoor) {
    let n = 0;
    for (let f = 0; f < 4; f++) { const a = f * PI / 2, s = Math.sin(a), c = Math.cos(a);
      for (const y of ys) for (const x of xs) { if (skipDoor && f === 0 && y === ys[0] && Math.abs(x) < .1) continue; n++;
        const px = c * x + s * half, pz = -s * x + c * half;
        b.l(box(w + .14, h + .16, .06), C.ivory, { x: px, y, z: pz, ry: a });
        b.g(box(w, h, .1), n % 5 === 3 ? C.glasD : C.glas, { x: px, y, z: pz, ry: a }); } }
  }

  const MODELS = {
    muenze(b) { b.l(cyl(.34, .34, .1, 10), C.gold, { y: .05 }); b.l(disc(.23, 10), C.goldL, { y: .105 }); b.l(cyl(.25, .25, .07, 8), C.goldD, { x: .1, y: .15, z: .08, rz: .1 }); b.g(disc(.08, 6), C.goldL, { x: .1, y: .19, z: .08, rz: .1 }); },
    perle(b) { b.l(cyl(.22, .3, .14, 8), C.goldD, { y: .07 }); b.l(tor(.22, .04, 8, 3), C.gold, { y: .15 }); b.l(sph(.26, 8, 6), C.ivory, { y: .39 }); b.g(oct(.05), '#ffffff', { x: -.1, y: .57, z: .12 }); },
    poller(b) { b.l(cyl(.15, .22, .62, 7), C.onyx2, { y: .31 }); b.l(tor(.17, .045, 7, 3), C.gold, { y: .56 }); b.l(sph(.17, 7, 5), C.gold, { y: .74 }); },
    juwel(b) { b.l(tor(.3, .07, 12), C.gold, { y: .07 }); b.g(cone(.42, .44, 8), '#d8d8d8', { y: .3, rx: PI, facet: true }); b.g(cyl(.24, .42, .18, 8), '#ffffff', { y: .61, facet: true }); b.P.glowTinted = true; },
    kuebel(b) { b.l(cyl(.39, .28, .48, 10), C.marble, { y: .24 }); b.l(tor(.39, .05, 14), C.gold, { y: .48 }); b.l(ico(.37), C.smaragd, { y: .74 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.t(oct(.1), null, { x: Math.cos(a) * .27, y: .92 + (i % 2) * .08, z: Math.sin(a) * .27 }); } b.t(oct(.13), null, { y: 1.12 }); },
    taler(b) { [[-.26, .05, 6], [.28, .16, 4], [.02, -.3, 3]].forEach(([x, z, n], s) => { for (let i = 0; i < n; i++) b.l(cyl(.3, .3, .1, 8), (i + s) % 2 ? C.goldD : C.gold, { x: x + (i % 2) * .025, y: .06 + i * .115, z }); b.g(disc(.17, 8), C.goldL, { x: x + ((n - 1) % 2) * .025, y: .115 + (n - 1) * .115, z }); }); },
    laterne(b) { b.l(cyl(.3, .42, .2, 8), C.onyx2, { y: .1 }); b.l(cyl(.07, .11, 2.0, 8), C.onyx2, { y: 1.15 }); b.l(tor(.12, .05, 10), C.gold, { y: .7 }); b.l(cyl(.3, .12, .14, 4), C.gold, { y: 2.14, ry: PI / 4 });
      b.g(box(.36, .44, .36), '#ffdf94', { y: 2.42 }); for (const x of [-.2, .2]) for (const z of [-.2, .2]) b.l(box(.05, .48, .05), C.gold, { x, y: 2.42, z }); b.l(cone(.4, .3, 4), C.goldD, { y: 2.8, ry: PI / 4 }); b.l(sph(.08, 8, 6), C.goldL, { y: 2.98 }); },
    bank(b) { for (const z of [-.18, .02, .22]) b.l(box(1.6, .08, .17), C.walnut, { y: .5, z }); for (const y of [.78, .99]) b.l(box(1.6, .15, .07), C.walnut, { y, z: -.33, rx: -.14 });
      for (const x of [-.74, .74]) { b.l(box(.09, .5, .09), C.gold, { x, y: .25, z: .24 }); b.l(box(.09, 1.08, .09), C.gold, { x, y: .54, z: -.31, rx: -.1 }); b.l(box(.11, .07, .6), C.gold, { x, y: .72, z: -.02 }); } },
    baum(b) { b.l(cyl(.42, .5, .16, 10), C.marble, { y: .08 }); b.l(cyl(.13, .2, 1.1, 7), C.walnut, { y: .6 }); b.l(ico(1.06, 0), C.smaragdD, { y: 1.75, sy: .85 }); b.l(ico(.78, 0), C.smaragd, { y: 2.45, ry: .5 }); b.l(ico(.46, 0), '#2f9b6e', { y: 3.02 });
      for (let i = 0; i < 7; i++) { const a = i * 2.4; b.g(oct(.09), C.goldL, { x: Math.cos(a) * (.98 - i * .07), y: 1.55 + i * .2, z: Math.sin(a) * (.98 - i * .07) }); } },
    statue(b) { b.l(box(1.8, .3, 1.8), C.marble, { y: .15 }); b.l(box(1.25, .85, 1.25), C.ivory, { y: .72 }); b.l(box(1.45, .14, 1.45), C.gold, { y: 1.2 });
      b.l(cone(.46, 1.35, 8), C.gold, { y: 1.93 }); b.l(sph(.25, 10, 8), C.gold, { y: 2.7 }); for (const s of [-1, 1]) { b.l(cyl(.08, .08, .85, 6), C.gold, { x: s * .38, y: 2.38, rz: -s * .75 }); b.l(cone(.34, 1.3, 4), C.goldL, { x: s * .42, y: 2.15, z: -.24, rz: -s * .42, sz: .2 }); }
      b.g(oct(.18), C.goldL, { x: .72, y: 2.82 }); b.g(tor(.2, .035, 10), C.goldL, { y: 3.08 }); },
    stand(b) { b.l(box(2.3, .8, 1.15), C.walnut, { y: .4 }); b.l(box(2.45, .09, 1.3), C.goldD, { y: .84 }); b.t(box(2.34, .34, .05), null, { y: .5, z: .59 });
      for (const x of [-1.1, 1.1]) for (const z of [-.54, .54]) b.l(cyl(.055, .055, 2.0, 6), C.gold, { x, y: 1.05, z });
      for (let i = 0; i < 7; i++) (i % 2 ? b.l : b.t)(box(.38, .1, 1.75), i % 2 ? C.ivory : null, { x: -1.14 + i * .38, y: 2.12, rx: .2 });
      b.l(box(2.7, .12, .12), C.gold, { y: 2.33, z: -.82 }); for (let i = 0; i < 7; i++) b.g(oct(.15), [C.goldL, '#ff6b84', '#59e0a6', C.goldL, '#7fb4ff', C.ivory, C.goldL][i], { x: -.9 + i * .3, y: 1.0, z: (i % 2) * .34 - .1 }); },
    brunnen(b) { b.l(cyl(1.68, 1.8, .5, 20), C.marble, { y: .25 }); b.l(tor(1.62, .11, 28, 6), C.gold, { y: .52 }); b.g(cyl(1.46, 1.46, .06, 24), '#2a5f9e', { y: .5 }); b.l(cyl(.2, .32, 1.3, 8), C.ivory, { y: 1.1 });
      b.l(cyl(.78, .28, .26, 16), C.gold, { y: 1.82 }); b.g(cyl(.66, .66, .04, 16), '#5f9fe0', { y: 1.96 }); b.l(cyl(.08, .12, .5, 8), C.gold, { y: 2.2 }); b.g(oct(.2), '#dff1ff', { y: 2.55 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.g(oct(.07), '#bfe0ff', { x: Math.cos(a) * .9, y: 1.55, z: Math.sin(a) * .9 }); b.g(oct(.05), '#bfe0ff', { x: Math.cos(a) * 1.15, y: .95, z: Math.sin(a) * 1.15 }); } },
    auto(b) { /* Oldtimer, Front zeigt nach +z */
      b.l(box(1.2, .2, 2.9), C.onyx, { y: .48 }); b.t(box(.86, .5, 1.15), null, { y: .82, z: .78 }); b.t(cyl(.43, .43, 1.15, 10), null, { y: 1.02, z: .78, rx: PI / 2, sz: .5 });
      b.t(box(1.34, .56, 1.45), null, { y: .86, z: -.55 }); b.g(box(1.2, .46, 1.22), '#8a6c34', { y: 1.36, z: -.55 });
      for (const x of [-.62, .62]) for (const z of [-1.18, -.55, .08]) b.t(box(.09, .5, .09), null, { x, y: 1.36, z }); b.t(box(1.46, .16, 1.52), null, { y: 1.67, z: -.55 }); b.l(box(1.2, .07, 1.2), C.goldD, { y: 1.78, z: -.55 });
      for (const x of [-.72, .72]) { for (const z of [-.95, .98]) { b.l(cyl(.38, .38, .22, 14), '#0f0d0c', { x, y: .38, z, rz: PI / 2 }); b.l(cyl(.24, .24, .24, 12), C.ivory, { x, y: .38, z, rz: PI / 2 }); b.l(cyl(.1, .1, .28, 8), C.gold, { x, y: .38, z, rz: PI / 2 }); b.t(box(.3, .1, .92), null, { x, y: .83, z }); }
        b.l(box(.26, .07, 1.0), C.gold, { x, y: .45, z: .02 }); }
      b.l(box(.66, .52, .1), C.gold, { y: .82, z: 1.39 }); b.l(box(.09, .09, .5), C.gold, { y: 1.28, z: 1.1 }); for (const x of [-.43, .43]) b.g(sph(.15, 8, 6), '#fff0bd', { x, y: .84, z: 1.43 }); for (const x of [-.5, .5]) b.g(box(.14, .12, .06), '#ff5468', { x, y: .82, z: -1.3 }); },
    pavillon(b) { b.l(cyl(2.42, 2.5, .34, 8), C.marble, { y: .17 }); b.l(cyl(2.15, 2.15, .14, 8), C.ivory, { y: .41 });
      for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; b.l(cyl(.11, .14, 2.4, 8), C.ivory, { x: Math.sin(a) * 2.02, y: 1.68, z: Math.cos(a) * 2.02 }); b.l(tor(.16, .05, 8), C.gold, { x: Math.sin(a) * 2.02, y: 2.82, z: Math.cos(a) * 2.02 }); b.g(oct(.11), C.glas, { x: Math.sin(a) * 2.18, y: 2.62, z: Math.cos(a) * 2.18 }); }
      b.l(cyl(2.3, 2.3, .26, 8), C.gold, { y: 3.0 }); b.l(dome(2.15, 8, 5), C.goldD, { y: 3.12, sy: .66 }); b.l(cyl(.34, .4, .3, 8), C.gold, { y: 4.6 }); b.l(cone(.22, .8, 8), C.goldL, { y: 5.05 }); b.g(sph(.32, 10, 8), C.glas, { y: 2.4 }); b.l(cyl(.03, .03, .6, 4), C.gold, { y: 2.85 }); },
    haus(b) { b.l(box(4.0, .26, 4.0), C.onyx2, { y: .13 }); b.t(box(3.6, 3.3, 3.6), null, { y: 1.9 }); b.l(box(3.86, .22, 3.86), C.ivory, { y: 3.66 }); b.l(box(3.72, .12, 3.72), C.gold, { y: 1.92 });
      b.l(cone(2.78, 1.9, 4), '#3b3446', { y: 4.72, ry: PI / 4 }); b.l(oct(.24), C.gold, { y: 5.8 }); b.l(box(.45, 1.1, .45), C.marble, { x: .95, y: 4.7, z: -.6 }); b.l(box(.55, .12, .55), C.gold, { x: .95, y: 5.3, z: -.6 });
      windows(b, 1.8, [1.15, 2.8], [-1.05, 0, 1.05], .5, .72, true);
      b.l(box(.82, 1.36, .1), C.gold, { y: .94, z: 1.82 }); b.l(box(.62, 1.18, .14), C.walnut, { y: .86, z: 1.82 }); b.g(oct(.12), C.glas, { y: 1.82, z: 1.92 }); },
    villa(b) { b.l(box(5.9, .3, 4.0), C.marble, { y: .15 }); b.t(box(3.2, 3.5, 3.2), null, { y: 2.05 }); for (const x of [-2.25, 2.25]) { b.t(box(1.35, 2.3, 2.7), null, { x, y: 1.45 }); b.l(box(1.5, .18, 2.85), C.gold, { x, y: 2.66 }); b.l(cone(1.3, .9, 4), '#3b3446', { x, y: 3.2, ry: PI / 4, sz: 1.7, sx: .9 });
        for (const z of [1.37, -1.37]) for (const y of [.95, 1.95]) { b.l(box(.62, .7, .05), C.ivory, { x, y, z }); b.g(box(.48, .56, .08), C.glas, { x, y, z }); } }
      b.l(box(3.45, .24, 3.45), C.gold, { y: 3.9 }); b.l(cone(2.45, 1.5, 4), '#4a3f58', { y: 4.75, ry: PI / 4 }); b.g(oct(.3), C.goldL, { y: 5.7 });
      windows(b, 1.6, [1.3, 2.9], [-.95, 0, .95], .46, .78, true);
      for (const x of [-.9, -.34, .34, .9]) b.l(cyl(.1, .12, 1.7, 8), C.ivory, { x, y: 1.15, z: 1.98 }); b.l(box(2.3, .2, .62), C.ivory, { y: 2.08, z: 1.86 }); b.l(box(.7, 1.4, .12), C.gold, { y: 1.0, z: 1.63 }); },
    turm(b) { b.l(cyl(2.85, 3.05, .9, 8), C.marble, { y: .45 }); b.l(tor(2.8, .12, 8, 5), C.gold, { y: .92 });
      [[2.05, 2.3, 3.2, 2.5], [1.65, 1.92, 3.0, 5.65], [1.25, 1.52, 2.2, 8.3]].forEach(([rt, rb, h, y], s) => { b.t(cyl(rt, rb, h, 8), null, { y }); b.l(cyl(rt + .28, rt + .2, .24, 8), C.gold, { y: y + h / 2 });
        for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU, rr = (rt + rb) / 2 * .93; if ((i + s) % 4 !== 3) b.g(box(.42, h * .42, .1), C.glas, { x: Math.sin(a) * rr, y, z: Math.cos(a) * rr, ry: a }); } });
      b.l(cone(1.55, 2.3, 8), C.goldD, { y: 10.65 }); b.l(cyl(.05, .09, 1.0, 6), C.goldL, { y: 12.1 }); b.g(oct(.28), C.goldL, { y: 12.7 }); },
    uhrturm(b) { b.l(box(5.0, .5, 5.0), C.marble, { y: .25 }); b.l(box(4.2, .5, 4.2), C.ivory, { y: .75 }); b.l(box(3.1, 6.4, 3.1), '#a8926c', { y: 4.2 });
      for (const x of [-1.58, 1.58]) for (const z of [-1.58, 1.58]) b.l(box(.34, 6.6, .34), C.goldD, { x, y: 4.2, z });
      windows(b, 1.55, [2.2, 4.1, 6.0], [0], .62, 1.05, false);
      b.l(box(3.9, .3, 3.9), C.gold, { y: 7.55 }); b.l(box(3.5, 2.7, 3.5), '#4a4152', { y: 9.0 }); b.l(box(3.9, .3, 3.9), C.gold, { y: 10.5 });
      for (let f = 0; f < 4; f++) { const a = f * PI / 2, s = Math.sin(a), c = Math.cos(a); b.l(cyl(1.18, 1.18, .08, 24), C.gold, { x: s * 1.78, y: 9, z: c * 1.78, rx: PI / 2, ry: 0, rz: -a }); b.g(cyl(1.0, 1.0, .12, 24), '#fff1cc', { x: s * 1.8, y: 9, z: c * 1.8, rx: PI / 2, rz: -a });
        b.l(box(.1, .72, .06), C.onyx, { x: s * 1.9, y: 9.3, z: c * 1.9, ry: a }); b.l(box(.5, .1, .06), C.onyx, { x: s * 1.9 + c * .22, y: 9, z: c * 1.9 - s * .22, ry: a }); }
      b.l(cone(2.75, 3.0, 4), C.goldD, { y: 12.1, ry: PI / 4 }); b.l(cyl(.06, .06, 1.0, 6), C.goldL, { y: 13.9 }); b.g(oct(.34), C.goldL, { y: 14.5 }); },
    palast(b) { b.l(cyl(5.3, 5.5, .5, 28), C.marble, { y: .25 }); b.l(cyl(4.75, 4.9, .4, 28), C.ivory, { y: .7 }); b.l(cyl(3.3, 3.3, 3.0, 24), '#d8ccae', { y: 2.4 });
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; b.l(cyl(.17, .21, 2.8, 8), C.ivory, { x: Math.sin(a) * 4.3, y: 2.3, z: Math.cos(a) * 4.3 }); b.l(box(.5, .16, .5), C.gold, { x: Math.sin(a) * 4.3, y: 3.76, z: Math.cos(a) * 4.3, ry: a });
        const am = a + PI / 18; b.g(box(.52, 1.35, .14), C.glas, { x: Math.sin(am) * 3.3, y: 2.25, z: Math.cos(am) * 3.3, ry: am }); }
      b.l(cyl(4.65, 4.65, .34, 28), C.gold, { y: 4.0 }); b.l(cyl(3.6, 4.2, .5, 24), C.goldD, { y: 4.4 }); b.l(cyl(3.0, 3.0, 1.0, 16), C.ivory, { y: 5.1 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.g(box(.4, .6, .14), C.glas, { x: Math.sin(a) * 2.98, y: 5.1, z: Math.cos(a) * 2.98, ry: a }); }
      b.l(tor(3.05, .16, 28), C.gold, { y: 5.65 }); b.l(dome(2.95, 24, 9), C.gold, { y: 5.7, sy: 1.08 });
      for (let i = 0; i < 8; i++) b.l(new THREE.TorusGeometry(2.98, .06, 4, 24, PI), C.goldL, { y: 5.7, ry: i / 8 * PI, sy: 1.08 });
      b.l(cyl(.75, .85, .9, 10), C.ivory, { y: 9.15 }); b.g(cyl(.6, .6, .5, 10), C.glas, { y: 9.2 }); b.l(dome(.8, 12, 5), C.gold, { y: 9.6 }); b.l(cyl(.06, .12, 1.3, 6), C.goldL, { y: 10.9 }); b.g(oct(.34), C.goldL, { y: 11.6 });
      for (const x of [-3.35, 3.35]) for (const z of [-3.35, 3.35]) { b.l(cyl(.62, .72, 4.6, 10), C.ivory, { x, y: 3.0, z }); b.l(tor(.68, .12, 12), C.gold, { x, y: 5.3, z }); b.l(cone(.82, 1.5, 10), C.goldD, { x, y: 6.1, z }); b.g(oct(.18), C.goldL, { x, y: 7.0, z }); } }
  };

  const geoCache = new Map();
  const geos = k => { let g = geoCache.get(k); if (!g) { const b = builder(); MODELS[k](b); g = { lit: b.P.lit.length ? merge(b.P.lit) : null, tint: b.P.tint.length ? merge(b.P.tint) : null, glow: b.P.glow.length ? merge(b.P.glow) : null, glowTinted: !!b.P.glowTinted }; geoCache.set(k, g); } return g; };

  /* Leben im Vertex-Shader (kostet keine Rechenzeit im Skript): Schockwellen lassen die Stadt hüpfen, Lichter glimmen leicht */
  const waveU = { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, 0, 0)) }, timeU = { value: 0 };
  const lively = (mat, glow) => {
    mat.onBeforeCompile = sh => { sh.uniforms.uWave = waveU; sh.uniforms.uTime = timeU;
      sh.vertexShader = 'uniform vec4 uWave[3];\nuniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ vec3 ip = instanceMatrix[3].xyz; for (int i = 0; i < 3; i++) { if (uWave[i].w > 0.0) { float b = 1.0 - smoothstep(0.0, 5.0, abs(distance(ip.xz, uWave[i].xy) - uWave[i].z)); transformed.y += b * b * uWave[i].w; } }' + (glow ? '\nvColor.rgb *= 0.9 + 0.14 * sin(uTime * 1.9 + ip.x * 1.3 + ip.z * 2.1);' : '') + ' }\n#endif'); };
    mat.customProgramCacheKey = () => 'schlund-lively' + (glow ? 1 : 0);
    return mat;
  };
  const litMat = own(lively(new THREE.MeshPhongMaterial({ vertexColors: true, specular: new THREE.Color('#6b5324'), shininess: 48 })));
  const glowMat = own(lively(new THREE.MeshBasicMaterial({ vertexColors: true }), true));

  const flat = (w = 1) => { const g = new THREE.PlaneGeometry(w, w); g.rotateX(-PI / 2); return own(g); };
  const quad = flat();
  const shadowMat = own(cut(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })));
  const poolMat = own(cut(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .3 })));
  /* Lichtpfützen: Art → [Größe, Farbe] */
  const POOLS = { laterne: [6.2, '#ffb648'], brunnen: [6, '#3f8fe0'], pavillon: [8.5, '#e8a640'], haus: [7.6, '#8a5a20'], villa: [10, '#8a5a20'], palast: [19, '#b4802c'], uhrturm: [11, '#8a6428'], turm: [9, '#7a5a2a'], juwel: [2, '#7a5cc0'], stand: [4.5, '#b87a2c'], auto: [6.4, '#ffd98a'] };

  /* ---------- Boden ---------- */
  let groundMesh = null;
  function buildGround(W) {
    if (groundMesh) return;
    const N = Math.min(2048, renderer.capabilities.maxTextureSize || 2048);
    let E = 0; const tex = canvasTex(N, N, g => { E = paintGround(g, N, W); });
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    groundMesh = new THREE.Mesh(flat(E), own(cut(new THREE.MeshLambertMaterial({ map: tex })))); scene.add(groundMesh);
    /* Umland: dunkler Samt mit feinem Rautenmuster */
    const tile = canvasTex(128, 128, g => { g.fillStyle = '#17141d'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(212,175,55,.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 0); g.lineTo(128, 64); g.lineTo(64, 128); g.lineTo(0, 64); g.closePath(); g.stroke(); g.fillStyle = 'rgba(246,227,161,.3)'; g.fillRect(61, 61, 6, 6); });
    tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(70, 70); tile.anisotropy = 4;
    const around = new THREE.Mesh(flat(350), own(cut(new THREE.MeshLambertMaterial({ map: tile })))); around.position.y = -.03; scene.add(around);
  }

  /* ---------- Stadt-Instanzen ---------- */
  const city = new THREE.Group(); scene.add(city);
  let refs = [], meshes = [], shadows = null, pools = null, half = 62;
  const m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), axis = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), scl = new THREE.Vector3(), piv = new THREE.Vector3(), white = new THREE.Color(1, 1, 1), tmpC = new THREE.Color(), zero = new THREE.Matrix4().makeScale(0, 0, 0);

  function load(sim, W) {
    buildGround(W);
    city.clear(); meshes.forEach(m => m.dispose()); meshes = []; if (shadows) shadows.dispose(); if (pools) pools.dispose();
    const byType = new Map(); sim.objects.forEach(o => { if (!byType.has(o.k)) byType.set(o.k, []); byType.get(o.k).push(o); });
    refs = new Array(sim.objects.length);
    byType.forEach((list, k) => {
      const g = geos(k), set = {};
      for (const part of ['lit', 'tint', 'glow']) { if (!g[part]) continue;
        const m = new THREE.InstancedMesh(g[part], part === 'glow' ? glowMat : litMat, list.length); m.frustumCulled = false; set[part] = m; city.add(m); meshes.push(m); }
      list.forEach((o, i) => { const pal = TINTS[k], base = pal ? new THREE.Color(pal[o.tint % pal.length]) : white; refs[o.i] = { set, i, base, glowTinted: g.glowTinted };
        if (set.lit) set.lit.setColorAt(i, white); if (set.tint) set.tint.setColorAt(i, base); if (set.glow) set.glow.setColorAt(i, g.glowTinted ? base : white); });
    });
    shadows = new THREE.InstancedMesh(quad, shadowMat, sim.objects.length); shadows.frustumCulled = false; shadows.renderOrder = 1; city.add(shadows);
    const lamps = sim.objects.filter(o => POOLS[o.k]);
    pools = new THREE.InstancedMesh(quad, poolMat, lamps.length); pools.frustumCulled = false; pools.renderOrder = 2; city.add(pools);
    lamps.forEach((o, i) => { refs[o.i].pool = i; tmpC.set(POOLS[o.k][1]); pools.setColorAt(i, tmpC); });
    sim.objects.forEach(o => place(o));
    sim.changed.length = 0; half = W.HALF; cam.init = false;
    buildHoles(sim);
  }

  let flatDirty = false;
  const pop = g => { const t = g - 1; return Math.max(.01, 1 + 2.6 * t * t * t + 1.6 * t * t); }; /* Nachwachsen mit kleinem Überschwung */
  function place(o) {
    const r = refs[o.i]; if (!r) return;
    const set = r.set, gone = o.state === 2, edge = o.lane ? Math.max(.01, o.edge) : 1;
    for (const p in set) set[p].dirty = true;
    if (gone) { for (const p in set) set[p].setMatrixAt(r.i, zero); }
    else {
      let s = (o.grow < 1 ? pop(o.grow) : 1) * edge, y = 0, tilt = o.lean, tall = 1;
      if (o.state === 1) { y = o.sink; tilt = o.tip || 0; const fit = o.hole ? Math.min(1, o.hole.R * 1.05 / o.r) : 1; s *= (1 - (1 - fit) * Math.min(1, o.fall * 2)) * (1 - .4 * o.fall); tall = 1 + .7 * o.fall; } /* im Strudel in die Länge gezogen */
      q2.setFromAxisAngle(up, o.yaw - (o.state === 1 ? o.spin * 1.3 : 0));
      if (tilt > .0005) {
        axis.set(o.dz, 0, -o.dx).normalize(); q1.setFromAxisAngle(axis, tilt);
        const reach = o.r * .62 * (1 - (o.fall || 0)); piv.set(o.dx * reach, 0, o.dz * reach);
        pos.copy(piv).negate().applyQuaternion(q1).add(piv); pos.x += o.x; pos.y += y; pos.z += o.z; q2.premultiply(q1);
      } else pos.set(o.x, y, o.z);
      m4.compose(pos, q2, scl.set(s, s * tall, s)); for (const p in set) set[p].setMatrixAt(r.i, m4);
    }
    const vis = o.state === 0 ? edge : o.state === 1 ? Math.max(0, 1 - o.t * 5) : 0, d = o.r * 2.7 * vis * (o.grow < 1 ? o.grow : 1);
    m4.compose(pos.set(o.x + o.r * .16, .012 + (o.i % 7) * .0007, o.z - o.r * .12), q1.identity(), scl.set(d, 1, d)); shadows.setMatrixAt(o.i, m4); flatDirty = true;
    if (o.lane) { const c = Math.sin(o.yaw), e = Math.cos(o.yaw), k = vis * (o.grow < 1 ? o.grow : 1); m4.compose(pos.set(o.x + c * 3.6, .026, o.z + e * 3.6), q1.setFromAxisAngle(up, o.yaw), scl.set(2.9 * k, 1, POOLS.auto[0] * k)); pools.setMatrixAt(r.pool, m4); } /* Scheinwerferkegel */
    else if (r.pool !== undefined) { const ps = POOLS[o.k][0] * vis; m4.compose(pos.set(o.x, .02 + (o.i % 5) * .0008, o.z), q1.identity(), scl.set(ps, 1, ps)); pools.setMatrixAt(r.pool, m4); }
  }
  function darken(o) {
    const r = refs[o.i]; if (!r) return; const k = o.state === 1 ? Math.max(.08, 1 - 1.15 * o.fall) : 1;
    for (const p in r.set) { const base = p === 'tint' || (p === 'glow' && r.glowTinted) ? r.base : white; tmpC.copy(base).multiplyScalar(k); r.set[p].setColorAt(r.i, tmpC); r.set[p].instanceColor.needsUpdate = true; }
  }

  /* ---------- Löcher ---------- */
  const holeViews = [], holeGroup = new THREE.Group(); scene.add(holeGroup);
  let holeOwned = [];
  const mine = x => { holeOwned.push(x); return x; };
  let look = '';
  const lookOf = sim => sim.holes.map(h => h.color).join();
  function buildHoles(sim) { look = lookOf(sim);
    holeGroup.clear(); holeViews.length = 0; holeOwned.forEach(x => x.dispose()); holeOwned = [];
    sim.holes.forEach((h, n) => {
      const metal = new THREE.Color(h.color), g = new THREE.Group();
      /* Schacht: innen sichtbare Zylinderwand mit Kannelierung und zwei Metallbändern, nach unten schwarz */
      const sg = mine(new THREE.CylinderGeometry(1, 1, 1, 48, 24, true)); sg.translate(0, -.5, 0);
      const p = sg.attributes.position, clr = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const f = -p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), flute = .72 + .28 * Math.abs(Math.cos(a * 12)); const row = Math.round(f * 24);
        const band = row === 2 || row === 6 ? 1.9 : 1, v = Math.pow(Math.max(0, 1 - f * 1.75), 2.1) * .42 * flute * band; clr[i * 3] = metal.r * v; clr[i * 3 + 1] = metal.g * v; clr[i * 3 + 2] = metal.b * v; }
      sg.setAttribute('color', new THREE.BufferAttribute(clr, 3));
      const shaft = new THREE.Mesh(sg, mine(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
      const floor = new THREE.Mesh(mine(new THREE.CircleGeometry(1.02, 48).rotateX(-PI / 2)), mine(new THREE.MeshBasicMaterial({ color: '#000000', fog: false }))); floor.position.y = -1;
      const well = new THREE.Group(); well.add(shaft, floor); g.add(well);
      /* Rand: polierter Metallreif mit eingesetzten Facettensteinen */
      const rimMat = mine(new THREE.MeshPhongMaterial({ color: metal, emissive: metal.clone().multiplyScalar(.28), specular: '#fff4cc', shininess: 90 }));
      const rim = new THREE.Mesh(mine(new THREE.TorusGeometry(1.045, .058, 10, 64).rotateX(-PI / 2)), rimMat); rim.position.y = .03; g.add(rim);
      const collar = new THREE.Mesh(mine(new THREE.RingGeometry(1.15, 1.19, 64).rotateX(-PI / 2)), mine(new THREE.MeshBasicMaterial({ color: metal, transparent: true, opacity: .75, depthWrite: false }))); collar.position.y = .045; g.add(collar);
      const studs = new THREE.Group(), stud = mine(new THREE.OctahedronGeometry(.085)), studMat = mine(new THREE.MeshBasicMaterial({ color: metal.clone().lerp(white, .55) }));
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, m = new THREE.Mesh(stud, studMat); m.position.set(Math.cos(a) * 1.05, .09, Math.sin(a) * 1.05); m.rotation.y = -a; m.scale.set(1.25, .8, .8); studs.add(m); }
      g.add(studs);
      const halo = new THREE.Mesh(quad, mine(cut(new THREE.MeshBasicMaterial({ map: glowTex, color: metal, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: h.player ? .75 : .5 })))); halo.position.y = .035; halo.scale.set(3.8, 1, 3.8); halo.renderOrder = 3; g.add(halo);
      const shield = new THREE.Mesh(mine(new THREE.TorusGeometry(1.34, .035, 6, 64).rotateX(-PI / 2)), mine(new THREE.MeshBasicMaterial({ color: '#f4ecd8', transparent: true, opacity: .8 }))); shield.position.y = .1; g.add(shield);
      /* Strudel: Trichter mit Spiralarmen, dreht und leuchtet stärker, wenn das Loch gerade frisst */
      const fg = mine(new THREE.CylinderGeometry(.97, .1, .8, 40, 10, true)); fg.translate(0, -.48, 0);
      const swirl = mine(new THREE.ShaderMaterial({ uniforms: { uT: { value: n * 1.7 }, uP: { value: 0 }, uC: { value: metal.clone().lerp(white, .15) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
        vertexShader: 'varying float vD; varying float vA; void main() { vD = clamp((-position.y - 0.08) / 0.8, 0.0, 1.0); vA = atan(position.z, position.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uT; uniform float uP; uniform vec3 uC; varying float vD; varying float vA; void main() { float a = vA * 3.0 - vD * 9.0 + uT * 3.0; float s = pow(0.5 + 0.5 * sin(a), 7.0) + 0.3 * pow(0.5 + 0.5 * sin(vA * 5.0 - vD * 15.0 + uT * 5.0), 9.0); float f = smoothstep(0.0, 0.12, vD) * pow(1.0 - vD, 1.35); gl_FragColor = vec4(uC * s * f * (0.2 + 0.62 * uP), 1.0); }' }));
      const funnel = new THREE.Mesh(fg, swirl); funnel.renderOrder = 4; well.add(funnel);
      holeGroup.add(g); holeViews.push({ g, well, studs, shield, halo, rim, swirl, n, power: 0, glow: halo.material.opacity });
    });
  }

  /* ---------- Funken: Fontäne (burst) und Sog (suck, kreist ins Loch hinein) ---------- */
  const NS = 420, sparkPos = new Float32Array(NS * 3).fill(-99), sparkCol = new Float32Array(NS * 3), sparkVel = new Float32Array(NS * 3), sparkLife = new Float32Array(NS), sparkHole = new Array(NS).fill(null);
  const sparkGeo = own(new THREE.BufferGeometry()); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = own(new THREE.PointsMaterial({ size: .55, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const sparks = new THREE.Points(sparkGeo, sparkMat); sparks.frustumCulled = false; sparks.renderOrder = 6; sparks.visible = false; scene.add(sparks);
  let sparkAt = 0;
  const paint = (j, dim) => { sparkCol[j * 3] = tmpC.r * dim; sparkCol[j * 3 + 1] = tmpC.g * dim; sparkCol[j * 3 + 2] = tmpC.b * dim; };
  function burst(x, z, R, n, color, y = .2, up = 1) {
    tmpC.set(color || C.goldL);
    for (let i = 0; i < n; i++) { const j = sparkAt = (sparkAt + 1) % NS, a = Math.random() * TAU, v = (1.4 + Math.random() * 3) * (.8 + R * .16); sparkHole[j] = null; sparkPos[j * 3] = x + Math.cos(a) * R; sparkPos[j * 3 + 1] = y; sparkPos[j * 3 + 2] = z + Math.sin(a) * R;
      sparkVel[j * 3] = Math.cos(a) * v; sparkVel[j * 3 + 1] = (3 + Math.random() * 6) * up * (.85 + R * .1); sparkVel[j * 3 + 2] = Math.sin(a) * v; sparkLife[j] = .5 + Math.random() * .5; paint(j, 1); }
    sparkGeo.attributes.color.needsUpdate = true;
  }
  /* vel wird hier als [Winkel, Radius-Anteil, Höhe] benutzt */
  function suck(h, n, color) {
    tmpC.set(color || C.goldL);
    for (let i = 0; i < n; i++) { const j = sparkAt = (sparkAt + 1) % NS; sparkHole[j] = h; sparkVel[j * 3] = Math.random() * TAU; sparkVel[j * 3 + 1] = 1.25 + Math.random() * .5; sparkVel[j * 3 + 2] = .25 + Math.random() * .7; sparkLife[j] = .55 + Math.random() * .35; paint(j, .8); }
    sparkGeo.attributes.color.needsUpdate = true;
  }
  function moveSparks(dt) {
    let any = false;
    for (let j = 0; j < NS; j++) { if (sparkLife[j] <= 0) continue; any = true; sparkLife[j] -= dt; const h = sparkHole[j], q = j * 3;
      if (h) { sparkVel[q] += dt * (5 + 7 / Math.max(.3, sparkVel[q + 1])); sparkVel[q + 1] = Math.max(.12, sparkVel[q + 1] - dt * 1.9); if (sparkVel[q + 1] < .95) sparkVel[q + 2] -= dt * 5; const R = h.R * sparkVel[q + 1]; sparkPos[q] = h.x + Math.cos(sparkVel[q]) * R; sparkPos[q + 1] = sparkVel[q + 2]; sparkPos[q + 2] = h.z + Math.sin(sparkVel[q]) * R; }
      else { sparkVel[q + 1] -= 14 * dt; for (let k = 0; k < 3; k++) sparkPos[q + k] += sparkVel[q + k] * dt; if (sparkPos[q + 1] < .05 && sparkVel[q + 1] < 0) { sparkPos[q + 1] = .05; sparkVel[q + 1] *= -.38; sparkVel[q] *= .6; sparkVel[q + 2] *= .6; } }
      if (sparkLife[j] <= 0) sparkPos[q + 1] = -99; }
    sparks.visible = any; if (any) sparkGeo.attributes.position.needsUpdate = true;
  }

  /* ---------- Schockwellen: leuchtender Ring am Boden, dazu hüpfen die Objekte unter der Front ---------- */
  const waves = Array.from({ length: 5 }, () => { const mat = own(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main() { vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uT; uniform vec3 uC; varying vec2 vP; void main() { float r = length(vP), e = 1.0 - pow(1.0 - uT, 2.2); float w = 0.022 + 0.06 * uT; float a = smoothstep(e - w * 2.6, e, r) * (1.0 - smoothstep(e, e + w * 0.5, r)); float k = e * 0.62; float b = 0.4 * smoothstep(k - w, k, r) * (1.0 - smoothstep(k, k + w * 0.4, r)); gl_FragColor = vec4(uC * (a + b) * (1.0 - uT) * 0.95, 1.0); if (r > 1.0) discard; }' }));
    const m = new THREE.Mesh(quad, mat); m.visible = false; m.renderOrder = 5; m.position.y = .09; scene.add(m); return { m, mat, t: 1, dur: 1, R: 1, amp: 0 }; });
  let waveAt = 0;
  function wave(x, z, R, color, amp = .9, dur = .9) { const w = waves[waveAt = (waveAt + 1) % waves.length]; w.t = 0; w.dur = dur; w.R = R; w.amp = amp; w.x = x; w.z = z; w.m.position.set(x, .09, z); w.m.scale.set(R * 2, 1, R * 2); w.mat.uniforms.uC.value.set(color || C.goldL); w.m.visible = true; }
  function moveWaves(dt) {
    let n = 0; const U = waveU.value; for (const u of U) u.w = 0;
    for (const w of waves) { if (w.t >= 1) { w.m.visible = false; continue; } w.t = Math.min(1, w.t + dt / w.dur); w.mat.uniforms.uT.value = w.t; if (w.amp > 0 && n < 3) U[n++].set(w.x, w.z, w.R * (1 - Math.pow(1 - w.t, 2.2)), w.amp * (1 - w.t)); }
  }
  /* Ein Loch hat gefressen: Rand federt, Strudel leuchtet auf */
  const feed = (slot, p) => { const v = holeViews[slot]; if (v) v.power = Math.min(1.4, v.power + p); };

  /* ---------- Kamera ---------- */
  let aspect = 1;
  const cam = { x: 0, z: 0, d: 50, init: false, shake: 0, st: 0, lx: 0, lz: 0, kick: 0 };
  const PITCH = 57 * PI / 180, T = Math.tan(20 * PI / 180);
  const wanted = R => Math.max((11.5 + R * 5) / 2 / (T * aspect), 19 + R * 4.6);
  function resize(w, h, ratio) { aspect = w / h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = aspect; camera.updateProjectionMatrix(); }

  /* Angezeigter Radius: federt dem echten nach, dadurch schwillt das Loch bei jedem Bissen sichtbar an (die Regeln rechnen mit h.R) */
  function springR(v, h, dt, still) {
    if (v.r === undefined || !h.alive || still || Math.abs(h.R - v.r) > h.R * .8) { v.r = h.R; v.vr = 0; return h.R; }
    const n = dt > .02 ? 3 : 1, s = dt / n; for (let i = 0; i < n; i++) { v.vr += ((h.R - v.r) * 150 - v.vr * 14) * s; v.r += v.vr * s; }
    return v.r;
  }
  function render(sim, dt, view) {
    /* view: {x, z, R, still, yaw, pitch, dist, mix: 0..1 Übergang von der Kamerafahrt zur Spielkamera, free: ohne Randbremse} */
    timeU.value = view.still ? 0 : timeU.value + dt; if (look !== lookOf(sim)) buildHoles(sim);
    for (const o of sim.changed) { place(o); darken(o); }
    sim.changed.length = 0;
    for (const o of sim.leaning) place(o);
    for (const o of sim.moving) { place(o); darken(o); }
    if (dt > 0) for (const o of sim.cars) if (o.state === 0) place(o);
    for (const m of meshes) if (m.dirty) { m.instanceMatrix.needsUpdate = true; m.dirty = false; }
    if (flatDirty) { shadows.instanceMatrix.needsUpdate = true; pools.instanceMatrix.needsUpdate = true; flatDirty = false; }

    const U = holeU.value;
    for (let i = 0; i < 6; i++) U[i].z = 0;
    holeViews.forEach(v => {
      const h = sim.holes[v.n], show = h.alive || h.wait > 2.2, R = springR(v, h, dt, view.still);
      v.g.visible = show; if (!show) return;
      v.g.position.set(h.x, 0, h.z); v.g.scale.set(R, Math.max(.55, Math.min(1.6, R * .55)), R);
      v.well.scale.y = (6 + R * 2.2) / v.g.scale.y; v.halo.scale.y = 1;
      v.g.position.y = v.n * .002;
      v.power = Math.max(0, v.power - dt * 2.2); const beat = view.still ? 0 : v.power;
      v.rim.scale.setScalar(1 + beat * .07); v.halo.scale.x = v.halo.scale.z = 3.8 * (1 + beat * .16); v.halo.material.opacity = Math.min(1, v.glow * (h.away ? .4 : 1) + beat * .2); v.swirl.uniforms.uP.value = beat;
      if (!view.still) { v.studs.rotation.y += dt * ((h.player ? .9 : .6) + beat * 5); v.swirl.uniforms.uT.value += dt * (.8 + beat * 1.6); }
      v.shield.visible = h.alive && h.shield > 0 && (view.still || Math.floor(sim.clock * 6) % 2 === 0);
      U[v.n].set(h.x, h.z, R * 1.01);
    });

    const d = view.dist || wanted(view.R);
    /* am Stadtrand bleibt die Kamera etwas stehen, damit nicht das halbe Bild leer ist */
    const lx = view.free ? 999 : half - d * .1, lz = view.free ? 999 : half - d * .2, vx = Math.max(-lx, Math.min(lx, view.x + cam.lx)), vz = Math.max(-lz, Math.min(lz, view.z + cam.lz));
    /* Vorausblick: die Kamera zieht weich ein Stück in Laufrichtung, damit vorn mehr Stadt zu sehen ist */
    { const k = 1 - Math.exp(-dt * 2.4), m = 1.6 + view.R * .55, ax = view.free || view.still ? 0 : (view.vx || 0) * .32, az = view.free || view.still ? 0 : (view.vz || 0) * .32; cam.lx += (Math.max(-m, Math.min(m, ax)) - cam.lx) * k; cam.lz += (Math.max(-m, Math.min(m, az)) - cam.lz) * k; cam.kick *= Math.exp(-dt * 3.2); }
    if (!cam.init || view.free) { cam.x = vx; cam.z = vz; cam.d = d; cam.init = true; }
    else { const k = 1 - Math.exp(-dt * 7); cam.x += (vx - cam.x) * k; cam.z += (vz - cam.z) * k; cam.d += (d - cam.d) * (1 - Math.exp(-dt * 2.4)); }
    /* Anflug zu Beginn (mix 0 → 1): aus der Schräge über die Dächer hinunter zum eigenen Loch */
    const mix = view.mix === undefined ? 1 : view.mix, yaw = (view.yaw || 0) + (1 - mix) * .95, pit = (view.pitch || PITCH) + (1 - mix) * (.5 - PITCH), dd = cam.d * (1 + (view.still ? 0 : cam.kick * .11)) + (1 - mix) * 46, hor = Math.cos(pit) * dd;
    let jx = 0, jy = 0; if (cam.shake > .001) { cam.st += dt * 38; jx = Math.sin(cam.st) * cam.shake * dd * .012; jy = Math.sin(cam.st * 1.37 + 1) * cam.shake * dd * .012; cam.shake *= Math.exp(-dt * 7); if (view.still) jx = jy = 0; }
    camera.position.set(cam.x + Math.sin(yaw) * hor + jx, Math.sin(pit) * dd + jy, cam.z + Math.cos(yaw) * hor);
    camera.lookAt(cam.x + jx, jy, cam.z); camera.updateMatrixWorld();
    scene.fog.near = dd * 1.15; scene.fog.far = dd * 2.5;
    moveSparks(dt); moveWaves(dt);
    renderer.render(scene, camera);
  }

  const pv = new THREE.Vector3();
  /* Weltpunkt → Anteil des Bildes (0..1), front = vor der Kamera */
  function project(x, y, z, out) { pv.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const front = pv.z < -1; pv.applyMatrix4(camera.projectionMatrix); out.x = (pv.x + 1) / 2; out.y = (1 - pv.y) / 2; out.front = front; return out; }

  function dispose() { meshes.forEach(m => m.dispose()); if (shadows) shadows.dispose(); if (pools) pools.dispose(); holeOwned.forEach(x => x.dispose()); owned.forEach(x => x.dispose && x.dispose()); renderer.dispose(); }

  return { load, render, resize, project, punch: a => { cam.kick = a; }, burst, suck, wave, feed, shake: a => { cam.shake = Math.min(1, Math.max(cam.shake, a)); }, dispose, renderer, info: () => renderer.info.render };
}
window.SchlundSzene = { create };
})();
