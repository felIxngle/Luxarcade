/* lux.arcade – die sieben Ränge als echte 3D-Medaillen, dazu Glut (Serie) und Truhe (Tagesaufgaben). Three.js aus vendor/three-lux.js.
   Es gibt genau EINEN WebGL-Kontext für alle Bühnen: gezeichnet wird unsichtbar, jede Bühne bekommt das Ergebnis in ihre eigene 2D-Fläche kopiert.
   rang(buehne, was, {gross, dunkel, ruhig, auf, an}) → {setze(was, o), wechsel(was, {knall}), dreh(tempo), stopp()} oder null ohne WebGL
     was: 0–6 (Novize … Legende), 'glut' oder 'truhe' · gross: ziehen dreht, Pfeiltasten drehen · dunkel: matte Silhouette · ruhig: halbe Bildrate
   Außerhalb des Bildes und im Hintergrund-Tab ruht alles, bei reduzierter Bewegung steht ein einzelnes Bild. */
import * as THREE from './vendor/three-lux.js';

const { Vector2: V2, Vector3: V, Quaternion: Q, Group, Mesh } = THREE, PI = Math.PI, TAU = PI * 2;
const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), weich = t => { t = klemm(t); return t * t * (3 - 2 * t); }, feder = t => { t = klemm(t) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };
const RUHE = matchMedia('(prefers-reduced-motion:reduce)').matches;
const zufall = s => () => ((s = (s * 16807) % 2147483647) & 0xfffff) / 0xfffff;

/* ---------- Licht und Material ---------- */
function studio(r) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), px = g.createImageData(64, 64);
  for (let i = 0; i < 4096; i++) { const k = a => weich((1 - Math.abs(a / 31.5 - 1)) * 2.6), h = 255 * k(i % 64) * k(i >> 6); px.data.set([h, h, h, 255], i * 4); }
  g.putImageData(px, 0, 0);
  const t = new THREE.CanvasTexture(c), s = new THREE.Scene(); s.background = new THREE.Color(.045, .041, .038);
  const wand = (x, y, z, b, h, k, f) => { const m = new Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(f).multiplyScalar(k), side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  wand(-6, 5, 4, 4.4, 5.5, 8, '#fff3e0'); wand(7, 2, 2, 1.6, 7, 11, '#ffe9c8'); wand(-6.5, -.5, 2.5, 1.3, 6, 5, '#ffe2b4'); wand(.5, 8, -1, 7, 3.4, 7, '#fff6e8');
  wand(3.4, 3.2, 8, 3.4, 4.6, 2.4, '#ffedd2'); wand(-3, .6, 9, 1.6, 7, 1.7, '#fff0da'); wand(0, -6, 5, 8, 2.4, 1.5, '#ffd9a0'); wand(5, -2.4, 7, 2, 5, 1.3, '#dfe8ff'); wand(0, 1.5, 10, 11, 9, .5, '#fff0dc');
  const p = new THREE.PMREMGenerator(r), env = p.fromScene(s, .012).texture; p.dispose(); t.dispose(); return env;
}
let R = null, env, szene, kamera, tot = false, stein, M = {};
function los() {
  if (R || tot) return !!R;
  try {
    R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.08; R.setPixelRatio(1); R.setSize(64, 64, false); R.setScissorTest(true);
    R.domElement.addEventListener('webglcontextlost', () => { tot = true; [...ALLE].forEach(b => b.stopp()); R = null; });
    env = studio(R); szene = new THREE.Scene(); szene.environment = env; kamera = new THREE.PerspectiveCamera(27, 1, .1, 50); kamera.position.set(0, 0, 7.2);
    const l = new THREE.DirectionalLight('#fff1da', 1.7); l.position.set(-4, 6, 6); szene.add(l);
    const metall = (color, roughness, k = 1.15, o) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 1, envMapIntensity: k, envMap: env, ...o });
    M = { bronze: metall('#b8713c', .3), bronzeDunkel: metall('#6d3d1e', .42, .9), silber: metall('#dfe4ea', .19), silberMatt: metall('#9aa1aa', .4), gold: metall('#e9bd62', .2, 1.3), goldMatt: metall('#c8953a', .38, 1.1),
      platin: metall('#d5dfe9', .11, 1.25), platinMatt: metall('#8f9dad', .3), lack: new THREE.MeshPhysicalMaterial({ color: '#0a0807', roughness: .22, clearcoat: 1, clearcoatRoughness: .04, envMap: env }) };
    M.holz = new THREE.MeshPhysicalMaterial({ color: '#54180f', roughness: .32, clearcoat: 1, clearcoatRoughness: .08, envMap: env, envMapIntensity: 1.15 });
    stein = new THREE.MeshStandardMaterial({ color: '#3b352c', roughness: .55, metalness: .35, envMap: env, envMapIntensity: .75, flatShading: false });
    return true;
  } catch (e) { tot = true; R = null; return false; }
}

/* ---------- Bausteine ---------- */
const form = p => new THREE.Shape(p.map(a => a.isVector2 ? a : new V2(...a)));
const praeg = (s, mat, tief, fase = .03, z = 0, o) => { const m = new Mesh(new THREE.ExtrudeGeometry(s, { depth: tief, bevelEnabled: true, bevelThickness: fase, bevelSize: fase, bevelOffset: -fase, bevelSegments: 4, curveSegments: 40, ...o }), mat); m.position.z = z; return m; };
const drehteil = (p, mat, n = 96) => { const m = new Mesh(new THREE.LatheGeometry(p.map(a => new V2(...a)), n), mat); m.rotation.x = PI / 2; return m; };
/* Rauten-L aus dem Logo (64er-Raster) */
const L_FORM = [[24, 20], [34, 20], [34, 22], [31, 22], [31, 42], [38, 42], [40, 37], [42, 37], [41, 44], [24, 44], [24, 42], [27, 42], [27, 22], [24, 22]];
const el = (mat, gr, z, tief = .05) => { const u = gr / 24, m = praeg(form(L_FORM.map(([x, y]) => [(x - 33) * u, (32 - y) * u])), mat, tief, .012, z); return m; };
const kreisform = (n, r1, r2, ab = PI / 2) => Array.from({ length: n }, (_, i) => { const w = ab + i / n * TAU, r = i % 2 ? r2 : r1; return [Math.cos(w) * r, Math.sin(w) * r]; });
const juwel = (farbe, r, glut = .25) => { const m = new Mesh(new THREE.OctahedronGeometry(r, 0), new THREE.MeshPhysicalMaterial({ color: farbe, roughness: .06, metalness: .15, clearcoat: 1, clearcoatRoughness: .02, flatShading: true, envMap: env, envMapIntensity: 1.6, emissive: farbe, emissiveIntensity: glut })); return m; };
const schild = k => { const s = new THREE.Shape(); s.moveTo(0, 1.02 * k); s.quadraticCurveTo(.42 * k, .98 * k, .86 * k, .74 * k); s.quadraticCurveTo(.96 * k, -.28 * k, 0, -1.12 * k); s.quadraticCurveTo(-.96 * k, -.28 * k, -.86 * k, .74 * k); s.quadraticCurveTo(-.42 * k, .98 * k, 0, 1.02 * k); return s; };
const scheinBild = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, 'rgba(255,240,200,1)'); v.addColorStop(.3, 'rgba(255,205,110,.42)'); v.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
const schein = (gr, k = 1, f = '#ffffff') => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: scheinBild(), color: f, transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(gr); s.userData.licht = 1; return s; };

/* ---------- Die sieben Ränge ---------- */
const BAU = {
  /* Novize: Flusskiesel, das L ist eingemeißelt */
  0() {
    const g = new Group(), geo = new THREE.SphereGeometry(1, 128, 96), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const b = 1 + .045 * Math.sin(x * 2.1 + 1) + .04 * Math.cos(y * 2.6 - x * 1.3) + .02 * Math.sin(x * 4 + y * 3);
      uv.setXY(i, .5 + x * .5, .5 + y * .5); p.setXYZ(i, x * 1.14 * b, y * .93 * b, z * .5 * b * (1 - .16 * Math.pow(Math.max(0, 1 - Math.hypot(x, y)), 1.5))); }
    geo.computeVertexNormals();
    const N = 1024, mal = () => { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d')]; }, [fc, f] = mal(), [hc, h] = mal(), z = zufall(77);
    const v = f.createLinearGradient(0, 0, N, N); v.addColorStop(0, '#8f887b'); v.addColorStop(.5, '#716a5f'); v.addColorStop(1, '#56504a'); f.fillStyle = v; f.fillRect(0, 0, N, N); h.fillStyle = '#aaa'; h.fillRect(0, 0, N, N);
    for (let i = 0; i < 2600; i++) { const r = .8 + z() * 3.4; f.fillStyle = z() < .5 ? `rgba(30,26,22,${.1 + z() * .3})` : `rgba(225,215,196,${.07 + z() * .24})`; f.beginPath(); f.arc(z() * N, z() * N, r, 0, TAU); f.fill(); if (i % 3 === 0) { h.fillStyle = z() < .5 ? 'rgba(80,80,80,.3)' : 'rgba(220,220,220,.22)'; h.beginPath(); h.arc(z() * N, z() * N, r * 1.6, 0, TAU); h.fill(); } }
    f.lineCap = 'round'; for (const [y0, w, a] of [[.3, 16, .5], [.36, 6, .38], [.79, 9, .4]]) { f.strokeStyle = `rgba(238,228,206,${a})`; f.lineWidth = w; f.beginPath(); f.moveTo(0, N * y0); f.bezierCurveTo(N * .3, N * (y0 - .13), N * .62, N * (y0 + .12), N, N * (y0 - .08)); f.stroke(); }
    const u = N * .0165, weg = c => { c.beginPath(); L_FORM.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](N / 2 + (x - 33) * u, N / 2 + (y - 32) * u)); c.closePath(); };
    h.lineJoin = f.lineJoin = 'round'; for (let i = 7; i >= 0; i--) { h.strokeStyle = h.fillStyle = `rgb(${20 + i * 18},${20 + i * 18},${20 + i * 18})`; h.lineWidth = i * 3.4 + .1; weg(h); h.stroke(); if (!i) h.fill(); }
    weg(f); f.strokeStyle = 'rgba(24,18,12,.6)'; f.lineWidth = 11; f.stroke(); f.fillStyle = '#c99a45'; f.fill();
    const t1 = new THREE.CanvasTexture(fc), t2 = new THREE.CanvasTexture(hc); t1.colorSpace = THREE.SRGBColorSpace; t1.anisotropy = t2.anisotropy = 4;
    g.add(new Mesh(geo, new THREE.MeshPhysicalMaterial({ map: t1, bumpMap: t2, bumpScale: 5, roughness: .52, clearcoat: .45, clearcoatRoughness: .3, envMap: env, envMapIntensity: .95 }))); g.rotation.z = .06; return g;
  },
  /* Bronze: Wappenschild mit Nieten und Buckel */
  1() {
    const g = new Group(), rand = schild(1.08); rand.holes.push(schild(.86)); g.add(praeg(rand, M.bronze, .2, .055, -.1));
    g.add(praeg(schild(.88), M.bronzeDunkel, .1, .02, -.08)); const band = new Group();
    for (const s of [1, -1]) { const m = praeg(form([[0, .02], [.72 * s, .5], [.72 * s, .3], [0, -.2]].sort(() => 0)), M.bronze, .05, .018, .03); band.add(m); } band.position.y = -.42; g.add(band);
    const kiel = praeg(form([[-.05, .82], [.05, .82], [.05, -.85], [0, -.93], [-.05, -.85]]), M.bronze, .04, .018, .02); g.add(kiel);
    const b = drehteil([[.5, 0], [.5, .06], [.46, .1], [.4, .1], [.38, .07], [.3, .16], [.16, .235], [0, .26]], M.bronze); b.position.set(0, .13, .03); g.add(b);
    const nt = new THREE.SphereGeometry(.062, 20, 14); for (const [x, y] of [[0, .92], [.74, .67], [-.74, .67], [.72, .1], [-.72, .1], [.44, -.52], [-.44, -.52], [0, -.96]]) { const n = new Mesh(nt, M.gold); n.position.set(x, y, .12); n.scale.z = .7; g.add(n); }
    const l = el(M.gold, .5, 0, .03); l.position.set(0, .13, .285); l.scale.set(.66, .66, 1); g.add(l); g.position.y = .04; return g;
  },
  /* Silber: geschliffener Stern mit kleinem Schild */
  2() {
    const g = new Group(); const stern = (n, r1, r2, h, mat, ab) => { const p = kreisform(n * 2, r1, r2, ab), v = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; v.push(0, 0, h, ...a, 0, ...b, 0, 0, 0, -h, ...b, 0, ...a, 0); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); return new Mesh(geo, mat); };
    g.add(stern(8, 1.02, .62, .2, M.silberMatt, PI / 2 + PI / 8)); g.add(stern(8, 1.3, .52, .34, M.silber, PI / 2));
    const ring = new Mesh(new THREE.TorusGeometry(.78, .035, 16, 96), M.silber); ring.position.z = .1; g.add(ring);
    const s = new Group(), rand = schild(.56); rand.holes.push(schild(.46)); s.add(praeg(rand, M.silber, .1, .03, .2)); s.add(praeg(schild(.47), M.lack, .06, .02, .2)); s.add(el(M.silber, .44, .29, .025)); s.position.set(0, .02, .05); g.add(s);
    const k = new THREE.SphereGeometry(.05, 16, 12); for (let i = 0; i < 8; i++) { const w = PI / 2 + i / 8 * TAU, m = new Mesh(k, M.silber); m.position.set(Math.cos(w) * 1.3, Math.sin(w) * 1.3, 0); g.add(m); } g.scale.setScalar(.92); return g;
  },
  /* Gold: Medaille im Lorbeerkranz */
  3() {
    const g = new Group(); g.add(drehteil([[0, -.12], [.72, -.12], [.8, -.07], [.82, 0], [.8, .09], [.75, .12], [.7, .11], [.67, .05], [.62, .035], [0, .035]], M.gold)); g.add(drehteil([[.6, .03], [.6, .06], [.575, .07], [.55, .06], [.55, .03]], M.goldMatt));
    const pl = new THREE.SphereGeometry(.028, 12, 8), iP = new THREE.InstancedMesh(pl, M.gold, 48), mx = new THREE.Matrix4(); for (let i = 0; i < 48; i++) { const w = i / 48 * TAU; iP.setMatrixAt(i, mx.makeTranslation(Math.cos(w) * .645, Math.sin(w) * .645, .05)); } g.add(iP); g.add(el(M.gold, .74, .04, .06));
    const b = new THREE.Shape(); b.moveTo(0, 0); b.quadraticCurveTo(.13, .16, 0, .43); b.quadraticCurveTo(-.13, .16, 0, 0); const blatt = new THREE.ExtrudeGeometry(b, { depth: .012, bevelEnabled: true, bevelThickness: .03, bevelSize: .022, bevelSegments: 4, curveSegments: 12 });
    { const p = blatt.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setZ(i, p.getZ(i) + .35 * y * y - Math.abs(x) * .35); } blatt.computeVertexNormals(); }
    const orte = []; for (const s of [1, -1]) for (let i = 0; i < 10; i++) { const w = -PI / 2 + s * (.2 + i * .252), gr = .8 + .25 * Math.sin((i + 1) / 11 * PI); for (const a of [-1, 1]) orte.push([Math.cos(w) * (1.02 + a * .035), Math.sin(w) * (1.02 + a * .035), .02 + (a > 0 ? 0 : .05), w - PI / 2 + s * PI / 2 - s * (a > 0 ? .62 : -.3) + (s > 0 ? 0 : 0), gr * (a > 0 ? 1 : .82)]); }
    const im = new THREE.InstancedMesh(blatt, M.gold, orte.length), q = new Q(); orte.forEach(([x, y, z, w, k], i) => im.setMatrixAt(i, mx.compose(new V(x, y, z), q.setFromAxisAngle(new V(0, 0, 1), w), new V(k, k, k)))); im.frustumCulled = false; g.add(im);
    for (const s of [1, -1]) { const k = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => { const w = -PI / 2 + s * (.02 + i * .2); return new V(Math.cos(w) * 1.02, Math.sin(w) * 1.02, 0); })); g.add(new Mesh(new THREE.TubeGeometry(k, 60, .024, 10), M.goldMatt)); }
    for (const s of [1, -1]) { const m = new Mesh(new THREE.TorusGeometry(.13, .04, 12, 30), M.gold); m.position.set(.13 * s, -1.06, .06); m.rotation.z = .4 * s; m.scale.y = .7; g.add(m); } const kn = new Mesh(new THREE.SphereGeometry(.075, 20, 14), M.gold); kn.position.set(0, -1.05, .1); g.add(kn);
    g.scale.setScalar(.95); g.position.y = -.02; const h = new Group(); h.add(g); return h;
  },
  /* Platin: Sechskant mit umlaufendem Ring */
  4() {
    const g = new Group(), sechs = (r, ab = 0) => form(Array.from({ length: 6 }, (_, i) => [Math.cos(ab + i / 6 * TAU) * r, Math.sin(ab + i / 6 * TAU) * r]));
    g.add(praeg(sechs(.98, PI / 6), M.platin, .2, .13, -.1, { bevelSegments: 1 })); const r = sechs(.74, PI / 6); r.holes.push(sechs(.62, PI / 6)); g.add(praeg(r, M.platin, .06, .025, .225)); g.add(praeg(sechs(.64, PI / 6), M.lack, .02, .01, .225)); g.add(el(M.platin, .72, .25, .05));
    const kn = new THREE.SphereGeometry(.05, 16, 12); for (let i = 0; i < 6; i++) { const w = PI / 6 + i / 6 * TAU, m = new Mesh(kn, M.platin); m.position.set(Math.cos(w) * .82, Math.sin(w) * .82, .22); g.add(m); }
    const bahn = new Group(), ring = new Mesh(new THREE.TorusGeometry(1.3, .042, 20, 160), M.platin); ring.scale.z = 1.7; bahn.add(ring); const perle = []; for (let i = 0; i < 3; i++) { const p = i ? juwel('#9fc4ff', .075, .3) : juwel('#cfe2ff', .11, .4); bahn.add(p); perle.push(p); }
    bahn.rotation.set(1.24, .34, 0); g.add(bahn); g.userData.takt = t => { perle.forEach((p, i) => { const w = t * .7 + i / 3 * TAU; p.position.set(Math.cos(w) * 1.3, Math.sin(w) * 1.3, 0); p.rotation.y = t * 1.6; }); bahn.rotation.z = Math.sin(t * .4) * .12; }; g.userData.takt(0); g.scale.setScalar(.95); return g;
  },
  /* Diamant: Brillantschliff. Der Strahl wird im Stein wirklich verfolgt (Ebenen des Schliffs, vier Spiegelungen, leichte Farbzerlegung) */
  5() {
    const E = [new THREE.Vector4(0, 1, 0, .36)], g = new Group(), fam = (grad, d, ab, oben) => { const a = grad * PI / 180; for (let i = 0; i < 8; i++) { const w = (i + ab) * PI / 4; E.push(new THREE.Vector4(Math.cos(w) * Math.sin(a), oben * Math.cos(a), Math.sin(w) * Math.sin(a), d)); } };
    fam(34.5, .583, 0, 1); fam(22, .522, .5, 1); fam(41, .68, .5, 1); fam(40.8, .655, 0, -1); fam(42.6, .688, .5, -1);
    const mat = new THREE.ShaderMaterial({ transparent: true, uniforms: { E: { value: E }, auge: { value: new V() }, dreh: { value: new THREE.Matrix3() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec4 E[41]; uniform vec3 auge; uniform mat3 dreh; varying vec3 vP;
float wand(vec3 d, vec3 o, float a, float b){ return smoothstep(a, b, dot(d, normalize(o))); }
vec3 raum(vec3 d){ d = normalize(dreh * d); vec3 c = vec3(.03, .036, .05) + vec3(.05, .07, .11) * smoothstep(-.6, 1., d.y);
  c += vec3(3.4, 3.3, 3.1) * wand(d, vec3(-.62, .6, .5), .80, .92); c += vec3(4.6, 4.5, 4.4) * wand(d, vec3(.74, .4, .54), .935, .975); c += vec3(2.4, 2.6, 3.) * wand(d, vec3(.1, .96, -.2), .84, .95);
  c += vec3(1.5, 1.9, 2.8) * wand(d, vec3(-.86, -.05, -.5), .9, .97); c += vec3(2.2, 2., 1.7) * wand(d, vec3(.28, -.42, .86), .95, .985); c += vec3(1.4, 1.5, 1.9) * wand(d, vec3(.7, .1, -.7), .9, .97); c += vec3(2.6) * wand(d, vec3(-.2, .25, .95), .965, .99); return c; }
void main(){ vec3 r = normalize(vP - auge), n = vec3(0.); float tn = -1e4, tf = 1e4;
  for (int i = 0; i < 41; i++) { float nd = dot(E[i].xyz, r), t = (E[i].w - dot(E[i].xyz, auge)) / nd; if (nd < 0.) { if (t > tn) { tn = t; n = E[i].xyz; } } else tf = min(tf, t); }
  float dick = tf - tn, a = clamp(dick / max(fwidth(dick), 1e-4) + .5, 0., 1.); if (a <= 0.) discard;
  vec3 p = auge + r * tn; float F = .17 + .83 * pow(1. - max(0., -dot(n, r)), 5.); vec3 c = F * raum(reflect(r, n)), d = refract(r, n, 1. / 2.42); float w = 1. - F;
  for (int k = 0; k < 4; k++) { float t = 1e4; vec3 m = vec3(0.); for (int i = 0; i < 41; i++) { float nd = dot(E[i].xyz, d); if (nd > 1e-4) { float s = (E[i].w - dot(E[i].xyz, p)) / nd; if (s < t) { t = s; m = E[i].xyz; } } }
    p += d * max(t, 0.); vec3 g = refract(d, -m, 2.42); float raus = 0.;
    if (dot(g, g) > .1) { raus = 1. - (.17 + .83 * pow(1. - max(0., dot(g, m)), 5.)); vec3 x = refract(d, -m, 2.36), b = refract(d, -m, 2.5); vec3 q = raum(g); c += w * raus * vec3(dot(x, x) > .1 ? raum(x).r : q.r, q.g, dot(b, b) > .1 ? raum(b).b : q.b) * vec3(.93, .98, 1.06); }
    w *= 1. - raus; d = reflect(d, m); }
  c += w * vec3(.16, .2, .28); gl_FragColor = vec4(c, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    const prof = [[0, .5], [.62, .5], [1.2, .06], [1.2, -.06], [0, -1.02]].map(a => new V2(...a)), kern = new Mesh(new THREE.LatheGeometry(prof, 24), mat); kern.userData.hell = 1; g.add(kern);
    const sil = new Mesh(new THREE.LatheGeometry([[0, .36], [.53, .36], [1.0, .01], [0, -.87]].map(a => new V2(...a)), 8).toNonIndexed(), stein); sil.geometry.computeVertexNormals(); sil.userData.dunkel = 1; g.add(sil);
    const inv = new THREE.Matrix4(); kern.onBeforeRender = (r, s, k) => { inv.copy(kern.matrixWorld).invert(); mat.uniforms.auge.value.copy(k.position).applyMatrix4(inv); mat.uniforms.dreh.value.setFromMatrix4(kern.matrixWorld); mat.uniformsNeedUpdate = true; };
    g.rotation.x = .42; g.position.y = .26; g.scale.setScalar(1.28); const h = new Group(); h.add(g); h.userData.frei = 1; return h;
  },
  /* Legende: Krone mit schwebenden Steinen */
  6() {
    const g = new Group(), N = 300, zack = w => { const k = Math.abs(Math.cos(w * 2.5)); return .06 + .78 * Math.pow(k, 2.6) + .1 * Math.pow(Math.abs(Math.sin(w * 2.5)), 8); }, pos = [], idx = [];
    const reihe = [[0, 0], [0, .25], [0, .5], [0, .75], [0, .96], [.25, 1], [.75, 1], [1, .96], [1, .5], [1, 0]], nR = reihe.length, r0 = .9, dick = .07;
    for (let i = 0; i <= N; i++) { const w = i / N * TAU + PI / 2, oben = zack(w - PI / 2); for (const [d, h] of reihe) { const y = -.42 + h * (oben + .42), r = r0 + .16 * weich((y + .42) / 1.3) - d * dick; pos.push(Math.cos(w) * r, y, Math.sin(w) * r); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < nR - 1; j++) { const a = i * nR + j, b = a + nR; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const mg = M.gold.clone(); mg.side = THREE.DoubleSide; g.add(new Mesh(geo, mg));
    for (const [y, r, d] of [[-.42, .905, .06], [-.1, .915, .04]]) { const t = new Mesh(new THREE.TorusGeometry(r, d, 16, 120), M.gold); t.rotation.x = PI / 2; t.position.y = y; g.add(t); }
    const samt = new Mesh(new THREE.SphereGeometry(.84, 48, 24, 0, TAU, 0, PI / 2), new THREE.MeshPhysicalMaterial({ color: '#5a0f1f', roughness: .85, sheen: 1, sheenRoughness: .35, sheenColor: new THREE.Color('#ff8fa0'), envMap: env, envMapIntensity: .6 })); samt.scale.y = .72; samt.position.y = -.36; g.add(samt);
    const F = ['#d4324c', '#2f7fe0', '#1fae70', '#e8a02c', '#9a5be0'], ku = new THREE.SphereGeometry(.085, 24, 16);
    for (let i = 0; i < 5; i++) { const w = PI / 2 + i / 5 * TAU; const k = new Mesh(ku, M.gold); k.position.set(Math.cos(w) * 1.07, .87, Math.sin(w) * 1.07); g.add(k); const s = juwel(F[i], .12, .35); s.scale.set(.85, 1.15, .6); s.position.set(Math.cos(w) * .99, .3, Math.sin(w) * .99); s.lookAt(0, .3, 0); g.add(s); }
    for (let i = 0; i < 10; i++) { const w = PI / 2 + i / 10 * TAU, s = juwel(F[(i * 2) % 5], .085, .3); s.scale.set(1.25, .9, .6); s.position.set(Math.cos(w) * .94, -.26, Math.sin(w) * .94); s.lookAt(0, -.26, 0); g.add(s); }
    const frei = []; for (let i = 0; i < 5; i++) { const s = juwel(F[(i + 1) % 5], i ? .1 : .17, .55); s.scale.y = 1.4; g.add(s); frei.push(s); }
    const l1 = schein(1.7, .5), l2 = schein(3.1, .26, '#ffc860'); l1.position.set(0, .8, -.1); l2.position.set(0, .3, -1.2); g.add(l1, l2);
    g.userData.takt = t => { frei.forEach((s, i) => { if (!i) s.position.set(0, 1.12 + .06 * Math.sin(t * 1.3), 0); else { const w = t * .55 + i / 4 * TAU; s.position.set(Math.cos(w) * .56, 1.02 + .08 * Math.sin(t * 1.7 + i * 2), Math.sin(w) * .56); } s.rotation.y = t * (1 + i * .15); }); l1.material.opacity = .42 + .1 * Math.sin(t * 1.9); }; g.userData.takt(0);
    g.position.y = -.28; g.rotation.x = .3; g.scale.setScalar(.98); const h = new Group(); h.add(g); h.userData.takt = g.userData.takt; h.userData.frei = 1; return h;
  },
  /* Glut: Kohlestück mit Flamme (Tages-Serie) */
  glut() {
    const g = new Group(), geo = new THREE.IcosahedronGeometry(.62, 5), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), b = 1 + .14 * Math.sin(x * 5.1 + z * 2) * Math.cos(y * 4.3) + .07 * Math.sin(z * 9 + y * 6); p.setXYZ(i, x * b * 1.25, y * b * .62, z * b); } geo.computeVertexNormals();
    const rc = document.createElement('canvas'); rc.width = rc.height = 256; const rg = rc.getContext('2d'), z = zufall(31); rg.fillStyle = '#120500'; rg.fillRect(0, 0, 256, 256); rg.lineCap = 'round'; for (let i = 0; i < 34; i++) { let x = z() * 256, y = z() * 256; for (const [w, f] of [[9, 'rgba(190,40,0,.35)'], [3, 'rgba(255,150,30,.95)']]) { rg.strokeStyle = f; rg.lineWidth = w; rg.beginPath(); rg.moveTo(x, y); for (let k = 0; k < 5; k++) rg.lineTo(x + Math.sin(i * 7 + k * 2.1) * 14 * k, y + Math.cos(i * 5 + k * 1.7) * 12 * k); rg.stroke(); } }
    const risse = new THREE.CanvasTexture(rc); risse.colorSpace = THREE.SRGBColorSpace; const kohle = new THREE.MeshStandardMaterial({ color: '#1c1714', roughness: .5, metalness: .3, flatShading: true, envMap: env, envMapIntensity: 1, emissive: '#ffffff', emissiveMap: risse, emissiveIntensity: .9 }); const k = new Mesh(geo, kohle); k.position.y = -.68; g.add(k);
    const tropfen = [[0, 0], [.2, .05], [.36, .2], [.42, .42], [.36, .7], [.22, 1.02], [.1, 1.3], [0, 1.52]].map(a => new V2(...a)), kurve = new THREE.SplineCurve ? new THREE.SplineCurve(tropfen).getPoints(40).map(v => new V2(Math.max(0, v.x), v.y)) : tropfen;
    const fl = [], feuer = (f, kr, gr, z) => { const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, f: { value: new THREE.Color(f) }, k: { value: kr } },
      vertexShader: 'uniform float t; varying float h; varying vec3 n, v; void main(){ vec3 p = position; h = clamp(p.y / 1.52, 0., 1.); p.x += sin(t * 4.2 + p.y * 4.) * .13 * h * h; p.z += cos(t * 3.4 + p.y * 3.) * .08 * h; vec4 m = modelViewMatrix * vec4(p, 1.); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform vec3 f; uniform float k; varying float h; varying vec3 n, v; void main(){ float r = pow(max(0., dot(normalize(n), normalize(v))), 1.4); gl_FragColor = vec4(f * k * r * (1.15 - .75 * h) * smoothstep(0., .1, h + .04), 1.);\n#include <colorspace_fragment>\n}' });
      const m = new Mesh(new THREE.LatheGeometry(kurve, 40), mat); m.scale.set(gr, gr * z, gr); m.position.y = -.62; m.userData.licht = 1; g.add(m); fl.push(mat); };
    feuer('#c43206', 1, 1.42, .98); feuer('#ff8a12', .95, 1.05, .95); feuer('#ffe08a', 1, .62, .9); const s = schein(2.9, .34, '#ff9a30'); s.position.set(0, -.05, -.6); g.add(s);
    g.userData.takt = t => { fl.forEach((m, i) => { m.uniforms.t.value = t + i * .7; }); kohle.emissiveIntensity = 1 + .35 * Math.sin(t * 2.3); s.material.opacity = .3 + .06 * Math.sin(t * 5); }; g.userData.takt(0); g.position.y = .08; const h = new Group(); h.add(g); h.userData.takt = g.userData.takt; return h;
  },
  /* Truhe: schwarzer Lack mit Messingbändern; auf = 0…1 öffnet den Deckel */
  truhe() {
    const g = new Group(), kasten = new Mesh(new THREE.RoundedBoxGeometry(2, .86, 1.24, 5, .07), M.holz); kasten.position.y = -.42; g.add(kasten);
    const bogen = (r, t, mat) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, PI, false); s.lineTo(-r, -.02); s.lineTo(r, -.02); const m = new Mesh(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: .03, bevelSize: .025, bevelOffset: -.025, bevelSegments: 3, curveSegments: 32 }), mat); m.rotation.y = PI / 2; m.position.x = -t / 2; return m; };
    const deckel = new Group(); deckel.position.set(0, .03, -.62); g.add(deckel); const d = new Group(); d.position.z = .62; deckel.add(d); const w = bogen(.62, 1.94, M.holz); w.scale.y = .78; d.add(w);
    for (const x of [-.72, 0, .72]) { const b = bogen(.655, .17, M.gold); b.scale.y = .8; b.position.x += x; d.add(b); const k = new Mesh(new THREE.RoundedBoxGeometry(.2, .9, 1.31, 3, .03), M.gold); k.position.set(x, -.42, 0); g.add(k); }
    for (const y of [-.02, -.82]) { const r = new Mesh(new THREE.RoundedBoxGeometry(2.07, .09, 1.31, 3, .03), M.gold); r.position.y = y; g.add(r); } const rd = new Mesh(new THREE.RoundedBoxGeometry(2.07, .09, 1.31, 3, .03), M.gold); rd.position.y = .03; d.add(rd);
    const schloss = new Mesh(new THREE.RoundedBoxGeometry(.36, .4, .1, 4, .04), M.gold); schloss.position.set(0, -.1, .7); g.add(schloss); const l = el(M.lack, .24, .76, .02); l.position.y = -.1; g.add(l);
    const mz = new THREE.CylinderGeometry(.15, .15, .045, 28), z = zufall(5), im = new THREE.InstancedMesh(mz, M.gold, 70), mx = new THREE.Matrix4(), q = new Q(), e = new THREE.Euler(); for (let i = 0; i < 70; i++) { const x = (z() - .5) * 1.6, t = (z() - .5) * .9; im.setMatrixAt(i, mx.compose(new V(x, -.02 + .2 * (1 - x * x) * (1 - t * t) + z() * .06, t), q.setFromEuler(e.set((z() - .5) * 1.3, z() * 3, (z() - .5) * 1.3)), new V(1, 1, 1))); } im.visible = false; g.add(im);
    const s = schein(2.7, 0, '#ffd27a'); s.position.set(0, .3, .1); g.add(s); g.userData.auf = a => { deckel.rotation.x = -1.95 * feder(a) * (a > 0 ? 1 : 0); im.visible = a > .02; s.material.opacity = .62 * weich(a); s.visible = a > .02; }; g.userData.auf(0);
    g.rotation.x = .3; g.scale.setScalar(1.12); g.position.y = -.08; const h = new Group(); h.add(g); h.userData.auf = g.userData.auf; h.userData.schraeg = -.42; return h;
  }
};
const MOD = {};
const modell = k => { if (MOD[k]) return MOD[k]; const m = BAU[k](); m.visible = false; szene.add(m); const hell = new Map(); m.traverse(o => { if (o.isMesh) hell.set(o, o.material); });
  m.userData.ton = d => { if (m.userData.dunkelJetzt === d) return; m.userData.dunkelJetzt = d; m.traverse(o => { if (o.userData.licht) o.visible = !d; if (o.userData.hell) o.visible = !d; if (o.userData.dunkel) o.visible = !!d; if (hell.has(o) && !o.userData.hell && !o.userData.licht) o.material = d ? stein : hell.get(o); }); }; m.userData.ton(false); return MOD[k] = m; };

/* ---------- Funkeln (2D, über dem fertigen Bild) ---------- */
let funke; const stern2d = () => { if (funke) return funke; funke = document.createElement('canvas'); funke.width = funke.height = 96; const g = funke.getContext('2d'); g.translate(48, 48); const v = g.createRadialGradient(0, 0, 0, 0, 0, 20); v.addColorStop(0, 'rgba(255,252,240,1)'); v.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,248,226,.95)'; for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, -46); g.quadraticCurveTo(2, -4, 9, 0); g.lineTo(-9, 0); g.quadraticCurveTo(-2, -4, 0, -46); g.fill(); } return funke; };

/* ---------- Bühnen und Antrieb ---------- */
const ALLE = new Set(); let bild = 0, letzt = 0, takt = 0, guete = 2, lahm = 0;
const lauf = t => { bild = 0; if (document.hidden || !R) return; const roh = (t - letzt) / 1000; letzt = t; takt++;
  if (roh > .034 && roh < .5) { if (++lahm > 45 && guete > 1) { guete = Math.max(1, guete - .5); lahm = 0; ALLE.forEach(b => b.mass()); } } else lahm = Math.max(0, lahm - 1);
  let n = 0, i = 0; ALLE.forEach(b => { i++; if (!b.sicht) return; n++; b.auf += Math.min(.05, roh); if (b.ruhig && (takt + i) % 2) return; const d = b.auf; b.auf = 0; b.schritt(d); }); if (n) bild = requestAnimationFrame(lauf); };
const an = () => { if (!bild && !RUHE && R && !document.hidden) { letzt = performance.now(); bild = requestAnimationFrame(lauf); } };
document.addEventListener('visibilitychange', an);
const io = new IntersectionObserver(es => es.forEach(e => { const b = e.target.__rang; if (b) { b.sicht = e.isIntersecting; if (b.sicht) { if (RUHE) b.schritt(0); an(); } } }), { rootMargin: '60px' });
const ro = new ResizeObserver(es => es.forEach(e => { const b = e.target.__rang; if (b) { b.mass(); if (!bild) b.schritt(0); } }));

export function rang(buehne, was, o = {}) {
  if (!buehne || !los()) return null; if (buehne.__rang) buehne.__rang.stopp();
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.setAttribute('aria-hidden', 'true'); cv.className = 'rang-cv';
  let zeit = (typeof was === 'number' ? was : 3) * 1.7, dreh = 0, tempo = 0, fass = null, bx = 0, by = 0, zx = 0, zy = 0, dunkel = !!o.dunkel, offen = o.auf || 0, zielAuf = offen, tausch = null, gl = [], naechst = 1, W = 0, H = 0, splitter = null, ende = false;
  const b = { sicht: false, auf: 0, ruhig: !!o.ruhig, mass() { const k = Math.min(devicePixelRatio || 1, guete); W = Math.max(1, Math.round(buehne.clientWidth * k)); H = Math.max(1, Math.round(buehne.clientHeight * k)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const s = R.getSize(new V2()); if (W > s.x || H > s.y) R.setSize(Math.max(W, s.x), Math.max(H, s.y), false); },
    schritt(dt) { if (ende || !R || W < 4 || H < 4) return; zeit += dt; let k = was, gr = 1, extra = 0, zit = 0, licht = 0;
      if (tausch) { const T = tausch; T.t += dt; const a = T.t / .95; if (T.t < .95) { zit = a * a; extra = a * a * a * 9; gr = 1 - .1 * a + .04 * Math.sin(T.t * 60) * a; licht = a * a; }
        else { if (!T.los) { T.los = 1; was = T.nach; dunkel = false; T.knall && T.knall(); } k = was; const c = (T.t - .95) / 1.1; gr = .15 + .85 * feder(c); extra = (1 - Math.pow(1 - klemm(c), 3) - 1) * TAU * 2; licht = Math.max(0, 1 - c * 1.1); if (c > 1.4) tausch = null; } }
      if (fass) tempo *= .8; else { dreh += tempo * dt; tempo *= Math.exp(-dt * 1.5); if (Math.abs(tempo) < 2.2) { const heim = Math.round(dreh / TAU) * TAU; tempo += (heim - dreh) * dt * 5; tempo *= Math.exp(-dt * 1.9); } }
      bx += (zx - bx) * Math.min(1, dt * 6); by += (zy - by) * Math.min(1, dt * 6); const m = modell(k), u = m.userData; u.ton(dunkel); if (u.takt && !dunkel) u.takt(zeit); if (u.auf) { offen += (zielAuf - offen) * Math.min(1, dt * 3.2); if (Math.abs(zielAuf - offen) < .003) offen = zielAuf; u.auf(offen); }
      const frei = u.frei && !dunkel ? zeit * .32 : (u.schraeg || 0) + .42 * Math.sin(zeit * .8); m.rotation.set(.05 * Math.sin(zeit * .63) + by * .32 + (Math.random() - .5) * .16 * zit, frei + dreh + bx * .45 + extra, .03 * Math.sin(zeit * .5) + (Math.random() - .5) * .12 * zit); m.position.y = .055 * Math.sin(zeit * 1.15); m.scale.setScalar(gr);
      kamera.aspect = W / H; kamera.fov = 27 * (kamera.aspect < 1 ? 1 / kamera.aspect : 1); kamera.updateProjectionMatrix(); const s = R.getSize(new V2()); R.setViewport(0, s.y - H, W, H); R.setScissor(0, s.y - H, W, H); m.visible = true;
      if (splitter) splitter.takt(dt); R.render(szene, kamera); m.visible = false; if (splitter && splitter.aus) { szene.remove(splitter); splitter.dispose(); splitter = null; } else if (splitter) splitter.visible = false;
      g.clearRect(0, 0, W, H); g.drawImage(R.domElement, 0, 0, W, H, 0, 0, W, H);
      g.globalCompositeOperation = 'lighter'; const st = stern2d(), kurz = Math.min(W, H); if (licht > 0) { g.globalAlpha = licht; const r = kurz * (1.1 + licht); g.drawImage(st, 20, 20, 56, 56, W / 2 - r / 2, H / 2 - r / 2, r, r); }
      if (!dunkel && typeof k === 'number' && k > 0 && !RUHE) { if ((naechst -= dt) <= 0 && gl.length < 3) { const w = Math.random() * TAU, r = kurz * (.12 + Math.random() * .22); gl.push({ x: W / 2 + Math.cos(w) * r, y: H / 2 + Math.sin(w) * r * .9, t: 0, g: kurz * (.07 + Math.random() * .08) }); naechst = (k > 4 ? .35 : .9) + Math.random() * 1.2; }
        gl = gl.filter(f => (f.t += dt / .8) < 1); for (const f of gl) { const a = Math.sin(f.t * PI), r = f.g * (.5 + a * .7); g.globalAlpha = a * .95; g.setTransform(Math.cos(f.t * .8) * r / 48, Math.sin(f.t * .8) * r / 48, -Math.sin(f.t * .8) * r / 48, Math.cos(f.t * .8) * r / 48, f.x, f.y); g.drawImage(st, -48, -48); } g.setTransform(1, 0, 0, 1, 0, 0); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; },
    setze(neu, n = {}) { was = neu; if ('dunkel' in n) dunkel = !!n.dunkel; if ('auf' in n) zielAuf = n.auf; if (RUHE) { offen = zielAuf; b.schritt(0); } else an(); },
    /* Aufstieg: die alte Medaille bebt, zerspringt, und die neue dreht sich aus dem Licht */
    wechsel(nach, n = {}) { if (RUHE) { was = nach; b.schritt(0); n.knall && n.knall(); return; } const alt = was; tausch = { t: 0, nach, knall() { bruch([M.goldMatt, M.bronze, M.silber, M.gold, M.platin, M.platin, M.gold][alt] || M.gold); n.knall && n.knall(); } }; an(); },
    dreh(v = 9) { tempo += v; an(); }, stopp() { if (ende) return; ende = true; io.unobserve(buehne); ro.unobserve(buehne); ALLE.delete(b); if (splitter) { szene.remove(splitter); splitter = null; } cv.remove(); buehne.classList.remove('lebt'); delete buehne.__rang; } };
  const bruch = mat => { const n = 46, geo = new THREE.TetrahedronGeometry(.17, 0), im = new THREE.InstancedMesh(geo, mat, n), T = [], mx = new THREE.Matrix4(), q = new Q(), e = new THREE.Euler(); for (let i = 0; i < n; i++) { const w = Math.random() * TAU, v = 1.6 + Math.random() * 3.6; T.push({ p: new V(Math.cos(w) * .5, Math.sin(w) * .5, .2), v: new V(Math.cos(w) * v, Math.sin(w) * v + 1.2, 1 + Math.random() * 2), r: Math.random() * 9, g: .4 + Math.random() }); }
    let t = 0; im.frustumCulled = false; im.takt = dt => { t += dt; im.visible = true; T.forEach((s, i) => { s.p.addScaledVector(s.v, dt); s.v.y -= 6 * dt; const k = s.g * klemm(1.5 - t); im.setMatrixAt(i, mx.compose(s.p, q.setFromEuler(e.set(s.r + t * 7, t * 5 + i, t * 3)), new V(k, k * .5, k))); }); im.instanceMatrix.needsUpdate = true; if (t > 1.5) im.aus = true; }; szene.add(im); splitter = im; };
  if (o.gross && !RUHE) { buehne.style.touchAction = 'pan-y'; let lx = 0, lt = 0;
    buehne.addEventListener('pointerdown', e => { if (ende) return; fass = e.pointerId; lx = e.clientX; lt = e.timeStamp; try { buehne.setPointerCapture(e.pointerId); } catch (x) {} });
    buehne.addEventListener('pointermove', e => { if (e.pointerId !== fass) return; const d = (e.clientX - lx) * .012; dreh += d; tempo = klemm(d / Math.max(.008, (e.timeStamp - lt) / 1000), -16, 16); lx = e.clientX; lt = e.timeStamp; });
    for (const n of ['pointerup', 'pointercancel']) buehne.addEventListener(n, () => { fass = null; }); buehne.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') b.dreh(-9); else if (e.key === 'ArrowRight') b.dreh(9); }); }
  if (!RUHE) { buehne.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = buehne.getBoundingClientRect(); zx = klemm((e.clientX - r.left) / r.width * 2 - 1, -1); zy = klemm((e.clientY - r.top) / r.height * 2 - 1, -1); }); buehne.addEventListener('pointerleave', () => { zx = zy = 0; }); if (!o.gross) buehne.addEventListener('pointerenter', () => { if (!dunkel) b.dreh(5); }); }
  try { buehne.appendChild(cv); b.mass(); b.schritt(0); } catch (e) { console.warn('3D-Medaille nicht verfügbar', e); cv.remove(); return null; }
  buehne.__rang = b; ALLE.add(b); buehne.classList.add('lebt'); io.observe(buehne); ro.observe(buehne); return b;
}
export const bereit = () => los();
