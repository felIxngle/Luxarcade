/* Kritzel-Party: wiederverwendbare Zeichenfläche (DOM + Canvas).
   - Feste Fläche 800×600 in einer eigenen Ebene (transparent), die Anzeige skaliert auf die Elementgröße (DPR-scharf).
   - Werkzeuge: 16 Farben, Pinsel S/M/L/XL, Füllen (Flood-Fill), Radierer, Rückgängig, Leeren.
   - Schalter: blind (Striche unsichtbar, nur der Cursor), onion (vorheriges Bild als Schatten).
   - Maus und Touch über Pointer Events, touch-action:none (die Seite scrollt beim Malen nicht).
   - Jede Eingabe wird ein Ereignis (codec.js). take() liefert die neuen Ereignisse für den Live-Strom,
     export() die kompakte Zeichnung für die Abgabe. Anzeige-Pads spielen fremde Ereignisse mit feed() ab.
   Das Ergebnis ist deterministisch: Abspielen derselben Ereignisse ergibt dasselbe Bild (auch Füllungen,
   weil sie auf der festen 800×600-Ebene berechnet werden). */
(function (root) {
'use strict';
const C = root.KritzelCodec, W = C.W, H = C.H;
const COLORS = ['#000000', '#ffffff', '#7f7f7f', '#c3c3c3', '#e53935', '#fb8c00', '#fdd835', '#7cb342', '#2e7d32', '#4fc3f7', '#1e88e5', '#3949ab', '#8e24aa', '#f06292', '#795548', '#f5c9a0'];
const CNAMES = ['Schwarz', 'Weiß', 'Grau', 'Hellgrau', 'Rot', 'Orange', 'Gelb', 'Hellgrün', 'Grün', 'Hellblau', 'Blau', 'Indigo', 'Lila', 'Rosa', 'Braun', 'Haut'];
const ERASER = 16, SIZES = [3, 7, 14, 28], SNAMES = ['S', 'M', 'L', 'XL'];
const MAX_OPS = 700, MAX_PTS = 9000;
const RGB = COLORS.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const mk = (tag, cls, par, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (par) par.appendChild(e); return e; };

/* Weicher Strich: Kurvenstück von Punkt k-1 nach k. Es hängt nur von schon bekannten Punkten ab, das Bild ist also gleich,
   egal in wie vielen Häppchen die Punkte ankommen. Scharfe Ecken (ab etwa 65°) bleiben Ecken. */
function curve(g, p, k) {
  const i = k * 2, x1 = p[i - 2], y1 = p[i - 1], x2 = p[i], y2 = p[i + 1];
  if (k < 2) { g.lineTo(x2, y2); return; }
  const ax = x1 - p[i - 4], ay = y1 - p[i - 3], bx = x2 - x1, by = y2 - y1, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
  if (la < 1 || lb < 1 || ax * bx + ay * by < .42 * la * lb) { g.lineTo(x2, y2); return; }
  const w = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) / 2, c = Math.cos(w), s = Math.sin(w), t = Math.min(lb, la * 2) / 3 / lb;
  g.bezierCurveTo(x1 + (bx * c + by * s) * t, y1 + (by * c - bx * s) * t, x2 - (bx * c - by * s) * t, y2 - (by * c + bx * s) * t, x2, y2);
}

/* ---------- Ebene: rendert Operationen auf 800×600 ---------- */
function Layer() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const ops = []; let open = null, pts = 0;
  function seg(op, from) {
    const p = op.p, n = p.length / 2;
    g.save();
    g.globalCompositeOperation = op.c === ERASER ? 'destination-out' : 'source-over';
    g.strokeStyle = g.fillStyle = op.c === ERASER ? '#000' : COLORS[op.c];
    g.lineWidth = SIZES[op.s]; g.lineCap = 'round'; g.lineJoin = 'round';
    if (n === 1) { g.beginPath(); g.arc(p[0], p[1], SIZES[op.s] / 2, 0, 7); g.fill(); }
    else { const s = Math.max(0, from - 1); g.beginPath(); g.moveTo(p[s * 2], p[s * 2 + 1]); for (let k = s + 1; k < n; k++) curve(g, p, k); g.stroke(); }
    g.restore();
  }
  function fill(x, y, c) {
    const img = g.getImageData(0, 0, W, H), d = img.data, i0 = (y * W + x) * 4, [fr, fg, fb] = RGB[c];
    const ta = d[i0 + 3], tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], clear = ta < 128;
    if (!clear && Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 8) return;
    const same = i => clear ? d[i + 3] < 128 : d[i + 3] >= 128 && Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) <= 90;
    const mask = new Uint8Array(W * H), stack = [x, y];
    while (stack.length) {
      const sy = stack.pop(), sx = stack.pop();
      let l = sx; while (l > 0 && !mask[sy * W + l - 1] && same((sy * W + l - 1) * 4)) l--;
      let r = sx; while (r < W - 1 && !mask[sy * W + r + 1] && same((sy * W + r + 1) * 4)) r++;
      for (let k = l; k <= r; k++) {
        const j = sy * W + k; if (mask[j]) continue; mask[j] = 1;
        if (sy > 0 && !mask[j - W] && same((j - W) * 4)) stack.push(k, sy - 1);
        if (sy < H - 1 && !mask[j + W] && same((j + W) * 4)) stack.push(k, sy + 1);
      }
    }
    /* Füllfarbe „unter“ halbtransparente Kantenpixel legen (gegen helle Säume an Strichrändern) */
    const under = i => { const a = d[i + 3] / 255; d[i] = d[i] * a + fr * (1 - a); d[i + 1] = d[i + 1] * a + fg * (1 - a); d[i + 2] = d[i + 2] * a + fb * (1 - a); d[i + 3] = 255; };
    for (let j = 0; j < mask.length; j++) {
      if (!mask[j]) continue;
      const i = j * 4;
      if (clear) under(i); else { d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255; }
      if (clear) { const xx = j % W; for (const n of [xx > 0 ? j - 1 : -1, xx < W - 1 ? j + 1 : -1, j - W, j + W]) if (n >= 0 && n < mask.length && !mask[n] && d[n * 4 + 3] < 255) { mask[n] = 2; under(n * 4); } }
    }
    g.putImageData(img, 0, 0);
  }
  function render(op) { if (op.t === 's') seg(op, 0); else if (op.t === 'f') fill(op.x, op.y, op.c); else if (op.t === 'c') g.clearRect(0, 0, W, H); }
  function rebuild() { g.clearRect(0, 0, W, H); pts = 0; for (const op of ops) { render(op); if (op.t === 's') pts += op.p.length / 2; } }
  return {
    cv, ops,
    get pts() { return pts; },
    apply(e) {
      if (e.t === 'b') { open = { t: 's', c: e.c, s: e.s, p: [e.x, e.y] }; ops.push(open); pts++; seg(open, 0); }
      else if (e.t === 'l') { if (!open) return; const from = open.p.length / 2; for (const v of e.p) open.p.push(v); pts += e.p.length / 2; seg(open, from); }
      else if (e.t === 'f') { open = null; const op = { t: 'f', c: e.c, x: e.x, y: e.y }; ops.push(op); fill(e.x, e.y, e.c); }
      else if (e.t === 'c') { open = null; ops.push({ t: 'c' }); g.clearRect(0, 0, W, H); }
      else if (e.t === 'u') { open = null; if (ops.length) { ops.pop(); rebuild(); } }
    },
    reset() { ops.length = 0; open = null; pts = 0; g.clearRect(0, 0, W, H); }
  };
}

/* ---------- Bild-Cache für Auswertung/Vorschau ---------- */
const imgCache = new Map();
function image(enc) {
  if (!enc) return null;
  if (imgCache.has(enc)) { const v = imgCache.get(enc); imgCache.delete(enc); imgCache.set(enc, v); return v; }
  const d = C.decode(enc); if (!d) return null;
  const L = Layer(); for (const e of C.compact(C.ops(d.evs))) L.apply(e);
  imgCache.set(enc, L.cv); if (imgCache.size > 80) imgCache.delete(imgCache.keys().next().value);
  return L.cv;
}
/* Wiedergabe Strich für Strich (Auswertung): step(n) zeichnet die nächsten n Punkte, liefert true wenn fertig. */
function player(enc) {
  const d = enc ? C.decode(enc) : null, evs = d ? C.compact(C.ops(d.evs)) : [], L = Layer();
  let i = 0, k = 0; const total = evs.reduce((a, e) => a + (e.t === 'l' ? e.p.length / 2 : 1), 0);
  return {
    cv: L.cv, total,
    step(n) {
      while (n > 0 && i < evs.length) {
        const e = evs[i];
        if (e.t === 'l') { const take = Math.min(n * 2, e.p.length - k); L.apply({ t: 'l', p: e.p.slice(k, k + take) }); k += take; n -= take / 2; if (k >= e.p.length) { i++; k = 0; } }
        else { L.apply(e); i++; n--; }
      }
      return i >= evs.length;
    },
    finish() { this.step(1e9); }
  };
}
/* Zeichnet eine Ebene (oder nichts) mit weißem Grund in eine Anzeige-Canvas, die ihre CSS-Größe übernimmt. */
function paint(cv, src, o) {
  o = o || {};
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  if (o.under) { g.globalAlpha = o.underAlpha || .28; g.drawImage(o.under, 0, 0, w, h); g.globalAlpha = 1; }
  if (src) { g.globalAlpha = o.alpha == null ? 1 : o.alpha; g.drawImage(src, 0, 0, w, h); g.globalAlpha = 1; }
  if (o.src2) { g.globalAlpha = o.alpha2; g.drawImage(o.src2, 0, 0, w, h); g.globalAlpha = 1; }
}

/* ---------- Zeichenfläche mit Werkzeugen ---------- */
const ICON = {
  pen: '<svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  fill: '<svg viewBox="0 0 24 24"><path d="M5 11l7-7 7 7-7 7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M19 15c1 1.6 1.6 2.6 1.6 3.4a1.6 1.6 0 0 1-3.2 0c0-.8.6-1.8 1.6-3.4z" fill="currentColor"/></svg>',
  erase: '<svg viewBox="0 0 24 24"><path d="M8 20h11M4.5 14.5l8-8 6 6-6.5 6.5H8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -3)"/></svg>',
  clear: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'
};
/**
 * @param {{edit?:boolean, blind?:boolean, onion?:string, tools?:boolean, onChange?:()=>void, onFull?:()=>void}} o
 */
function create(o) {
  o = o || {};
  const L = Layer(), el = mk('div', 'kz-pad' + (o.edit ? ' edit' : '') + (o.blind ? ' blind' : ''));
  const board = mk('div', 'kz-board', el), cv = mk('canvas', 'kz-cv', board);
  const under = o.onion ? image(o.onion) : null;
  let out = [], color = 0, size = 1, tool = 'pen', drawing = null, cur = null, dirty = false, alive = true, locked = false;
  if (o.blind) mk('div', 'kz-blindtag', board, 'Blindflug – deine Striche bleiben unsichtbar');
  function redraw() {
    dirty = false; paint(cv, o.blind ? null : L.cv, { under });
    if (cur && o.edit && !locked) {
      const g = cv.getContext('2d'), sx = cv.width / W, r = Math.max(2.5, SIZES[size] * sx / 2);
      g.beginPath(); g.arc(cur.x * sx, cur.y * sx, r, 0, 7);
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(0,0,0,.55)'; g.stroke();
      if (o.blind || cur.touch) { g.fillStyle = tool === 'erase' ? 'rgba(255,255,255,.8)' : COLORS[color]; g.globalAlpha = o.blind ? .9 : .35; g.fill(); g.globalAlpha = 1; }
    }
  }
  /* kurzer Ring an der Stelle, an der gefüllt wurde; Tupfer an Farbe und Pinsel beim Umschalten */
  const calm = (() => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } })();
  function splash(p, col) { if (calm) return; const i = mk('i', 'kz-splash', board); i.style.left = p.x / W * 100 + '%'; i.style.top = p.y / H * 100 + '%'; i.style.borderColor = col === '#ffffff' ? '#c3c3c3' : col; setTimeout(() => i.remove(), 520); }
  const nudge = b => { if (calm || !b.animate) return; b.animate([{ transform: 'scale(.82)' }, { transform: 'scale(1.16)', offset: .55 }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }); };
  const mark = () => { if (!dirty) { dirty = true; requestAnimationFrame(() => alive && redraw()); } };
  new ResizeObserver(mark).observe(board);
  function push(e) {
    L.apply(e);
    const last = out[out.length - 1];
    if (e.t === 'l' && last && last.t === 'l') for (const v of e.p) last.p.push(v); else out.push(e.t === 'l' ? { t: 'l', p: e.p.slice() } : e);
    mark(); if (o.onChange) o.onChange();
  }
  const pos = ev => { const r = cv.getBoundingClientRect(); return { x: Math.max(0, Math.min(W - 1, Math.round((ev.clientX - r.left) / r.width * W))), y: Math.max(0, Math.min(H - 1, Math.round((ev.clientY - r.top) / r.height * H))), touch: ev.pointerType !== 'mouse' }; };
  const full = () => L.ops.length >= MAX_OPS || L.pts >= MAX_PTS;
  if (o.edit) {
    cv.addEventListener('pointerdown', ev => {
      if (locked || ev.button > 0) return;
      ev.preventDefault(); const p = pos(ev); cur = p;
      if (full()) { if (o.onFull) o.onFull(); return; }
      if (tool === 'fill') { push({ t: 'f', c: color, x: p.x, y: p.y }); splash(p, COLORS[color]); return; }
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      drawing = { id: ev.pointerId, x: p.x, y: p.y };
      push({ t: 'b', c: tool === 'erase' ? ERASER : color, s: size, x: p.x, y: p.y });
    });
    cv.addEventListener('pointermove', ev => {
      const list = drawing && ev.pointerId === drawing.id && ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
      const pts = [];
      for (const e2 of (list.length ? list : [ev])) {
        const p = pos(e2); cur = p;
        if (!drawing || ev.pointerId !== drawing.id || locked) continue;
        if (Math.hypot(p.x - drawing.x, p.y - drawing.y) < 2) continue;
        if (L.pts + pts.length / 2 >= MAX_PTS) break;
        pts.push(p.x, p.y); drawing.x = p.x; drawing.y = p.y;
      }
      if (pts.length) push({ t: 'l', p: pts }); else mark();
    });
    const end = ev => { if (drawing && ev.pointerId === drawing.id) drawing = null; if (ev.pointerType !== 'mouse') cur = null; mark(); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', ev => { if (!drawing) { cur = null; mark(); } });
  }
  /* Werkzeugleiste */
  let tb = null;
  const sync = () => {
    if (!tb) return;
    tb.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', tool !== 'erase' && +b.dataset.c === color));
    tb.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', +b.dataset.s === size));
    tb.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tool));
    tb.style.setProperty('--pinsel', COLORS[color]); /* Pinselpunkte und Stift zeigen die gewählte Farbe */
  };
  if (o.edit && o.tools !== false) {
    tb = mk('div', 'kz-tools', el);
    const pal = mk('div', 'kz-pal', tb);
    COLORS.forEach((c, i) => { const b = mk('button', 'kz-sw', pal); b.type = 'button'; b.dataset.c = i; b.style.background = c; b.title = CNAMES[i]; b.setAttribute('aria-label', 'Farbe ' + CNAMES[i]); b.onclick = () => { color = i; if (tool === 'erase') tool = 'pen'; sync(); nudge(b); }; });
    const row = mk('div', 'kz-trow', tb);
    SIZES.forEach((s, i) => { const b = mk('button', 'kz-sz', row); b.type = 'button'; b.dataset.s = i; b.title = 'Pinsel ' + SNAMES[i]; b.setAttribute('aria-label', 'Pinselgröße ' + SNAMES[i]); const d = mk('i', '', b); d.style.width = d.style.height = Math.min(22, 4 + s * .7) + 'px'; mk('span', '', b, SNAMES[i]); b.onclick = () => { size = i; sync(); nudge(b.firstChild); }; });
    const tool_ = (id, label) => { const b = mk('button', 'kz-tb', row); b.type = 'button'; b.dataset.t = id; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = ICON[id]; b.onclick = () => { tool = id; sync(); nudge(b.firstChild); }; };
    tool_('pen', 'Stift'); tool_('fill', 'Füllen'); tool_('erase', 'Radierer');
    const act = (id, label, fn) => { const b = mk('button', 'kz-tb', row); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = ICON[id]; b.onclick = () => { if (!locked) { fn(); nudge(b.firstChild); } }; };
    act('undo', 'Rückgängig (Strg+Z)', () => api.undo());
    act('clear', 'Alles leeren', () => api.clear());
    sync();
  }
  const api = {
    el, board, cv,
    /** neue Ereignisse seit dem letzten take() (für den Live-Strom) */
    take() { const r = out; out = []; return r; },
    /** kompakte Zeichnung für die Abgabe ('' = leer) */
    export() { const evs = C.compact(L.ops); return evs.length ? C.encode(evs) : ''; },
    feed(evs) { for (const e of evs) L.apply(e); mark(); },
    load(enc) { L.reset(); const d = enc ? C.decode(enc) : null; if (d) for (const e of d.evs) L.apply(e); mark(); },
    undo() { if (L.ops.length) push({ t: 'u' }); },
    clear() { if (L.ops.length && L.ops[L.ops.length - 1].t !== 'c') push({ t: 'c' }); },
    lock(v) { locked = !!v; el.classList.toggle('locked', locked); drawing = null; mark(); },
    get empty() { return C.compact(L.ops).length === 0; },
    reveal() { o.blind = false; el.classList.remove('blind'); const t = board.querySelector('.kz-blindtag'); if (t) t.remove(); mark(); },
    destroy() { alive = false; el.remove(); }
  };
  return api;
}
root.KritzelPad = { create, image, player, paint, COLORS, SIZES, W, H };
})(this);
