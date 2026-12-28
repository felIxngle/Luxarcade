/* Lux Estate – 3D-Szene: Brett, Felder, Figuren, Würfel, Gebäude, Licht und Animationen (Three.js). */
import * as THREE from '../vendor/three-lux.js';
import { OrbitControls, RoomEnvironment, RoundedBoxGeometry } from '../vendor/three-lux.js';
import { BOARD, COLORS, fmt, edition } from './rules.js';
import { buildToken, materials } from './tokens.js';

const RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
const S = 20, C = 2.6, W = (S - 2 * C) / 9, H0 = 0.3; /* Brettgröße, Eckfeld, Feldbreite, Oberkante */
const GOLD = '#d6ad55', CHAMP = '#f4d58a';
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, easeOut = t => 1 - Math.pow(1 - t, 3), clamp01 = t => t < 0 ? 0 : t > 1 ? 1 : t;
const bounce = t => t < 0.55 ? (t / 0.55) * (t / 0.55) : t < 0.82 ? 1 - Math.sin((t - 0.55) / 0.27 * Math.PI) * 0.16 : 1 - Math.sin((t - 0.82) / 0.18 * Math.PI) * 0.04; /* fällt, prallt zweimal nach */
const back = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); /* wächst mit kleinem Überschwung */

/* Feldmitte und Ausrichtung (side 0 = unten/vorn, gegen den Uhrzeigersinn wie auf einem echten Brett) */
function tileGeo(i) {
  const side = Math.floor(i / 10), k = i % 10, h = S / 2, cc = C / 2;
  let x, z, w = k ? W : C;
  if (side === 0) { x = k ? h - C - (k - 0.5) * W : h - cc; z = h - cc; }
  else if (side === 1) { x = -h + cc; z = k ? h - C - (k - 0.5) * W : h - cc; }
  else if (side === 2) { x = k ? -h + C + (k - 0.5) * W : -h + cc; z = -h + cc; }
  else { x = h - cc; z = k ? -h + C + (k - 0.5) * W : -h + cc; }
  return { x, z, side, corner: !k, w };
}
const OUT = [[0, 1], [-1, 0], [0, -1], [1, 0]]; /* Richtung nach außen je Seite */

/* ---------- Texturen ---------- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function marble(n, base, vein, seed) {
  const c = canvas(n, n), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, n, n);
  let r = seed || 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 26; k++) {
    g.beginPath(); let x = rnd() * n, y = rnd() * n, a = rnd() * Math.PI * 2;
    g.moveTo(x, y);
    for (let s = 0; s < 40; s++) { a += (rnd() - 0.5) * 0.7; x += Math.cos(a) * n / 40; y += Math.sin(a) * n / 40; g.lineTo(x, y); }
    g.strokeStyle = vein; g.globalAlpha = 0.05 + rnd() * 0.16; g.lineWidth = 0.6 + rnd() * (n / 600); g.stroke();
  }
  g.globalAlpha = 1;
  return c;
}
function tex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/* Symbole für Sonderfelder, gezeichnet in einer Box der Größe s */
function icon(g, type, s, col) {
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * 0.06; g.lineCap = 'round'; g.lineJoin = 'round';
  const q = s / 2;
  switch (type) {
    case 'jet': g.beginPath(); g.moveTo(-q * 0.9, q * 0.1); g.lineTo(q * 0.9, -q * 0.05); g.lineTo(q * 0.95, q * 0.12); g.lineTo(-q * 0.8, q * 0.32); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-q * 0.1, q * 0.15); g.lineTo(-q * 0.45, q * 0.75); g.lineTo(-q * 0.25, q * 0.75); g.lineTo(q * 0.25, q * 0.15); g.fill();
      g.beginPath(); g.moveTo(0, q * 0.05); g.lineTo(-q * 0.35, -q * 0.5); g.lineTo(-q * 0.18, -q * 0.5); g.lineTo(q * 0.3, q * 0.02); g.fill(); break;
    case 'util': g.beginPath(); g.moveTo(q * 0.15, -q); g.lineTo(-q * 0.45, q * 0.1); g.lineTo(0, q * 0.1); g.lineTo(-q * 0.15, q); g.lineTo(q * 0.45, -q * 0.15); g.lineTo(0, -q * 0.15); g.closePath(); g.fill(); break;
    case 'tax': g.beginPath(); g.arc(0, 0, q * 0.8, 0, Math.PI * 2); g.stroke(); g.font = `700 ${s * 0.7}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('%', 0, q * 0.05); break;
    case 'fortune': g.font = `700 ${s * 1.05}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, q * 0.1); break;
    case 'vault': g.strokeRect(-q * 0.8, -q * 0.6, q * 1.6, q * 1.3); g.beginPath(); g.arc(0, q * 0.05, q * 0.38, 0, Math.PI * 2); g.stroke();
      for (let a = 0; a < 4; a++) { g.beginPath(); g.moveTo(Math.cos(a * Math.PI / 2) * q * 0.12, q * 0.05 + Math.sin(a * Math.PI / 2) * q * 0.12); g.lineTo(Math.cos(a * Math.PI / 2) * q * 0.38, q * 0.05 + Math.sin(a * Math.PI / 2) * q * 0.38); g.stroke(); } break;
    case 'jail': for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * q * 0.32, -q * 0.8); g.lineTo(k * q * 0.32, q * 0.8); g.stroke(); } g.strokeRect(-q * 0.85, -q * 0.85, q * 1.7, q * 1.7); break;
    case 'lounge': g.beginPath(); g.moveTo(-q * 0.6, -q * 0.5); g.lineTo(q * 0.6, -q * 0.5); g.lineTo(0, q * 0.25); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(0, q * 0.25); g.lineTo(0, q * 0.8); g.moveTo(-q * 0.35, q * 0.8); g.lineTo(q * 0.35, q * 0.8); g.stroke(); break;
    case 'gotojail': g.beginPath(); g.arc(0, 0, q * 0.8, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(-q * 0.4, 0); g.lineTo(q * 0.4, 0); g.moveTo(q * 0.15, -q * 0.3); g.lineTo(q * 0.45, 0); g.lineTo(q * 0.15, q * 0.3); g.stroke(); break;
    case 'start': g.beginPath(); g.moveTo(q * 0.9, 0); g.lineTo(-q * 0.5, 0); g.moveTo(-q * 0.1, -q * 0.45); g.lineTo(-q * 0.6, 0); g.lineTo(-q * 0.1, q * 0.45); g.stroke(); break;
  }
  g.restore();
}
function wrap(g, txt, maxW) {
  const words = txt.split(/[\s-]/), lines = []; let line = '';
  const parts = txt.includes('-') && !txt.includes(' ') ? [txt.split('-')[0] + '-', txt.split('-')[1]] : words;
  parts.forEach(w => { const t = line ? line + (line.endsWith('-') ? '' : ' ') + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
  if (line) lines.push(line); return lines;
}

/* Die gesamte Brettoberfläche in eine Textur zeichnen (ein Draw Call, gestochen scharf) */
function boardTexture(n, ed) {
  const E = edition({ ed }), cityName = (E.city || 'Lux Estate').toUpperCase().split('').join(' ');
  const c = canvas(n, n), g = c.getContext('2d'), k = n / S;
  const mb = marble(n, '#0b0b0a', '#c9b48a', 11); g.drawImage(mb, 0, 0);
  /* Mitte: Schimmer und Logo */
  const rg = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n * 0.36); rg.addColorStop(0, 'rgba(214,173,85,0.16)'); rg.addColorStop(1, 'rgba(214,173,85,0)');
  g.fillStyle = rg; g.fillRect(0, 0, n, n);
  g.save(); g.translate(n / 2, n / 2);
  g.strokeStyle = 'rgba(214,173,85,0.55)'; g.lineWidth = n * 0.0012;
  for (let r = 0; r < 3; r++) { g.beginPath(); const d = n * (0.205 + r * 0.012); g.moveTo(0, -d); g.lineTo(d, 0); g.lineTo(0, d); g.lineTo(-d, 0); g.closePath(); g.stroke(); }
  g.rotate(-Math.PI / 4);
  const lg = g.createLinearGradient(-n * 0.2, 0, n * 0.2, 0); lg.addColorStop(0, '#a77d33'); lg.addColorStop(0.5, '#f4d58a'); lg.addColorStop(1, '#a77d33');
  g.fillStyle = lg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `italic 400 ${n * 0.03}px Didot,"Bodoni 72","Playfair Display",Georgia,serif`; g.fillText(ed && ed !== 'lux' ? 'lux estate' : 'lux', 0, -n * 0.045);
  g.font = `600 ${n * 0.052}px Didot,"Bodoni 72","Playfair Display",Georgia,serif`; g.fillText(ed && ed !== 'lux' ? cityName : 'L U X   E S T A T E', 0, n * 0.012);
  g.font = `500 ${n * 0.0115}px "Avenir Next",system-ui,sans-serif`; g.fillStyle = 'rgba(244,213,138,0.75)'; g.fillText('D A S   I M M O B I L I E N S P I E L   V O N   L U X . A R C A D E', 0, n * 0.06);
  g.restore();
  /* Felder */
  for (let i = 0; i < 40; i++) {
    const t = BOARD[i], tg = tileGeo(i), w = tg.w * k, d = C * k;
    g.save(); g.translate((tg.x + S / 2) * k, (tg.z + S / 2) * k); g.rotate(-tg.side * Math.PI / 2);
    /* lokales System: Breite w (x), Tiefe d (y), y = -d/2 zeigt zur Brettmitte */
    const lg2 = g.createLinearGradient(0, -d / 2, 0, d / 2); lg2.addColorStop(0, '#ede3cd'); lg2.addColorStop(1, '#d3c5a5');
    g.fillStyle = lg2; g.fillRect(-w / 2, -d / 2, w, d);
    g.strokeStyle = 'rgba(150,112,44,0.8)'; g.lineWidth = n * 0.0013; g.strokeRect(-w / 2, -d / 2, w, d);
    const ink = '#0f0c08', fs = n * 0.0122;
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (tg.corner) {
      g.rotate(Math.PI / 4 * (i === 0 ? -1 : 1) * 0 );
      icon(g, t.type, d * 0.32, t.type === 'gotojail' ? '#8f1d22' : '#8a6a2a');
      g.font = `700 ${fs * 1.25}px "Avenir Next",system-ui,sans-serif`;
      const lines = t.type === 'jail' ? ['GEFÄNGNIS'] : t.type === 'start' ? ['START'] : t.type === 'lounge' ? ['VIP-LOUNGE'] : ['AB INS', 'GEFÄNGNIS'];
      lines.forEach((l, j) => g.fillText(l, 0, d * 0.3 + j * fs * 1.4 - (lines.length - 1) * fs * 0.7, d * 0.9));
      g.font = `600 ${fs * 0.85}px "Avenir Next",system-ui,sans-serif`; g.fillStyle = '#4f3f20';
      const sub = t.type === 'start' ? '+2.000 L beim Überqueren' : t.type === 'jail' ? 'oder nur zu Besuch' : t.type === 'lounge' ? 'Entspannen' : '';
      if (sub) g.fillText(sub, 0, -d * 0.34, d * 0.9);
    } else if (t.type === 'prop') {
      g.fillStyle = COLORS[t.g]; g.fillRect(-w / 2, -d / 2, w, d * 0.27);
      const sh = g.createLinearGradient(0, -d / 2, 0, -d / 2 + d * 0.27); sh.addColorStop(0, 'rgba(255,255,255,0.28)'); sh.addColorStop(1, 'rgba(0,0,0,0.14)'); g.fillStyle = sh; g.fillRect(-w / 2, -d / 2, w, d * 0.27);
      g.fillStyle = 'rgba(150,112,44,0.9)'; g.fillRect(-w / 2, -d / 2 + d * 0.27, w, n * 0.0012);
      g.fillStyle = ink; g.font = `800 ${fs}px "Avenir Next",system-ui,sans-serif`;
      const lines = wrap(g, E.names[i].toUpperCase(), w * 0.88);
      lines.forEach((l, j) => g.fillText(l, 0, -d * 0.07 + j * fs * 1.22, w * 0.92));
      g.font = `700 ${fs * 1.08}px "Avenir Next",system-ui,sans-serif`; g.fillStyle = '#3f3015'; g.fillText(fmt(t.price), 0, d * 0.37, w * 0.92);
    } else {
      g.font = `800 ${fs}px "Avenir Next",system-ui,sans-serif`;
      const lines = wrap(g, E.names[i].toUpperCase(), w * 0.88);
      lines.forEach((l, j) => g.fillText(l, 0, -d * 0.36 + j * fs * 1.22, w * 0.92));
      icon(g, t.type, w * 0.5, t.type === 'fortune' ? '#7a4fc0' : t.type === 'vault' ? '#2c6e5a' : t.type === 'tax' ? '#8f1d22' : '#6b5426');
      g.font = `700 ${fs * 1.08}px "Avenir Next",system-ui,sans-serif`; g.fillStyle = '#3f3015';
      const p = t.price ? fmt(t.price) : t.amount ? 'Zahle ' + fmt(t.amount) : '';
      if (p) g.fillText(p, 0, d * 0.36, w * 0.9);
    }
    g.restore();
  }
  /* goldene Innenlinie */
  g.strokeStyle = GOLD; g.lineWidth = n * 0.0025; g.strokeRect(C * k, C * k, (S - 2 * C) * k, (S - 2 * C) * k);
  return c;
}
function diceFace(v, n) {
  const c = canvas(n, n), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, n, n); gr.addColorStop(0, '#fbf8f1'); gr.addColorStop(1, '#e8e1d2'); g.fillStyle = gr; g.fillRect(0, 0, n, n);
  const P = { 1: [[0.5, 0.5]], 2: [[0.27, 0.27], [0.73, 0.73]], 3: [[0.27, 0.27], [0.5, 0.5], [0.73, 0.73]], 4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]], 5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]], 6: [[0.27, 0.25], [0.73, 0.25], [0.27, 0.5], [0.73, 0.5], [0.27, 0.75], [0.73, 0.75]] };
  P[v].forEach(([x, y]) => { const rg = g.createRadialGradient(x * n - n * 0.02, y * n - n * 0.02, 1, x * n, y * n, n * 0.09); rg.addColorStop(0, v === 1 ? '#c99a3e' : '#3a3530'); rg.addColorStop(1, v === 1 ? '#7a5618' : '#0d0c0b'); g.fillStyle = rg; g.beginPath(); g.arc(x * n, y * n, n * 0.085, 0, Math.PI * 2); g.fill(); });
  return c;
}
function glowTex(col) {
  const c = canvas(128, 128), g = c.getContext('2d'), rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, col); rg.addColorStop(0.35, col.replace(/[\d.]+\)$/, '0.35)')); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  return tex(c);
}
function cityTex() {
  const c = canvas(2048, 512), g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#050505'); bg.addColorStop(0.6, '#0d0b08'); bg.addColorStop(1, '#050505'); g.fillStyle = bg; g.fillRect(0, 0, 2048, 512);
  let r = 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const x = rnd() * 2048, w = 30 + rnd() * 90, h = 80 + rnd() * 300; g.fillStyle = `rgba(${18 + rnd() * 10},${15 + rnd() * 8},${10 + rnd() * 6},1)`; g.fillRect(x, 512 - h - 60, w, h); }
  for (let i = 0; i < 900; i++) { const x = rnd() * 2048, y = 120 + rnd() * 330, s = 1 + rnd() * 3.2; g.fillStyle = `rgba(255,${190 + rnd() * 50},${110 + rnd() * 60},${0.2 + rnd() * 0.6})`; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 60; i++) { const x = rnd() * 2048, y = 150 + rnd() * 280, s = 8 + rnd() * 26, rg = g.createRadialGradient(x, y, 0, x, y, s); rg.addColorStop(0, 'rgba(255,200,120,0.32)'); rg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = rg; g.fillRect(x - s, y - s, s * 2, s * 2); }
  const t = tex(c); t.wrapS = THREE.RepeatWrapping; return t;
}
function textSprite(txt, col) {
  const c = canvas(512, 128), g = c.getContext('2d');
  g.font = '700 64px "Avenir Next",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 12; g.fillStyle = col; g.fillText(txt, 256, 64);
  const m = new THREE.SpriteMaterial({ map: tex(c), transparent: true, depthWrite: false, depthTest: false });
  const s = new THREE.Sprite(m); s.scale.set(3.2, 0.8, 1); s.renderOrder = 10; return s;
}

/* ---------- Szene ---------- */
export function createScene(canvasEl, opts) {
  opts = opts || {};
  const mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  let quality = opts.quality || (mobile ? 1 : 2); /* 0 sparsam, 1 ausgewogen, 2 hoch */
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: quality > 0, powerPreference: 'high-performance', alpha: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = quality > 0; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x060605); scene.fog = new THREE.Fog(0x060605, 40, 95);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 200);
  const controls = new OrbitControls(camera, canvasEl);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false; controls.minPolarAngle = 0.15; controls.maxPolarAngle = 1.2; controls.rotateSpeed = 0.6;
  controls.target.set(0, 0, 0);

  /* Licht */
  scene.add(new THREE.HemisphereLight(0xfff1d6, 0x1a140c, 0.55));
  const key = new THREE.DirectionalLight(0xffe7c2, 2.3); key.position.set(-9, 22, 12); key.castShadow = true;
  const sm = quality === 2 ? 2048 : 1024; key.shadow.mapSize.set(sm, sm); key.shadow.camera.left = -13; key.shadow.camera.right = 13; key.shadow.camera.top = 13; key.shadow.camera.bottom = -13; key.shadow.camera.near = 5; key.shadow.camera.far = 50; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.SpotLight(0xd6ad55, 60, 60, 0.6, 0.6, 1.4); rim.position.set(10, 12, -16); scene.add(rim); scene.add(rim.target);
  const fill = new THREE.PointLight(0xffc27a, 18, 30, 1.8); fill.position.set(0, 6, 0); scene.add(fill);

  /* Tisch und Hintergrund */
  const tableTex = tex(marble(1024, '#080807', '#8a7650', 5)); tableTex.wrapS = tableTex.wrapT = THREE.RepeatWrapping; tableTex.repeat.set(4, 4);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.32, metalness: 0.15, color: 0x8a8a8a }));
  table.rotation.x = -Math.PI / 2; table.position.y = -0.55; table.receiveShadow = true; scene.add(table);
  const city = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 34, 64, 1, true), new THREE.MeshBasicMaterial({ map: cityTex(), side: THREE.BackSide, fog: false, color: 0x9a8a70 }));
  city.material.map.repeat.set(3, 1); city.position.y = 10; scene.add(city);

  /* Brett */
  const n = quality === 2 ? 4096 : quality === 1 ? 2048 : 1536;
  const board = new THREE.Group(); scene.add(board);
  const slabMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0a, roughness: 0.35, metalness: 0.2, clearcoat: 0.6 });
  const slab = new THREE.Mesh(new RoundedBoxGeometry(S + 0.9, 0.6, S + 0.9, 4, 0.18), slabMat); slab.position.y = H0 - 0.3 - 0.001; slab.receiveShadow = true; slab.castShadow = true; board.add(slab);
  const topMat = new THREE.MeshPhysicalMaterial({ map: tex(boardTexture(n)), roughness: 0.5, metalness: 0.04, clearcoat: 0.2, clearcoatRoughness: 0.3 });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(S, S), topMat); top.rotation.x = -Math.PI / 2; top.position.y = H0 + 0.002; top.receiveShadow = true; board.add(top);
  const goldMat = materials().gold;
  const frameG = new THREE.Group();
  [[0, S / 2 + 0.22, S + 0.9, 0.44], [0, -S / 2 - 0.22, S + 0.9, 0.44], [S / 2 + 0.22, 0, 0.44, S], [-S / 2 - 0.22, 0, 0.44, S]].forEach(([x, z, w, d]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), goldMat); b.position.set(x, H0 + 0.04, z); b.castShadow = true; b.receiveShadow = true; frameG.add(b);
  });
  board.add(frameG);
  /* Lichtleiste rund um das Brett */
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffd98a });
  [[0, S / 2 + 0.47, S + 0.95, 0.03], [0, -S / 2 - 0.47, S + 0.95, 0.03], [S / 2 + 0.47, 0, 0.03, S + 0.95], [-S / 2 - 0.47, 0, 0.03, S + 0.95]].forEach(([x, z, w, d]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), ledMat); b.position.set(x, H0 - 0.25, z); board.add(b); });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(S + 6, S + 6), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,200,110,0.55)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = -0.53; scene.add(halo);

  /* Skyline in der Mitte (Gold, leicht leuchtend) */
  const sky = new THREE.Group(); board.add(sky);
  const skyMat = new THREE.MeshStandardMaterial({ color: 0xd6ad55, metalness: 1, roughness: 0.28, emissive: 0x3a2a0c, emissiveIntensity: 0.6 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
  let rr = 9; const rnd = () => (rr = (rr * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 13; k++) {
    const h = 0.4 + rnd() * 1.3 + (k === 6 ? 1.1 : 0), w = 0.28 + rnd() * 0.22, x = (k - 6) * 0.36;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), skyMat); b.position.set(x * 0.9, H0 + h / 2, -x * 0.9 - 2.2); b.rotation.y = Math.PI / 4; b.castShadow = true; sky.add(b);
    if (k === 6) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.6, 8), skyMat); sp.position.set(b.position.x, H0 + h + 0.3, b.position.z); sky.add(sp); }
    for (let f = 0; f < Math.floor(h / 0.22); f++) if (rnd() < 0.55) { const wv = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.5, 0.04), winMat); wv.position.set(b.position.x + 0.71 * w * 0.5 * 0.99, H0 + 0.15 + f * 0.22, b.position.z + 0.71 * w * 0.5 * 0.99); wv.rotation.y = Math.PI / 4; sky.add(wv); }
  }
  /* Kartenstapel in der Mitte */
  function deckMesh(label, col, x, z) {
    const c = canvas(512, 340), g = c.getContext('2d'); g.fillStyle = '#0e0d0b'; g.fillRect(0, 0, 512, 340);
    g.strokeStyle = GOLD; g.lineWidth = 8; g.strokeRect(18, 18, 476, 304); g.lineWidth = 2; g.strokeRect(34, 34, 444, 272);
    g.fillStyle = col; g.font = 'italic 700 120px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label === 'FORTUNA' ? '?' : '◆', 256, 150);
    g.fillStyle = CHAMP; g.font = '600 44px "Avenir Next",system-ui,sans-serif'; g.fillText(label, 256, 262);
    const mats = [new THREE.MeshStandardMaterial({ color: 0xe7dfcc, roughness: 0.8 })]; const topM = new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.45, metalness: 0.1 });
    const m = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.28, 1.55, 2, 0.05), [mats[0], mats[0], topM, mats[0], mats[0], mats[0]]);
    m.position.set(x, H0 + 0.14, z); m.rotation.y = -Math.PI / 4; m.castShadow = true; m.receiveShadow = true; board.add(m); return m;
  }
  const decks = [deckMesh('FORTUNA', '#b38cff', -3.6, -0.6), deckMesh('TRESOR', '#5fd3a8', 0.6, 3.6)];
  /* gezogene Karte: hebt vom Stapel ab, dreht sich um und fliegt nach vorn weg */
  const pulled = new THREE.Mesh(new RoundedBoxGeometry(2.24, 0.03, 1.5, 2, 0.012), decks[0].material); pulled.castShadow = true; pulled.visible = false; board.add(pulled);
  function pullCard(k) {
    if (RM) return Promise.resolve(); const D = decks[k]; pulled.material = D.material; pulled.visible = true; sound('step');
    return anim(0.7, t => { const e = ease(t); pulled.position.set(D.position.x + (0 - D.position.x) * e * 0.55, D.position.y + 0.16 + Math.sin(t * Math.PI * 0.62) * 3, D.position.z + (3.4 - D.position.z) * e * 0.6); pulled.rotation.set(Math.sin(t * Math.PI) * 0.5, D.rotation.y * (1 - e), e * Math.PI); const s = t > 0.82 ? Math.max(0.01, 1 - (t - 0.82) / 0.18) : 1 + Math.sin(t * Math.PI) * 0.12; pulled.scale.set(s, 1, s); D.position.y = H0 + 0.14 + Math.sin(clamp01(t * 3) * Math.PI) * 0.05; }).then(() => { pulled.visible = false; D.position.y = H0 + 0.14; });
  }

  /* Markierungen pro Feld: Besitz, Hypothek, Gebäude */
  const ownerBars = [], mortPlates = [], houses = [];
  const houseMat = new THREE.MeshPhysicalMaterial({ color: 0x1fa46a, metalness: 0.1, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x05301c, emissiveIntensity: 0.4 });
  const hotelMat = new THREE.MeshPhysicalMaterial({ color: 0xc0182c, metalness: 0.15, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x30040a, emissiveIntensity: 0.4 });
  const housePrism = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.15, 0); sh.lineTo(0.15, 0); sh.lineTo(0.15, 0.17); sh.lineTo(0, 0.3); sh.lineTo(-0.15, 0.17); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }); g.translate(0, 0, -0.13); return g; })();
  const hotelPrism = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.36, 0); sh.lineTo(0.36, 0); sh.lineTo(0.36, 0.26); sh.lineTo(0, 0.42); sh.lineTo(-0.36, 0.26); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }); g.translate(0, 0, -0.16); return g; })();
  const mortMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 40; i++) {
    const tg = tileGeo(i), [ox, oz] = OUT[tg.side];
    const along = tg.side % 2 === 0; /* Feld liegt entlang x */
    const bar = new THREE.Mesh(new THREE.BoxGeometry(along ? tg.w * 0.86 : 0.14, 0.06, along ? 0.14 : tg.w * 0.86), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.3 }));
    bar.position.set(tg.x + ox * (C / 2 - 0.16), H0 + 0.03, tg.z + oz * (C / 2 - 0.16)); bar.visible = false; board.add(bar); ownerBars[i] = bar;
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(along ? tg.w : C, along ? C : tg.w), mortMat); mp.rotation.x = -Math.PI / 2; mp.position.set(tg.x, H0 + 0.006, tg.z); mp.visible = false; board.add(mp); mortPlates[i] = mp;
    houses[i] = new THREE.Group(); board.add(houses[i]);
  }
  function setHouses(i, lv, animate) {
    const grp = houses[i]; while (grp.children.length) grp.remove(grp.children[0]);
    if (!lv || BOARD[i].type !== 'prop') return null;
    const tg = tileGeo(i), [ox, oz] = OUT[tg.side], bandD = -(C / 2 - C * 0.12); /* Mitte des Farbbands, zur Brettmitte hin */
    const cx = tg.x + ox * bandD, cz = tg.z + oz * bandD, rot = -tg.side * Math.PI / 2;
    const list = lv === 5 ? [[0, hotelPrism, hotelMat]] : Array.from({ length: lv }, (_, k) => [(k - (lv - 1) / 2) * 0.36, housePrism, houseMat]);
    let last = null;
    list.forEach(([off, geo, mat]) => {
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
      const ax = tg.side % 2 === 0 ? [1, 0] : [0, 1];
      m.position.set(cx + ax[0] * off, H0, cz + ax[1] * off); m.rotation.y = rot; m.scale.setScalar(lv === 5 ? 1 : 1); grp.add(m); last = m;
    });
    if (animate && last) {
      if (lv === 5) { /* Hotel: vier Häuser rücken zusammen, daraus wächst der rote Bau */
        const old = [0, 1, 2, 3].map(k => { const m = new THREE.Mesh(housePrism, houseMat), off = (k - 1.5) * 0.36; m.position.set(cx + (tg.side % 2 === 0 ? off : 0), H0, cz + (tg.side % 2 === 0 ? 0 : off)); m.rotation.y = rot; m.userData.x = m.position.x; m.userData.z = m.position.z; grp.add(m); return m; });
        last.scale.setScalar(0.001);
        anim(0.95, t => {
          const a = ease(clamp01(t / 0.42)), b = clamp01((t - 0.36) / 0.64), g = Math.max(0.001, back(b));
          for (const m of old) { m.visible = t < 0.44; m.position.x = m.userData.x + (cx - m.userData.x) * a; m.position.z = m.userData.z + (cz - m.userData.z) * a; m.position.y = H0 + Math.sin(a * Math.PI) * 0.35; }
          last.scale.set(b > 0 ? 0.55 + 0.45 * g : 0.001, g, b > 0 ? 0.55 + 0.45 * g : 0.001);
        }).then(() => { old.forEach(m => grp.remove(m)); last.scale.setScalar(1); });
        dustAt(cx, cz, 1.5, 0.4); sparkle(cx, cz, 0xffb27a);
      } else { /* Haus: fällt von oben, staucht sich beim Aufprall, die Nachbarn hüpfen mit */
        const rest = grp.children.filter(m => m !== last), y0 = 3.2; let hit = false;
        last.position.y = H0 + y0;
        anim(0.8, t => {
          last.position.y = H0 + y0 * (1 - bounce(t)); const q = t > 0.55 && t < 0.8 ? Math.sin((t - 0.55) / 0.25 * Math.PI) : 0; last.scale.set(1 + q * 0.16, 1 - q * 0.26, 1 + q * 0.16);
          if (!hit && t > 0.54) { hit = true; dustAt(last.position.x, last.position.z, 0.9, 0); sparkle(last.position.x, last.position.z, 0x6fe3a8); }
          const j = t > 0.55 ? Math.sin(clamp01((t - 0.55) / 0.3) * Math.PI) * 0.09 : 0; for (const m of rest) m.position.y = H0 + j;
        }).then(() => { last.position.y = H0; last.scale.setScalar(1); });
      }
    }
    return last;
  }

  /* Feld-Hervorhebung */
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xffd57a, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
  const hl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hlMat); hl.rotation.x = -Math.PI / 2; hl.position.y = H0 + 0.01; board.add(hl);
  let hlTile = -1;
  function highlight(i) {
    hlTile = i; if (i < 0) { hlMat.opacity = 0; return; }
    const tg = tileGeo(i), along = tg.side % 2 === 0; hl.scale.set(along ? tg.w : C, along ? C : tg.w, 1); hl.position.x = tg.x; hl.position.z = tg.z;
  }

  /* Würfel */
  const dieMats = [3, 4, 1, 6, 2, 5].map(v => new THREE.MeshPhysicalMaterial({ map: tex(diceFace(v, 256)), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }));
  const FACE_N = { 3: [1, 0, 0], 4: [-1, 0, 0], 1: [0, 1, 0], 6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1] };
  const dice = [0, 1].map(k => { const m = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.66, 0.66, 4, 0.1), dieMats); m.castShadow = true; m.position.set(-0.6 + k * 1.2, H0 + 0.33, 1.6); board.add(m); return m; });
  const diceGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,205,120,0.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }));
  diceGlow.rotation.x = -Math.PI / 2; diceGlow.position.set(0, H0 + 0.012, 1.6); board.add(diceGlow);
  /* Kontaktschatten: weiche Flecken unter Würfeln und Figuren, wandern mit der Höhe nach rechts unten (Licht von links oben) */
  const blobMat = new THREE.MeshBasicMaterial({ map: glowTex('rgba(0,0,0,0.85)'), transparent: true, depthWrite: false, opacity: 0.62 }), blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const blob = size => { const m = new THREE.Mesh(blobGeo, blobMat.clone()); m.userData.size = size; m.position.y = H0 + 0.0125; m.renderOrder = 1; board.add(m); return m; };
  const setBlob = (m, x, h, z) => { const k = 1 / (1 + Math.max(0, h) * 0.55), w = m.userData.size * (1 + Math.max(0, h) * 0.28); m.position.x = x + h * 0.22; m.position.z = z - h * 0.18; m.scale.set(w, 1, w); m.material.opacity = 0.62 * k; };
  const dieBlobs = [blob(1.25), blob(1.25)];
  /* Staubring beim Aufprall: drei wiederverwendete Ringe */
  const dusts = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0d79c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; m.position.y = H0 + 0.02; board.add(m); return m; });
  let dustN = 0;
  function dustAt(x, z, size, delay) { if (RM) return; const m = dusts[dustN = (dustN + 1) % 3], id = m.userData.id = (m.userData.id || 0) + 1; m.position.x = x; m.position.z = z; anim(0.55 + delay, t => { if (m.userData.id !== id) return; const u = clamp01((t * (0.55 + delay) - delay) / 0.55); m.visible = u > 0 && u < 1; const r = size * (0.25 + 0.75 * easeOut(u)); m.scale.set(r, 1, r); m.material.opacity = 0.6 * (1 - u); }); }
  let ringKick = 0, zoomTo = 1;
  const goldRing = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.42, 64), new THREE.MeshBasicMaterial({ color: 0xf4d58a, transparent: true, opacity: 0.6, depthWrite: false })); goldRing.rotation.x = -Math.PI / 2; goldRing.position.set(0, H0 + 0.014, 1.6); board.add(goldRing);
  const qFor = (v, yaw) => { const qn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...FACE_N[v]), new THREE.Vector3(0, 1, 0)); return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(qn); };
  dice[0].quaternion.copy(qFor(5, 0.3)); dice[1].quaternion.copy(qFor(2, -0.2));
  function rollDice(d) {
    return new Promise(res => {
      sound('dice'); zoomTo = RM ? 1 : 1.07;
      const starts = dice.map((m, k) => ({ p: new THREE.Vector3(4.5 + k * 0.7, H0 + 3.5, 6.5), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)), axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), end: new THREE.Vector3(-0.62 + k * 1.24 + (Math.random() - 0.5) * 0.25, H0 + 0.33, 1.6 + (Math.random() - 0.5) * 0.4), qe: qFor(d[k], Math.random() * Math.PI * 2) }));
      fill.intensity = 40;
      const spinQ = new THREE.Quaternion(), hits = [0, 0];
      anim(1.4, t => {
        for (let k = 0; k < 2; k++) {
          /* zweiter Würfel kommt einen Hauch später; drei Aufpraller mit abnehmender Höhe, dazwischen dreht er weiter */
          const m = dice[k], st = starts[k], u = clamp01((t - k * 0.07) / 0.93), e = easeOut(u); m.position.lerpVectors(st.p, st.end, e);
          const h = u < 0.36 ? (1 - Math.pow(u / 0.36, 2)) * 3.3 : u < 0.62 ? Math.sin((u - 0.36) / 0.26 * Math.PI) * 0.95 : u < 0.8 ? Math.sin((u - 0.62) / 0.18 * Math.PI) * 0.34 : u < 0.92 ? Math.sin((u - 0.8) / 0.12 * Math.PI) * 0.09 : 0;
          m.position.y = st.end.y + h; const spin = Math.pow(1 - u, 1.8) * Math.PI * 7; m.quaternion.copy(st.qe).multiply(spinQ.setFromAxisAngle(st.axis, spin));
          const n = u >= 0.8 ? 3 : u >= 0.62 ? 2 : u >= 0.36 ? 1 : 0; if (n > hits[k]) { hits[k] = n; if (n < 3) dustAt(m.position.x, m.position.z, n === 1 ? 1.1 : 0.7, 0); }
        }
        diceGlow.material.opacity = 0.5 + Math.sin(t * Math.PI) * 0.5;
      }).then(() => { fill.intensity = 18; ringKick = d && d[0] === d[1] ? 1.6 : 0.8; zoomTo = 1; if (d && d[0] === d[1]) sparkle(0, 1.6, 0xffe2a0); res(); });
    });
  }

  /* Figuren */
  const players = []; /* { token, base, ring, idx } */
  const baseGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.06, 48);
  function slot(pi, tile, n, jailed) {
    const tg = tileGeo(tile), [ox, oz] = OUT[tg.side];
    const along = tg.side % 2 === 0;
    let x = tg.x, z = tg.z;
    if (tile === 10) { if (jailed) { x -= 0.45; z -= 0.45; } else { x += 0.55; z += 0.55; } }
    const cols = n > 3 ? 2 : 1, per = Math.ceil(n / cols), k = pi % per, c = Math.floor(pi / per);
    const spread = (tg.corner ? 1.6 : tg.w * 0.95), step = per > 1 ? Math.min(0.62, spread / per) : 0;
    const a = (k - (per - 1) / 2) * step, b = (c - (cols - 1) / 2) * 0.62 + 0.15;
    if (tile === 10) return [x + (jailed ? 1 : 0.4) * (along ? a : b) * 0.8, z + (along ? b : a) * 0.6];
    return along ? [x + a, z + oz * b] : [x + ox * b, z + a];
  }
  function setPlayers(list) {
    players.forEach(p => { board.remove(p.root, p.blob); p.blob.material.dispose(); }); players.length = 0;
    list.forEach((pl, i) => {
      const root = new THREE.Group(), token = buildToken(pl.token);
      const base = new THREE.Mesh(baseGeo, new THREE.MeshStandardMaterial({ color: pl.color, metalness: 0.7, roughness: 0.25, emissive: pl.color, emissiveIntensity: 0.25 })); base.position.y = 0.03; base.castShadow = true; base.receiveShadow = true;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 48), new THREE.MeshBasicMaterial({ color: pl.color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012;
      token.position.y = 0.06; token.scale.setScalar(0.78);
      root.add(base, ring, token); board.add(root);
      players.push({ root, token, ring, base, blob: blob(1.5), i, tile: 0, out: false });
    });
  }
  function placeAll(state) {
    const n = state.players.length;
    state.players.forEach((pl, i) => { const P = players[i]; if (!P) return; const [x, z] = slot(i, pl.pos, n, pl.jail > 0); P.root.position.set(x, H0, z); P.tile = pl.pos; P.root.visible = !pl.out; P.out = pl.out; faceInward(P, pl.pos); });
  }
  function faceInward(P, tile) { const side = Math.floor(tile / 10); P.token.rotation.y = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][side] + Math.PI; }
  let active = -1;
  function setActive(i) { active = i; }

  function hopTo(P, from, to, n, jailed, dur) {
    const [x1, z1] = [P.root.position.x, P.root.position.z];
    const [x2, z2] = slot(P.i, to, players.length, jailed);
    /* Bogen mit Vorlage: Figur lehnt sich in Laufrichtung, streckt sich im Flug und staucht sich beim Landen */
    const far = dur > 0.4, dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 1, lean = far ? 0.34 : 0.2;
    return anim(dur, t => {
      const e = far ? ease(t) : t * t * (3 - 2 * t), up = Math.sin(t * Math.PI), sq = t > 0.82 ? 1 - Math.sin((t - 0.82) / 0.18 * Math.PI) * 0.2 : 1 + up * 0.09;
      P.root.position.x = x1 + dx * e; P.root.position.z = z1 + dz * e; P.root.position.y = H0 + up * (far ? 2.2 : 0.6);
      P.root.rotation.x = dz / len * lean * up * Math.cos(t * Math.PI * 0.5); P.root.rotation.z = -dx / len * lean * up * Math.cos(t * Math.PI * 0.5);
      P.token.scale.set(0.78 / Math.sqrt(sq), 0.78 * sq, 0.78 / Math.sqrt(sq));
    }).then(() => { P.token.scale.setScalar(0.78); P.root.rotation.set(0, 0, 0); P.tile = to; faceInward(P, to); if (far) dustAt(x2, z2, 1.1, 0); });
  }
  async function walk(pi, from, to, n, jump) {
    const P = players[pi]; if (!P) return;
    if (jump || Math.abs(n) > 14) { await hopTo(P, from, to, n, false, 0.8); sound('land'); return; }
    const dir = n < 0 ? -1 : 1, steps = Math.abs(n), dur = steps > 9 ? 0.13 : 0.17;
    let t = from;
    for (let s = 0; s < steps; s++) { const nx = (t + dir + 40) % 40; await hopTo(P, t, nx, dir, false, dur); if (s < steps - 1) sound('step'); t = nx; }
    sound('land'); landingPulse(to); dustAt(P.root.position.x, P.root.position.z, 0.95, 0); settle(P);
  }

  /* nach dem letzten Schritt federt die Figur kurz aus */
  function settle(P) { if (RM) return; anim(0.42, t => { const w = Math.sin(t * Math.PI * 3) * (1 - t) * 0.13; P.token.scale.set(0.78 * (1 + w * 0.5), 0.78 * (1 - w), 0.78 * (1 + w * 0.5)); }).then(() => P.token.scale.setScalar(0.78)); }

  /* Effekte */
  const fx = new THREE.Group(); scene.add(fx);
  const sparkTex = glowTex('rgba(255,225,150,1)');
  function sparkle(x, z, color, count) {
    if (quality === 0) return;
    count = count || (quality === 2 ? 46 : 22);
    const g = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), vel = [];
    for (let k = 0; k < count; k++) { pos[k * 3] = x; pos[k * 3 + 1] = H0 + 0.2; pos[k * 3 + 2] = z; const a = Math.random() * Math.PI * 2, s = 0.8 + Math.random() * 2.2; vel.push([Math.cos(a) * s, 2.5 + Math.random() * 3, Math.sin(a) * s]); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ map: sparkTex, color: color || 0xffd57a, size: 0.32, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(g, m); fx.add(pts);
    anim(1.1, (t, dt) => { for (let k = 0; k < count; k++) { vel[k][1] -= 7 * dt; pos[k * 3] += vel[k][0] * dt; pos[k * 3 + 1] = Math.max(H0, pos[k * 3 + 1] + vel[k][1] * dt); pos[k * 3 + 2] += vel[k][2] * dt; } g.attributes.position.needsUpdate = true; m.opacity = 1 - t; })
      .then(() => { fx.remove(pts); g.dispose(); m.dispose(); });
  }
  function confetti() {
    if (quality === 0) return;
    const count = quality === 2 ? 260 : 120, g = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), col = new Float32Array(count * 3), vel = [];
    const pal = [[0.84, 0.68, 0.33], [0.96, 0.84, 0.54], [1, 1, 1], [0.7, 0.55, 0.25]];
    for (let k = 0; k < count; k++) { pos.set([(Math.random() - 0.5) * 6, H0 + 1, (Math.random() - 0.5) * 6], k * 3); const c = pal[k % 4]; col.set(c, k * 3); vel.push([(Math.random() - 0.5) * 8, 6 + Math.random() * 7, (Math.random() - 0.5) * 8]); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, depthWrite: false, map: sparkTex, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(g, m); fx.add(pts);
    anim(3.2, (t, dt) => { for (let k = 0; k < count; k++) { vel[k][1] -= 6 * dt; vel[k][0] *= 0.99; vel[k][2] *= 0.99; pos[k * 3] += vel[k][0] * dt; pos[k * 3 + 1] = Math.max(H0, pos[k * 3 + 1] + vel[k][1] * dt); pos[k * 3 + 2] += vel[k][2] * dt; } g.attributes.position.needsUpdate = true; m.opacity = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3; })
      .then(() => { fx.remove(pts); g.dispose(); m.dispose(); });
  }
  function floatText(pi, txt, col) {
    const P = players[pi]; if (!P) return;
    const s = textSprite(txt, col); s.position.set(P.root.position.x, H0 + 1.4, P.root.position.z); fx.add(s);
    anim(1.6, t => { s.position.y = H0 + 1.4 + t * 1.3; s.material.opacity = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3; }).then(() => { fx.remove(s); s.material.map.dispose(); s.material.dispose(); });
  }
  function coins(from, to) {
    const A = players[from], B = players[to]; if (!A || !B || quality === 0) return;
    for (let k = 0; k < 6; k++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 20), goldMat); fx.add(c);
      const a = A.root.position.clone(), b = B.root.position.clone(), delay = k * 0.07;
      anim(0.8 + delay, t => { const u = Math.max(0, Math.min(1, (t * (0.8 + delay) - delay) / 0.8)); c.position.lerpVectors(a, b, ease(u)); c.position.y = H0 + 0.6 + Math.sin(u * Math.PI) * 2; c.rotation.x = u * 12; c.visible = u > 0 && u < 1; })
        .then(() => { fx.remove(c); c.geometry.dispose(); });
    }
    sound('coin');
  }
  let pulseT = -1, pulseTile = -1;
  function landingPulse(tile) { pulseTile = tile; pulseT = 0; highlight(tile); }

  /* Animationen */
  const anims = [];
  function anim(dur, fn) { return new Promise(res => anims.push({ t: 0, dur: Math.max(0.01, dur), fn, res })); }

  /* Ton (WebAudio, sehr leise synthetisch) */
  let actx = null, muted = false;
  function sound(kind) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const t0 = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination);
      const set = (f, v, d, type) => { o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.start(t0); o.stop(t0 + d); };
      if (kind === 'dice') { const b = actx.createBuffer(1, actx.sampleRate * 0.5, actx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3) * (Math.sin(i / 180) > 0.6 ? 1 : 0.2); const src = actx.createBufferSource(); src.buffer = b; const gg = actx.createGain(); gg.gain.value = 0.12; src.connect(gg); gg.connect(actx.destination); src.start(); o.disconnect(); return; }
      if (kind === 'step') set(520, 0.025, 0.06, 'triangle');
      else if (kind === 'land') set(330, 0.06, 0.18, 'triangle');
      else if (kind === 'coin') { set(1320, 0.05, 0.35, 'sine'); o.frequency.setValueAtTime(1760, t0 + 0.08); }
      else if (kind === 'buy') { set(660, 0.06, 0.5, 'sine'); o.frequency.setValueAtTime(990, t0 + 0.12); }
      else if (kind === 'bad') set(140, 0.07, 0.4, 'sawtooth');
      else if (kind === 'win') { set(523, 0.07, 1.2, 'triangle'); o.frequency.setValueAtTime(659, t0 + 0.15); o.frequency.setValueAtTime(784, t0 + 0.3); o.frequency.setValueAtTime(1047, t0 + 0.45); }
    } catch (e) {}
  }

  /* Edition (Stadt) wechseln: Brettbeschriftung neu zeichnen, nur wenn sie sich ändert */
  let curEd = 'lux';
  function setEdition(ed) {
    ed = ed || 'lux'; if (ed === curEd) return; curEd = ed;
    const old = topMat.map; topMat.map = tex(boardTexture(n, ed)); topMat.needsUpdate = true; if (old) old.dispose();
  }
  /* Zustand komplett übernehmen (ohne Animation) */
  function setState(st) {
    setEdition(st.ed);
    for (let i = 0; i < 40; i++) {
      const o = st.own[i]; const bar = ownerBars[i];
      bar.visible = o >= 0; if (o >= 0) { bar.material.color.set(st.players[o].color); bar.material.emissive.set(st.players[o].color); }
      mortPlates[i].visible = !!st.mort[i];
      if ((houses[i].userData.lv || 0) !== st.lv[i]) { setHouses(i, st.lv[i], false); houses[i].userData.lv = st.lv[i]; }
    }
    if (st.dice && st.dice[0]) { dice[0].quaternion.copy(qFor(st.dice[0], 0.3)); dice[1].quaternion.copy(qFor(st.dice[1], -0.25)); }
    placeAll(st); setActive(st.cur);
  }

  /* Ereignisse aus einem Zug nacheinander abspielen */
  async function play(events, st, hooks) {
    hooks = hooks || {};
    for (const e of events) {
      if (hooks.before) hooks.before(e);
      switch (e.k) {
        case 'dice': await rollDice(e.d); break;
        case 'move': focus(e.to, Math.min(1.6, 0.35 + Math.abs(e.n) * 0.15)); await walk(e.p, e.from, e.to, e.n, e.jump); break;
        case 'jail': { const P = players[e.p]; if (P) { sound('bad'); focus(10, 0.8); await hopTo(P, P.tile, 10, 0, true, 0.9); } break; }
        case 'free': { const P = players[e.p]; if (P) await hopTo(P, 10, 10, 0, false, 0.35); break; }
        case 'buy': { const bar = ownerBars[e.t], pl = st.players[e.p]; bar.visible = true; bar.material.color.set(pl.color); bar.material.emissive.set(pl.color); bar.scale.set(0.01, 1, 0.01); anim(0.55, t => { const s = Math.max(0.01, back(t)); bar.scale.set(s, 1 + Math.sin(t * Math.PI) * 5, s); }).then(() => bar.scale.set(1, 1, 1)); const tg = tileGeo(e.t); sparkle(tg.x, tg.z); sound('buy'); landingPulse(e.t); await wait(0.45); break; }
        case 'build': setHouses(e.t, e.lv, !e.sold); houses[e.t].userData.lv = e.lv; sound(e.sold ? 'coin' : 'buy'); await wait(e.sold ? 0.2 : 0.55); break;
        case 'mort': mortPlates[e.t].visible = !!e.on; await wait(0.15); break;
        case 'pay': {
          if (e.from >= 0 && e.to >= 0) { coins(e.from, e.to); floatText(e.from, '−' + fmt(e.v), '#ff7b6b'); floatText(e.to, '+' + fmt(e.v), '#8ff0b4'); await wait(0.7); }
          else if (e.to >= 0) { floatText(e.to, '+' + fmt(e.v), '#8ff0b4'); if (e.start) sound('coin'); await wait(0.25); }
          else if (e.from >= 0 && e.v >= 200) { floatText(e.from, '−' + fmt(e.v), '#ff7b6b'); await wait(0.3); }
          break;
        }
        case 'bankrupt': { const P = players[e.p]; if (P) { sound('bad'); await anim(0.9, t => { P.root.position.y = H0 - t * 1.2; P.token.rotation.z = t * 1.2; }); P.root.visible = false; P.out = true; } for (let i = 0; i < 40; i++) { const o = st.own[i]; ownerBars[i].visible = o >= 0; if (o >= 0) { ownerBars[i].material.color.set(st.players[o].color); ownerBars[i].material.emissive.set(st.players[o].color); } } break; }
        case 'trade': if (e.ok) { [...(e.give || []), ...(e.get || [])].forEach(t => { const o = st.own[t]; if (o >= 0) { ownerBars[t].material.color.set(st.players[o].color); ownerBars[t].material.emissive.set(st.players[o].color); } const tg = tileGeo(t); sparkle(tg.x, tg.z); }); sound('buy'); await wait(0.4); } break;
        case 'turn': setActive(e.p); { const P = players[e.p]; if (P && !P.out) focus(P.tile, 0.8); } break;
        case 'over': { setActive(-1); const P = players[e.p]; sound('win'); confetti(); if (P) { P.root.visible = true; await anim(2.2, t => { P.root.position.y = H0 + easeOut(Math.min(1, t * 2)) * 1.4; P.token.rotation.y += 0.05; }); } break; }
        case 'card': pullCard(e.deck === 'fortune' ? 0 : 1); await wait(RM ? 0.05 : 0.45); break;
        case 'auction': case 'bid': case 'pass': case 'offer': case 'debt': break;
      }
      if (hooks.after) hooks.after(e);
    }
    setState(st);
  }
  const wait = s => anim(s, () => {});

  /* Kamera: ganzes Brett im freien Bereich zeigen */
  let ratioCap = 1, insets = { top: 0.12, bottom: 0.08, left: 0.08, right: 0.26 }, userMoved = false, introRunning = false;
  const home = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  function fit() {
    const w = canvasEl.clientWidth || innerWidth, h = canvasEl.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 2 ? 2 : quality === 1 ? 1.6 : ratioCap));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    camera.zoom = 1; const portrait = h > w;
    const polar = portrait ? 0.42 : 0.72; /* Winkel zur Senkrechten */
    const fx = 1 - insets.left - insets.right, fy = 1 - insets.top - insets.bottom;
    /* Abstand per Suche, bis alle Brettecken in den freien Bereich passen */
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(a * (S / 2 + 0.5), H0, b * (S / 2 + 0.5)));
    const dir = new THREE.Vector3(0, Math.cos(polar), Math.sin(polar));
    let lo = 10, hi = 120;
    for (let k = 0; k < 30; k++) {
      const d = (lo + hi) / 2; camera.position.copy(dir).multiplyScalar(d); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
      let minX = 9, maxX = -9, minY = 9, maxY = -9; corners.forEach(c => { const p = c.clone().project(camera); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); });
      if ((maxX - minX) / 2 <= fx * 0.98 && (maxY - minY) / 2 <= fy * 0.98) hi = d; else lo = d;
    }
    camera.position.copy(dir).multiplyScalar(hi); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    /* vertikale Mitte des Bretts in die Mitte des freien Bereichs schieben (Blickpunkt verschieben) */
    let minY = 9, maxY = -9, minX = 9, maxX = -9; corners.forEach(c => { const p = c.clone().project(camera); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); });
    shift.x = ((insets.left - insets.right)) - (minX + maxX) / 2; shift.y = ((insets.bottom - insets.top)) - (minY + maxY) / 2;
    home.pos.copy(camera.position); home.target.set(0, 0, 0);
    controls.minDistance = hi * 0.45; controls.maxDistance = hi * 1.3;
    if (!userMoved && !introRunning) { camera.position.copy(home.pos); controls.target.copy(home.target); if (focusTile >= 0 && followActive()) { const tg = tileGeo(focusTile); controls.target.set(tg.x * 0.7, 0, tg.z * 0.7); camera.position.copy(home.pos).multiplyScalar(0.66).add(controls.target); } }
    applyShift();
  }
  const shift = { x: 0, y: 0 };
  function applyShift() { camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] = -shift.x; camera.projectionMatrix.elements[9] = -shift.y; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
  controls.addEventListener('start', () => { userMoved = true; });
  /* Nah-Ansicht im Hochformat: Die Kamera rückt näher und folgt der Figur, die gerade dran ist.
     So werden die Felder auf dem Handy etwa anderthalbmal so groß. Wer selbst dreht oder zoomt, behält seine Ansicht. */
  let follow = opts.follow !== false, focusTile = -1, camAnim = 0;
  const tall = () => (canvasEl.clientHeight || innerHeight) > (canvasEl.clientWidth || innerWidth) * 1.15; /* Hochformat: Nah-Ansicht möglich */
  const followActive = () => follow && !userMoved && !introRunning && tall();
  function focus(tile, dur) {
    if (!followActive() || tile < 0) return;
    focusTile = tile;
    const tg = tileGeo(tile), t1 = new THREE.Vector3(tg.x * 0.7, 0, tg.z * 0.7), p1 = home.pos.clone().multiplyScalar(0.66).add(t1);
    const p0 = camera.position.clone(), t0 = controls.target.clone(), id = ++camAnim;
    anim(dur || 0.7, t => { if (id !== camAnim || userMoved) return; const e = ease(t); controls.target.lerpVectors(t0, t1, e); camera.position.lerpVectors(p0, p1, e); });
  }
  function resetCamera() {
    camAnim++; focusTile = -1;
    userMoved = false; const p0 = camera.position.clone(), t0 = controls.target.clone();
    return anim(0.8, t => { const e = ease(t); camera.position.lerpVectors(p0, home.pos, e); controls.target.lerpVectors(t0, home.target, e); });
  }
  function intro() {
    introRunning = true; fit();
    const end = home.pos.clone(), sph = new THREE.Spherical().setFromVector3(end);
    return anim(2.6, t => {
      const e = ease(t), s = new THREE.Spherical(sph.radius * (1.6 - 0.6 * e), sph.phi + (1 - e) * 0.5, sph.theta - (1 - e) * 1.6);
      camera.position.setFromSpherical(s); controls.target.set(0, 0, 0);
    }).then(() => { introRunning = false; camera.position.copy(end); });
  }

  /* Antippen eines Feldes */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -H0);
  let down = null, onTile = null;
  canvasEl.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvasEl.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) { down = null; return; } down = null;
    const r = canvasEl.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); const p = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, p)) return;
    const t = tileAt(p.x, p.z); if (onTile) onTile(t);
  });
  function tileAt(x, z) {
    const h = S / 2; if (Math.abs(x) > h || Math.abs(z) > h) return -1;
    if (Math.abs(x) < h - C && Math.abs(z) < h - C) return -1;
    for (let i = 0; i < 40; i++) { const tg = tileGeo(i), along = tg.side % 2 === 0, hw = (along ? tg.w : C) / 2, hd = (along ? C : tg.w) / 2; if (Math.abs(x - tg.x) <= hw && Math.abs(z - tg.z) <= hd) return i; }
    return -1;
  }

  /* Vorschaubilder der Figuren (für Auswahl und Spielerleiste) */
  function thumbnails(ids, size) {
    size = size || 160;
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Scene(); sc.environment = scene.environment; sc.environmentIntensity = 0.9;
    sc.add(new THREE.HemisphereLight(0xfff1d6, 0x221a10, 1.2)); const dl = new THREE.DirectionalLight(0xffe7c2, 3); dl.position.set(-2, 4, 3); sc.add(dl);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(1.4, 1.25, 2.1); cam.lookAt(0, 0.38, 0);
    const out = {}, px = new Uint8Array(size * size * 4), c = canvas(size, size), g = c.getContext('2d'), img = g.createImageData(size, size);
    const prevTM = renderer.toneMapping;
    ids.forEach(id => {
      const t = buildToken(id); sc.add(t);
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
      for (let y = 0; y < size; y++) img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
      g.clearRect(0, 0, size, size); g.putImageData(img, 0, 0); out[id] = c.toDataURL('image/png');
      sc.remove(t);
    });
    renderer.setRenderTarget(null); renderer.setClearColor(0x060605, 1); renderer.toneMapping = prevTM; rt.dispose();
    return out;
  }

  /* Hauptschleife mit einfacher Leistungsanpassung */
  /* Ruhemodus: Ohne Animation und ohne Kamera-Bewegung reichen 30 Bilder pro Sekunde für das sanfte Leuchten –
     das halbiert auf 60-Hz-Geräten (und mehr auf 120-Hz-Handys) die Rechenlast und schont den Akku. */
  let last = performance.now(), fpsAcc = 0, fpsN = 0, fpsChecked = false, slow = 0, idleT = 0, acc = 0, busyUntil = 0;
  const wake = () => { busyUntil = performance.now() + 500; };
  controls.addEventListener('change', wake);
  ['pointerdown', 'pointermove', 'wheel', 'touchstart'].forEach(ev => canvasEl.addEventListener(ev, wake, { passive: true }));
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min(0.1, (now - last) / 1000); last = now;
    if (document.hidden) { acc = 0; return; }
    if (fpsChecked && !anims.length && !introRunning && now > busyUntil && acc < 1 / 31) return;
    const dt = Math.min(0.1, acc); acc = 0;
    for (let k = anims.length - 1; k >= 0; k--) { const a = anims[k]; a.t += dt; const u = Math.min(1, a.t / a.dur); a.fn(u, dt); if (u >= 1) { anims.splice(k, 1); a.res(); } }
    idleT += dt;
    if (Math.abs(camera.zoom - zoomTo) > 0.0005) camera.zoom += (zoomTo - camera.zoom) * (1 - Math.exp(-dt * 4));
    for (let k = 0; k < 2; k++) { const d = dice[k].position; setBlob(dieBlobs[k], d.x, d.y - H0 - 0.33, d.z); }
    players.forEach(P => {
      const on = P.i === active && !P.out, rp = P.root.position; P.blob.visible = P.root.visible && rp.y > H0 - 0.2; if (P.blob.visible) setBlob(P.blob, rp.x, rp.y - H0, rp.z);
      P.ring.material.opacity += ((on ? 0.55 + Math.sin(idleT * 3) * 0.25 : 0) - P.ring.material.opacity) * 0.15;
      if (on && !anims.length) P.token.position.y = 0.06 + Math.abs(Math.sin(idleT * 2.2)) * 0.08; else P.token.position.y += (0.06 - P.token.position.y) * 0.3;
      const fl = P.token.userData.flame; if (fl) fl.scale.y = 0.8 + Math.random() * 0.5;
    });
    if (pulseT >= 0) { pulseT += dt; hlMat.opacity = Math.max(0, 0.55 * (1 - pulseT / 1.4)); if (pulseT > 1.4) { pulseT = -1; if (hlTile === pulseTile) hlMat.opacity = 0; } }
    else if (hlTile >= 0 && sticky) hlMat.opacity = 0.28 + Math.sin(idleT * 3) * 0.1;
    ringKick = Math.max(0, ringKick - dt * 1.4); goldRing.material.opacity = Math.min(1, 0.35 + Math.sin(idleT * 1.5) * 0.15 + ringKick * 0.6); const rk = 1 + Math.sin(Math.min(1, ringKick) * Math.PI) * 0.12; goldRing.scale.set(rk, rk, 1);
    if (!introRunning) controls.update();
    applyShift();
    renderer.render(scene, camera);
    if (!fpsChecked && idleT > 1.5) { fpsAcc += dt; fpsN++; if (fpsAcc > 3) { fpsChecked = true; const fps = fpsN / fpsAcc; if (fps < 32 && quality > 0) setQuality(quality - 1, true); } }
    else if (fpsChecked && anims.length) { slow = dt > 1 / 27 ? slow + dt : Math.max(0, slow - dt * 2); if (slow > 5) { slow = 0; if (quality > 0) setQuality(quality - 1, true); else if (ratioCap > 0.75) { ratioCap = 0.75; fit(); } } } /* auch später im Spiel nachregeln */
  }
  let sticky = false;
  function select(i) { sticky = i >= 0; highlight(i); if (i >= 0) hlMat.opacity = 0.3; }
  function setQuality(q, auto) {
    quality = q; renderer.shadowMap.enabled = q > 0; key.castShadow = q > 0; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    fit(); if (opts.onQuality) opts.onQuality(q, auto);
  }
  addEventListener('resize', fit);
  fit(); requestAnimationFrame(frame);

  return {
    setState, setEdition, play, setPlayers, intro, resetCamera, select, thumbnails,
    setInsets(o) { insets = Object.assign(insets, o); fit(); },
    setFollow(on) { follow = !!on; if (!follow) return resetCamera(); userMoved = false; const P = players[active]; if (P) focus(P.tile, 0.7); },
    get follow() { return follow; }, get canFollow() { return tall(); },
    onTile(f) { onTile = f; },
    setRotate(on) { controls.enableRotate = !!on; },
    setMuted(m) { muted = !!m; },
    setQuality, get quality() { return quality; }
  };
}
