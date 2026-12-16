/* Lux Estate – zehn Spielfiguren als prozedurale 3D-Modelle (keine fremden Assets nötig). Jede Figur ist ca. 0,9 Einheiten hoch. */
import * as THREE from '../vendor/three-lux.js';

let M = null;
export function materials() {
  if (M) return M;
  const std = o => new THREE.MeshStandardMaterial(o), phys = o => new THREE.MeshPhysicalMaterial(o);
  M = {
    chrome: std({ color: 0xdfe3e8, metalness: 1, roughness: 0.16 }),
    silver: std({ color: 0xc9ccd1, metalness: 1, roughness: 0.3 }),
    brushed: std({ color: 0xb8bcc2, metalness: 1, roughness: 0.42 }),
    gold: std({ color: 0xe2b860, metalness: 1, roughness: 0.22 }),
    roseGold: std({ color: 0xe6a98a, metalness: 1, roughness: 0.25 }),
    black: phys({ color: 0x0c0c0e, metalness: 0.2, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
    rubber: std({ color: 0x141416, metalness: 0, roughness: 0.85 }),
    glass: phys({ color: 0x0e1418, metalness: 0.1, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 }),
    white: phys({ color: 0xf3efe6, metalness: 0, roughness: 0.4, clearcoat: 0.5 }),
    pearl: phys({ color: 0xe9ecef, metalness: 0.35, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.4 }),
    red: phys({ color: 0xb3121f, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }),
    diamond: phys({ color: 0xe8f6ff, metalness: 0, roughness: 0, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8, envMapIntensity: 2.6, flatShading: true }),
    led: new THREE.MeshBasicMaterial({ color: 0xfff1c4 }),
    ledRed: new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
    flame: new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  };
  return M;
}

const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
function extrude(pts, depth, bevel = 0.03, curve) {
  const sh = new THREE.Shape();
  if (curve) curve(sh); else { sh.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(([x, y]) => sh.lineTo(x, y)); sh.closePath(); }
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -depth / 2); g.computeVertexNormals();
  return g;
}
function wheel(r, w, m, rim) {
  const g = new THREE.Group();
  const tyre = mesh(new THREE.TorusGeometry(r * 0.78, r * 0.26, 14, 32), m.rubber); g.add(tyre);
  const hub = mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, w * 0.7, 24), rim || m.chrome); hub.rotation.x = Math.PI / 2; g.add(hub);
  tyre.scale.z = w / (r * 0.5);
  return g;
}

const BUILD = {
  ecar(m) {
    const g = new THREE.Group();
    const body = mesh(extrude(null, 0.36, 0.05, s => {
      s.moveTo(-0.44, 0.08); s.lineTo(0.44, 0.08); s.quadraticCurveTo(0.5, 0.1, 0.5, 0.2); s.quadraticCurveTo(0.49, 0.27, 0.36, 0.29);
      s.quadraticCurveTo(0.2, 0.31, 0.1, 0.42); s.quadraticCurveTo(-0.08, 0.47, -0.22, 0.42); s.quadraticCurveTo(-0.38, 0.36, -0.46, 0.28); s.quadraticCurveTo(-0.5, 0.2, -0.44, 0.08);
    }), m.pearl);
    g.add(body);
    const cabin = mesh(extrude(null, 0.3, 0.03, s => { s.moveTo(-0.33, 0.3); s.lineTo(0.2, 0.3); s.quadraticCurveTo(0.1, 0.41, -0.06, 0.44); s.quadraticCurveTo(-0.22, 0.42, -0.33, 0.3); }), m.glass);
    cabin.position.y = 0.005; g.add(cabin);
    [[-0.29, 0.21], [0.3, 0.21], [-0.29, -0.21], [0.3, -0.21]].forEach(([x, z]) => { const w = wheel(0.11, 0.08, m); w.position.set(x, 0.11, z); g.add(w); });
    const lb = mesh(new THREE.BoxGeometry(0.02, 0.025, 0.32), m.led, 0.53, 0.2, 0); g.add(lb);
    const tl = mesh(new THREE.BoxGeometry(0.02, 0.025, 0.34), m.ledRed, -0.5, 0.24, 0); g.add(tl);
    g.scale.setScalar(1.25); return g;
  },
  sport(m) {
    const g = new THREE.Group();
    const body = mesh(extrude(null, 0.38, 0.04, s => {
      s.moveTo(-0.5, 0.08); s.lineTo(0.48, 0.08); s.quadraticCurveTo(0.56, 0.1, 0.54, 0.15); s.lineTo(0.2, 0.24);
      s.quadraticCurveTo(0.02, 0.36, -0.16, 0.32); s.lineTo(-0.42, 0.26); s.quadraticCurveTo(-0.54, 0.22, -0.5, 0.08);
    }), m.red);
    g.add(body);
    const glass = mesh(extrude(null, 0.3, 0.02, s => { s.moveTo(0.16, 0.25); s.quadraticCurveTo(0.02, 0.35, -0.14, 0.31); s.lineTo(-0.3, 0.27); s.lineTo(0.16, 0.25); }), m.glass); g.add(glass);
    const wing = mesh(new THREE.BoxGeometry(0.12, 0.02, 0.44), m.black, -0.46, 0.34, 0); g.add(wing);
    [-0.13, 0.13].forEach(z => g.add(mesh(new THREE.BoxGeometry(0.03, 0.08, 0.03), m.black, -0.45, 0.29, z)));
    [[-0.32, 0.22], [0.32, 0.22], [-0.32, -0.22], [0.32, -0.22]].forEach(([x, z]) => { const w = wheel(0.105, 0.09, m, m.gold); w.position.set(x, 0.105, z); g.add(w); });
    g.add(mesh(new THREE.BoxGeometry(0.02, 0.02, 0.3), m.led, 0.555, 0.13, 0));
    g.scale.setScalar(1.25); return g;
  },
  scooter(m) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(0.62, 0.05, 0.16), m.black, 0, 0.13, 0));
    g.add(mesh(new THREE.BoxGeometry(0.58, 0.012, 0.13), m.rubber, 0, 0.162, 0));
    const stem = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.78, 16), m.chrome); stem.position.set(0.3, 0.5, 0); stem.rotation.z = -0.2; g.add(stem);
    const bar = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 16), m.chrome); bar.rotation.x = Math.PI / 2; bar.position.set(0.38, 0.88, 0); g.add(bar);
    [-0.2, 0.2].forEach(z => { const grip = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 12), m.rubber); grip.rotation.x = Math.PI / 2; grip.position.set(0.38, 0.88, z); g.add(grip); });
    const lamp = mesh(new THREE.SphereGeometry(0.035, 16, 12), m.led, 0.41, 0.74, 0); g.add(lamp);
    const w1 = wheel(0.11, 0.06, m, m.gold); w1.position.set(0.31, 0.11, 0); g.add(w1);
    const w2 = wheel(0.11, 0.06, m, m.gold); w2.position.set(-0.3, 0.11, 0); g.add(w2);
    const fender = mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 20, Math.PI * 0.8), m.black); fender.position.set(-0.3, 0.11, 0); fender.rotation.z = 0.3; g.add(fender);
    g.scale.setScalar(1.05); return g;
  },
  sneaker(m) {
    const g = new THREE.Group();
    const sole = mesh(extrude(null, 0.3, 0.03, s => { s.moveTo(-0.42, 0); s.lineTo(0.38, 0); s.quadraticCurveTo(0.5, 0.01, 0.47, 0.08); s.lineTo(-0.44, 0.1); s.quadraticCurveTo(-0.5, 0.05, -0.42, 0); }), m.white);
    g.add(sole);
    const upper = mesh(extrude(null, 0.27, 0.06, s => {
      s.moveTo(-0.42, 0.09); s.lineTo(0.44, 0.08); s.quadraticCurveTo(0.46, 0.2, 0.3, 0.22); s.quadraticCurveTo(0.12, 0.26, 0.0, 0.36);
      s.lineTo(-0.2, 0.5); s.quadraticCurveTo(-0.34, 0.56, -0.4, 0.48); s.quadraticCurveTo(-0.48, 0.3, -0.42, 0.09);
    }), m.chrome);
    g.add(upper);
    const swoosh = mesh(new THREE.TorusGeometry(0.2, 0.014, 8, 24, Math.PI * 0.7), m.gold); swoosh.position.set(-0.02, 0.2, 0.165); swoosh.rotation.z = Math.PI * 1.08; g.add(swoosh);
    const sw2 = swoosh.clone(); sw2.position.z = -0.165; g.add(sw2);
    for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8), m.white); l.rotation.x = Math.PI / 2; l.position.set(0.12 - i * 0.07, 0.27 + i * 0.045, 0); g.add(l); }
    const heel = mesh(new THREE.BoxGeometry(0.06, 0.12, 0.2), m.gold, -0.44, 0.38, 0); g.add(heel);
    g.scale.setScalar(1.15); return g;
  },
  hat(m) {
    const g = new THREE.Group();
    g.add(mesh(lathe([[0, 0.0], [0.42, 0.0], [0.47, 0.02], [0.48, 0.05], [0.44, 0.06], [0.27, 0.065], [0.26, 0.09], [0.27, 0.62], [0.28, 0.66], [0.2, 0.68], [0, 0.68]]), m.gold));
    g.add(mesh(new THREE.CylinderGeometry(0.276, 0.27, 0.12, 48, 1, true), m.black, 0, 0.16, 0));
    const buckle = mesh(new THREE.BoxGeometry(0.02, 0.09, 0.1), m.silver, 0.275, 0.16, 0); g.add(buckle);
    g.scale.setScalar(1.15); return g;
  },
  duck(m) {
    const g = new THREE.Group();
    const body = mesh(new THREE.SphereGeometry(0.3, 40, 28), m.gold); body.scale.set(1.25, 0.85, 1); body.position.y = 0.26; g.add(body);
    const tail = mesh(new THREE.ConeGeometry(0.12, 0.25, 24), m.gold); tail.rotation.z = Math.PI / 2 + 0.6; tail.position.set(-0.36, 0.4, 0); g.add(tail);
    const head = mesh(new THREE.SphereGeometry(0.18, 36, 24), m.gold, 0.18, 0.62, 0); g.add(head);
    const beak = mesh(new THREE.SphereGeometry(0.09, 24, 16), m.roseGold); beak.scale.set(1.4, 0.45, 1); beak.position.set(0.35, 0.6, 0); g.add(beak);
    [-0.09, 0.09].forEach(z => g.add(mesh(new THREE.SphereGeometry(0.025, 12, 8), m.black, 0.3, 0.68, z)));
    const wing = mesh(new THREE.SphereGeometry(0.16, 24, 16), m.gold); wing.scale.set(1.3, 0.6, 0.3); [-0.27, 0.27].forEach(z => { const w = wing.clone(); w.position.set(-0.05, 0.32, z); g.add(w); });
    g.scale.setScalar(1.1); return g;
  },
  watch(m) {
    const g = new THREE.Group();
    const strap = mesh(new THREE.TorusGeometry(0.27, 0.045, 12, 40), m.black); strap.scale.z = 2.2; strap.position.y = 0.32; g.add(strap);
    const caseG = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 48), m.gold); caseG.rotation.x = Math.PI / 2; caseG.position.set(0, 0.32, 0.075); g.add(caseG);
    const bezel = mesh(new THREE.TorusGeometry(0.19, 0.02, 10, 48), m.gold, 0, 0.32, 0.13); g.add(bezel);
    const face = mesh(new THREE.CircleGeometry(0.17, 48), m.black, 0, 0.32, 0.127); g.add(face);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, tk = mesh(new THREE.BoxGeometry(0.012, i % 3 ? 0.025 : 0.04, 0.005), m.gold, Math.sin(a) * 0.14, 0.32 + Math.cos(a) * 0.14, 0.13); tk.rotation.z = -a; g.add(tk); }
    const h1 = mesh(new THREE.BoxGeometry(0.014, 0.09, 0.006), m.gold, 0.02, 0.36, 0.133); h1.rotation.z = -0.5; g.add(h1);
    const h2 = mesh(new THREE.BoxGeometry(0.01, 0.13, 0.006), m.silver, -0.04, 0.37, 0.136); h2.rotation.z = 0.6; g.add(h2);
    const crown = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 16), m.gold); crown.rotation.z = Math.PI / 2; crown.position.set(0.22, 0.32, 0.075); g.add(crown);
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.06, 40), m.gold, 0, 0.03, 0));
    g.scale.setScalar(1.2); return g;
  },
  rocket(m) {
    const g = new THREE.Group();
    g.add(mesh(lathe([[0, 0.1], [0.12, 0.1], [0.15, 0.18], [0.16, 0.42], [0.14, 0.58], [0.1, 0.7], [0.05, 0.8], [0, 0.84]]), m.chrome));
    g.add(mesh(lathe([[0.1, 0.7], [0.05, 0.8], [0, 0.85], [0, 0.66], [0.141, 0.58]]), m.gold));
    const win = mesh(new THREE.SphereGeometry(0.06, 24, 16), m.glass, 0, 0.48, 0.135); win.scale.z = 0.5; g.add(win);
    const ring = mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 24), m.gold, 0, 0.48, 0.14); g.add(ring);
    const fin = extrude([[0, 0], [0.16, -0.06], [0.18, 0.06], [0, 0.22]], 0.02, 0.01);
    for (let i = 0; i < 3; i++) { const f = mesh(fin, m.red); const a = i / 3 * Math.PI * 2; f.position.set(Math.sin(a) * 0.13, 0.12, Math.cos(a) * 0.13); f.rotation.y = a - Math.PI / 2; g.add(f); }
    const nozzle = mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.06, 24), m.brushed, 0, 0.07, 0); g.add(nozzle);
    const flame = mesh(new THREE.ConeGeometry(0.075, 0.18, 20), m.flame); flame.rotation.x = Math.PI; flame.position.y = -0.02; flame.castShadow = false; flame.name = 'flame'; g.add(flame);
    g.position.y = 0.05; const w = new THREE.Group(); w.add(g); w.scale.setScalar(1.05); return w;
  },
  diamond(m) {
    const g = new THREE.Group();
    const gem = mesh(lathe([[0, 0.0], [0.3, 0.32], [0.3, 0.36], [0.2, 0.46], [0, 0.46]], 8), m.diamond); gem.position.y = 0.12; g.add(gem);
    g.add(mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.12, 32), m.gold, 0, 0.06, 0));
    const r1 = mesh(new THREE.TorusGeometry(0.1, 0.015, 8, 32), m.gold, 0, 0.13, 0); r1.rotation.x = Math.PI / 2; g.add(r1);
    g.scale.setScalar(1.25); return g;
  },
  king(m) {
    const g = new THREE.Group();
    g.add(mesh(lathe([[0, 0], [0.24, 0], [0.25, 0.04], [0.21, 0.07], [0.2, 0.1], [0.14, 0.14], [0.1, 0.3], [0.085, 0.48], [0.14, 0.5], [0.14, 0.53], [0.1, 0.55], [0.15, 0.68], [0.12, 0.71], [0, 0.72]]), m.black));
    const r1 = mesh(new THREE.TorusGeometry(0.205, 0.018, 10, 40), m.gold, 0, 0.09, 0); r1.rotation.x = Math.PI / 2; g.add(r1);
    const r2 = mesh(new THREE.TorusGeometry(0.135, 0.014, 10, 40), m.gold, 0, 0.515, 0); r2.rotation.x = Math.PI / 2; g.add(r2);
    g.add(mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), m.gold, 0, 0.8, 0));
    g.add(mesh(new THREE.BoxGeometry(0.12, 0.04, 0.04), m.gold, 0, 0.82, 0));
    g.scale.setScalar(1.15); return g;
  }
};

export function buildToken(id) {
  const m = materials();
  const fn = BUILD[id] || BUILD.hat;
  const inner = fn(m);
  const g = new THREE.Group(); g.add(inner); g.userData.inner = inner; g.userData.id = id;
  inner.traverse(o => { if (o.name === 'flame') g.userData.flame = o; });
  return g;
}
