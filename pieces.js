// pieces.js — 共享纸件库：调色板、绘图辅助、包装纸、纸艺主角、盒中盒、告示牌、圣诞树、广场角色。
// 由 scene.js（影片版）机械拆分而来，影片页与交互页共用；影片时间线与交互逻辑都不写在这里。
import * as THREE from 'three';
import * as P2 from './lib/paperkit-2d.js';
import { makeCard, prismFold, boxFold, hinge } from './lib/paperkit-3d.js';
import { FlapSpring } from './lib/paper-motion.js';

export const PI = Math.PI, TAU = PI * 2;
export const { rng, mix, rgba } = P2;
export const D = P2.draw2;

export const C = {
  snow: '#f0ecf1', snowShade: '#dcd9ea', snowCap: '#fcfbfd', stone: '#f3e8d6',
  pineDark: '#244a3a', pine: '#2f5f48', pineMid: '#3d7257', pineLight: '#55906d',
  red: '#c6382f', redDark: '#9e2b29', redLight: '#dd5d4e',
  gold: '#e3ae45', goldPale: '#f6e09c', goldDark: '#b9842e',
  pink: '#e9a7b6', pinkPale: '#f5d6dd', pinkDeep: '#cf7890',
  cream: '#f7eeda', white: '#fbf8f1',
  teal: '#3e8f8a', tealPale: '#8cc4bb',
  cocoa: '#6b4632', cocoaLight: '#9a6846',
  ink: '#35222b', navy: '#2f3d6b', lilac: '#b9b4dc',
  ginger: '#b06f42', gingerDark: '#7a4626',
};

export const TREE = { x: -4.2, z: -10.5 }, GUEST = { x: 0.6, z: -4.8 }, GIFT = { x: 3.9, z: -3.6 };
export const HOUSE = { x: 16, z: -15.5, yaw: -0.4 }, GATE = { x: 4, z: -25 };
export const PATH = P2.pathLine([[13, 13], [10, 6.5], [6.2, 1.8], [2.6, -1.4], [-1.2, -5.6]], { step: 0.5 });

// ------------------------------------------------------------------------------------------------ small drawing helpers
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const pathOf = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
export const fillPoly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
export const circ = (g, x, y, r) => D.ell(g, x, y, r, r);
export function roundPoly(pts, d) {           // cut every corner by d and round it: chunky, never pointy
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    const l0 = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const a = [p1[0] + (p0[0] - p1[0]) * Math.min(0.5, d / l0), p1[1] + (p0[1] - p1[1]) * Math.min(0.5, d / l0)];
    const b = [p1[0] + (p2[0] - p1[0]) * Math.min(0.5, d / l2), p1[1] + (p2[1] - p1[1]) * Math.min(0.5, d / l2)];
    for (let k = 0; k <= 4; k++) { const t = k / 4, m = 1 - t; out.push([m * m * a[0] + 2 * m * t * p1[0] + t * t * b[0], m * m * a[1] + 2 * m * t * p1[1] + t * t * b[1]]); }
  }
  return out;
}
export function starPts(cx, cy, R, r, n = 5, rot = PI / 2) { const o = []; for (let i = 0; i < n * 2; i++) { const a = rot + (i * PI) / n, rr = i % 2 ? r : R; o.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } return o; }
export const BOW_L = roundPoly([[0, 0.13], [-0.5, 0.38], [-0.54, -0.22], [0, -0.1]], 0.1), BOW_R = BOW_L.map(([x, y]) => [-x, y]).reverse();
export function bowAt(g, x, y, s, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); fillPoly(g, BOW_L); fillPoly(g, BOW_R); g.restore(); }
export function sparkle(g, x, y, s, rot = 0) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + (i * PI) / 4, rr = i % 2 ? s * 0.36 : s; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
export const grain = (P) => P.marks('dot', { color: '#2a1608', alpha: 0.1, size: 0.03, density: 0.4 });

// ------------------------------------------------------------------------------------------------ wrapping paper
export function pattern(P, pat, col) {
  const b = P.box, U = Math.min(b.w, b.h), r = P.r;
  if (pat === 'dots') P.draw((g) => { g.fillStyle = col; const s = U / 4.2; for (let y = b.y0 + s * 0.5, row = 0; y < b.y1 + s; y += s * 0.72, row++) for (let x = b.x0 + (row % 2 ? s * 0.5 : 0); x < b.x1 + s; x += s) circ(g, x, y, s * 0.17); });
  else if (pat === 'stripe') P.draw((g) => { g.fillStyle = col; const s = U / 4.5; for (let x = b.x0 - s, k = 0; x < b.x1 + s; x += s, k++) if (k % 2) g.fillRect(x, b.y0 - 0.1, s, b.h + 0.2); });
  else if (pat === 'stars') P.draw((g) => { g.fillStyle = col; const s = U / 3.4; for (let y = b.y0 + s * 0.5, row = 0; y < b.y1 + s; y += s * 0.8, row++) for (let x = b.x0 + (row % 2 ? s * 0.5 : 0); x < b.x1 + s; x += s) sparkle(g, x, y, s * 0.3, r() * 0.5); });
}
export const wrapPaint = (bg, pat, patCol, rib, ribW = 0.28) => (P) => {
  P.fill(bg); pattern(P, pat, patCol);
  const cx = (P.box.x0 + P.box.x1) / 2;
  P.layer(P2.shape.rect(ribW, P.box.h).map(([x, y]) => [x + cx, y]), rib, { rim: 0, depth: 0.7 });
  grain(P);
};
export const lidPaint = (bg, pat, patCol, rib, ribW = 0.28) => (P) => {
  P.fill(bg); pattern(P, pat, patCol);
  const cx = (P.box.x0 + P.box.x1) / 2, cy = (P.box.y0 + P.box.y1) / 2;
  P.layer(P2.shape.rect(P.box.w, ribW).map(([x, y]) => [x, y + cy]), rib, { rim: 0, depth: 0.7 });
  P.layer(P2.shape.rect(ribW, P.box.h).map(([x, y]) => [x + cx, y]), rib, { rim: 0, depth: 0.7 });
};
export function bowPiece(col = C.red, knot = C.redDark) {
  return P2.drawnPiece((g, ink) => {
    g.save(); g.translate(0, 0.24); g.fillStyle = ink(col); fillPoly(g, BOW_L); fillPoly(g, BOW_R); g.restore();
    g.fillStyle = ink(knot); D.ell(g, 0, 0.25, 0.15, 0.17);
  }, { w: 1.3, h: 0.8, res: 110, name: 'bow' });
}
export function giftBox(H, x, z, { w = 1.4, h = 1.1, wrap, lid, bow = null, yaw = null, seed = 1, bowS = 0.85 }) {
  const o = H.cardOpts(x, z, 1);
  const node = prismFold([[-w / 2, w / 2], [w / 2, w / 2], [w / 2, -w / 2], [-w / 2, -w / 2]], { h, roof: 'flat', paper: H.paper, seed, thickness: 0.08, edgeWidth: 0.08, center: true, paints: { wall: wrap, roof: lid }, print: o });
  if (bow) { const b = makeCard(bow[0], { ...o, paper: H.paper, thickness: 0.08, paint: bow[1], back: 'mirror' }); b.scale.setScalar(bowS); b.position.set(0, h + 0.03, 0); node.add(b); }
  return H.popup(null, null, { node, height: h + 0.6, x, z, yaw });
}

// ------------------------------------------------------------------------------------------------ 纸艺主角 (paper model)
export function buildPaper(H, { x, z, yaw = 0, scale = 1.1, flat = false }) {
  const T = 0.08, GAP = 0.012, PROFILE = -PI / 2, o = H.cardOpts(x, z, scale, null, 1.6), paper = H.paper;
  const card = (pts, paint, extra = {}) => makeCard(pts, { ...o, paper, paint, thickness: T, back: 'mirror', ...extra });
  const behind = (m, x1, z0) => { m.rotation.y = PROFILE; m.position.set(0, 0, z0 - T / 2 - GAP - x1); return m; };
  const node = new THREE.Group();

  // legs (behind the dress)
  const legPiece = P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.white); D.rect(g, -0.17, 0.12, 0.34, 0.52, 0.1); D.rect(g, -0.21, 0, 0.42, 0.24, 0.1); }, { w: 0.56, h: 0.7, res: 120, name: 'leg' });
  for (const sx of [-0.27, 0.27]) {
    const f = card(legPiece[0], legPiece[1], { seed: 3 }); f.position.set(sx, 0, -0.12);
    if (flat) { f.position.z = -0.04; node.add(f); continue; }
    const s = behind(card(legPiece[0], legPiece[1], { seed: 4 }), 0.21, -0.12); s.position.x = sx;
    node.add(f, s);
  }
  // dress: front + profile
  const dressPiece = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.red); D.poly(g, roundPoly([[-0.42, 1.86], [0.42, 1.86], [0.56, 0.5], [-0.56, 0.5]], 0.07));
    g.fillStyle = ink(C.white); D.rect(g, -0.55, 0.5, 1.1, 0.2, 0.07);
    D.poly(g, roundPoly([[-0.4, 1.87], [-0.02, 1.87], [-0.22, 1.56]], 0.05)); D.poly(g, roundPoly([[0.4, 1.87], [0.02, 1.87], [0.22, 1.56]], 0.05));
    g.fillStyle = ink(C.gold, 'print'); for (const y of [1.36, 1.12, 0.88]) D.ell(g, 0, y, 0.06, 0.06);
  }, { w: 1.3, h: 1.95, res: 120, name: 'dress' });
  const sidePiece = P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.red); D.poly(g, roundPoly([[-0.3, 1.86], [0.3, 1.86], [0.36, 0.5], [-0.36, 0.5]], 0.07)); g.fillStyle = ink(C.white); D.rect(g, -0.35, 0.5, 0.7, 0.2, 0.07); }, { w: 0.9, h: 1.95, res: 120, name: 'dress side' });
  node.add(card(dressPiece[0], dressPiece[1], { seed: 5 }));
  if (!flat) node.add(behind(card(sidePiece[0], sidePiece[1], { seed: 6 }), 0.36, 0));

  // head: front card, profile card, bow card in front of her left ear (the viewer's right)
  const head = new THREE.Group(); head.position.set(0, 1.7, 0);
  const ear = (s) => roundPoly([[s * 0.92, 0.95], [s * 0.68, 1.8], [s * 0.18, 1.5]], 0.09);
  const headPts = P2.shape.fromDrawing((g) => { fillPoly(g, ear(-1)); fillPoly(g, ear(1)); D.ell(g, 0, 0.85, 1.05, 0.85); }, { w: 2.3, h: 1.95, res: 110, name: 'head' });
  const headPaint = (P) => {
    P.fill(C.white); P.felt(0.25);
    P.layer((g) => { D.ell(g, -0.44, 0.72, 0.09, 0.125); D.ell(g, 0.44, 0.72, 0.09, 0.125); }, C.ink, { depth: 0.5, lip: 0, shade: 0 });
    P.layer((g) => D.ell(g, 0, 0.53, 0.13, 0.09), C.gold, { depth: 0.5 });
    P.draw((g) => {
      g.fillStyle = '#ffffff'; D.ell(g, -0.47, 0.77, 0.026, 0.036); D.ell(g, 0.41, 0.77, 0.026, 0.036);
      g.strokeStyle = C.ink; g.lineWidth = 0.045; g.lineCap = 'round';
      for (const s of [-1, 1]) for (const [x0, y0, x1, y1] of [[0.6, 0.66, 0.93, 0.8], [0.62, 0.55, 0.95, 0.55], [0.58, 0.44, 0.76, 0.3]]) { g.beginPath(); g.moveTo(s * x0, y0); g.lineTo(s * x1, y1); g.stroke(); }
    });
    P.innerShade('#b9a8c8', { alpha: 0.3, blurPx: 10 });
  };
  const headSidePts = P2.shape.fromDrawing((g) => { D.ell(g, 0, 0.85, 0.5, 0.85); g.globalCompositeOperation = 'destination-out'; g.fillRect(-1, -1, 2, 1.2); }, { w: 1.2, h: 1.9, res: 100, name: 'head side' });
  const headSidePaint = (P) => { P.fill(C.white); P.felt(0.25); P.draw((g) => { g.fillStyle = C.ink; D.ell(g, 0.3, 0.72, 0.06, 0.09); }); P.innerShade('#b9a8c8', { alpha: 0.3, blurPx: 10 }); };
  const bowP = bowPiece(C.red, C.redDark);
  const bow = card(bowP[0], bowP[1], { seed: 9 }); bow.position.set(0.62, 1.05, 0.3 + T + 0.05);
  const hf = card(headPts, headPaint, { seed: 7 }); hf.position.z = 0.3;
  if (flat) { hf.position.z = 0.05; bow.position.z = 0.14; }
  else head.add(behind(card(headSidePts, headSidePaint, { seed: 8 }), 0.5, 0.3));
  head.add(hf, bow);
  node.add(head);

  // arms on shoulder pivots (beside the dress, slightly in front)
  const armPiece = P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.white); D.rect(g, -0.15, 0.1, 0.3, 0.72, 0.14); g.fillStyle = ink(C.red); D.rect(g, -0.17, 0.56, 0.34, 0.3, 0.1); }, { w: 0.5, h: 0.9, res: 120, name: 'arm' });
  const arms = [-1, 1].map((s) => {
    const sh = new THREE.Group();
    const f = card(armPiece[0], armPiece[1], { seed: 10 }); f.position.y = -0.82;
    if (flat) { sh.add(f); sh.position.set(s * 0.582, 1.62, 0.06); node.add(sh); return sh; }
    const sd = behind(card(armPiece[0], armPiece[1], { seed: 11 }), 0.17, 0); sd.position.y = -0.82;
    sh.add(f, sd); sh.position.set(s * 0.582, 1.62, 0.22); node.add(sh);
    return sh;
  });
  const h = H.popup(null, null, { node, height: 3.5 * scale, x, z, yaw, scale });
  return { h, node, head, arms };
}

/** 纸艺主角 as ONE flat die cut: the workshop's option tile and preview (the figure placed on the square is the paper
 *  model above). Mirrors the flat parts of buildPaper: legs, dress, arms, head, bow. */
export function paperPiece() {
  return P2.drawnPiece((g, ink) => {
    for (const sx of [-0.27, 0.27]) { g.save(); g.translate(sx, 0); g.fillStyle = ink(C.white); D.rect(g, -0.17, 0.12, 0.34, 0.52, 0.1); D.rect(g, -0.21, 0, 0.42, 0.24, 0.1); g.restore(); }
    g.fillStyle = ink(C.red); D.poly(g, roundPoly([[-0.42, 1.86], [0.42, 1.86], [0.56, 0.5], [-0.56, 0.5]], 0.07));
    g.fillStyle = ink(C.white); D.rect(g, -0.55, 0.5, 1.1, 0.2, 0.07);
    D.poly(g, roundPoly([[-0.4, 1.87], [-0.02, 1.87], [-0.22, 1.56]], 0.05)); D.poly(g, roundPoly([[0.4, 1.87], [0.02, 1.87], [0.22, 1.56]], 0.05));
    g.fillStyle = ink(C.gold, 'print'); for (const y of [1.36, 1.12, 0.88]) D.ell(g, 0, y, 0.06, 0.06);
    for (const s of [-1, 1]) { g.save(); g.translate(s * 0.582, 0.8); g.fillStyle = ink(C.white); D.rect(g, -0.15, 0.1, 0.3, 0.72, 0.14); g.fillStyle = ink(C.red); D.rect(g, -0.17, 0.56, 0.34, 0.3, 0.1); g.restore(); }
    g.save(); g.translate(0, 1.7);
    const ear = (s) => roundPoly([[s * 0.92, 0.95], [s * 0.68, 1.8], [s * 0.18, 1.5]], 0.09);
    g.fillStyle = ink(C.white); fillPoly(g, ear(-1)); fillPoly(g, ear(1)); D.ell(g, 0, 0.85, 1.05, 0.85);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.44, 0.72, 0.09, 0.125); D.ell(g, 0.44, 0.72, 0.09, 0.125);
    g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0, 0.53, 0.13, 0.09);
    g.fillStyle = ink('#ffffff', 'print'); D.ell(g, -0.47, 0.77, 0.026, 0.036); D.ell(g, 0.41, 0.77, 0.026, 0.036);
    g.strokeStyle = ink(C.ink, 'print'); g.lineWidth = 0.045; g.lineCap = 'round';
    for (const s of [-1, 1]) for (const [x0, y0, x1, y1] of [[0.6, 0.66, 0.93, 0.8], [0.62, 0.55, 0.95, 0.55], [0.58, 0.44, 0.76, 0.3]]) { g.beginPath(); g.moveTo(s * x0, y0); g.lineTo(s * x1, y1); g.stroke(); }
    g.restore();
    g.save(); g.translate(0.62, 2.99); g.fillStyle = ink(C.red); fillPoly(g, BOW_L); fillPoly(g, BOW_R); g.restore();
    g.save(); g.translate(0.62, 2.75); g.fillStyle = ink(C.redDark); D.ell(g, 0, 0.25, 0.15, 0.17); g.restore();
  }, { w: 2.8, h: 3.7, res: 110, name: '纸艺主角' });
}

// ------------------------------------------------------------------------------------------------ the hero gift: a box in a box in a box, and a little star
export function starPiece(R = 0.36) {
  const pts = roundPoly(starPts(0, 0, R, R * 0.52), R * 0.13);
  const paint = (P) => {
    P.fill(C.gold);
    P.layer(pts, C.gold, { rim: 0.8, depth: 1.2 });
    P.layer(roundPoly(starPts(0, 0, R * 0.62, R * 0.32), R * 0.08), C.goldPale, { depth: 0.8 });
    P.glow((gc) => fillPoly(gc, roundPoly(starPts(0, 0, R * 0.82, R * 0.42), R * 0.1)));
    grain(P);
  };
  return [pts, paint];
}
export function buildHeroGift(H, { x, z, yaw = 0, scale = 1, single = false }) {
  const W = 1.8, Dp = 2.0, Hh = 1.15, T = 0.08, o = H.cardOpts(x, z, 1, null, 1.6), paper = H.paper;
  const root = new THREE.Group();
  const tissue = (P) => { P.fill('#f7e3e6'); P.draw((g) => { g.strokeStyle = rgba(C.pinkDeep, 0.35); g.lineWidth = 0.05; const b = P.box; for (let y = b.y0 + 0.2; y < b.y1; y += 0.32) { g.beginPath(); g.moveTo(b.x0, y); g.lineTo(b.x1, y); g.stroke(); } }); };
  // one box: four walls, a tissue floor, and a lid hinged on the back edge (closed it lies over the box, open it stands behind what is inside)
  const box = (w, d, h, y, zc, bg, pat, pc, rib, ribW, seed) => {
    const walls = prismFold([[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]], { h, roof: 'none', paper, seed, thickness: T, edgeWidth: 0.08, center: true, print: o, paints: { wall: wrapPaint(bg, pat, pc, rib, ribW) } });
    walls.position.set(0, y, zc);
    const floor = makeCard(P2.shape.rect(w - 0.12, d - 0.12), { ...o, paper, thickness: 0.04, folds: [], paint: tissue });
    floor.rotation.x = -PI / 2; floor.position.set(0, y + h * 0.3, zc + d / 2 - 0.06);
    const lidC = makeCard(P2.shape.rect(d + 0.1, w + 0.1), { ...o, paper, thickness: T, back: 'mirror', paint: lidPaint(bg, pat, pc, rib, ribW) });
    const lidH = hinge(lidC, { at: new THREE.Vector3(0, y + h + 0.04, zc - d / 2 - 0.05), yaw: PI, flat: -PI / 2 + 0.01, rest: 0.3, open: 0, spring: new FlapSpring({ p: 0, size: 0.45 }) });
    root.add(walls, floor, lidH.group);
    return { walls, floor, lidC, lidH, y, zc, w, d, h, floorY: y + h * 0.3 };
  };
  const b1 = box(W, Dp, Hh, 0, 0, C.cream, 'stars', C.red, C.red, 0.3, 41);
  const b2 = single ? b1 : box(1.2, 1.3, 0.7, b1.floorY, 0.05, C.teal, 'dots', C.cream, C.gold, 0.22, 43);
  const b3 = single ? b1 : box(0.78, 0.84, 0.36, b2.floorY, 0.05, C.pink, 'stars', C.white, C.cream, 0.16, 47);
  const bowP = bowPiece(C.red, C.redDark);
  const bow = makeCard(bowP[0], { ...o, paper, thickness: T, back: 'mirror', paint: bowP[1] });
  bow.position.set(0, (W + 0.1) / 2 - 0.25, T / 2 + 0.03); b1.lidC.add(bow);
  // the surprise: a little star that lies in the tissue and springs up; later it leaves the box and flies to the treetop
  const sp = starPiece(single ? 0.73 : 0.42);
  const starC = makeCard(sp[0], { ...o, paper, thickness: 0.06, back: 'mirror', paint: sp[1] });
  const STAR_OFF = single ? 0.97 : 0.52;
  starC.position.set(0, STAR_OFF, 0);
  const starH = hinge(starC, { at: new THREE.Vector3(0, b3.floorY + 0.06, b3.zc - b3.d / 2 + 0.08), yaw: 0, flat: PI / 2 - 0.01, rest: 0, open: 0, spring: new FlapSpring({ p: 0, size: 0.3 }) });
  root.add(starH.group);
  const h = H.popup(null, null, { node: root, height: 1.8, x, z, yaw, scale });
  return { h, root, boxes: single ? [b1] : [b1, b2, b3], lids: single ? [b1.lidH] : [b1.lidH, b2.lidH, b3.lidH], starH, starC, STAR_OFF };
}

// a signboard that stands in the square: 圣诞快乐
export function bannerPiece() {
  const bw = 7.6, by0 = 1.0, by1 = 3.9, px = 0.36;
  const rect = (x0, y0, x1, y1, r) => roundPoly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r);
  const postL = rect(-bw / 2 + 0.7 - px / 2, 0, -bw / 2 + 0.7 + px / 2, by0 + 0.4, 0.05), postR = rect(bw / 2 - 0.7 - px / 2, 0, bw / 2 - 0.7 + px / 2, by0 + 0.4, 0.05);
  const board = rect(-bw / 2, by0, bw / 2, by1, 0.32), frame = rect(-bw / 2 + 0.2, by0 + 0.2, bw / 2 - 0.2, by1 - 0.2, 0.24), panel = rect(-bw / 2 + 0.55, by0 + 0.55, bw / 2 - 0.55, by1 - 0.55, 0.16);
  const pts = P2.shape.fromDrawing((g) => { for (const p of [postL, postR, board]) fillPoly(g, p); }, { w: bw + 0.4, h: by1 + 0.3, res: 46, name: 'banner' });
  const bulbs = []; for (let k = 0; k < 15; k++) bulbs.push([lerp(-bw / 2 + 0.7, bw / 2 - 0.7, k / 14), by1 - 0.38]);
  const paint = (P) => {
    P.fill(C.cream); P.felt(0.4);
    P.layer((g) => { fillPoly(g, postL); fillPoly(g, postR); }, C.red, { depth: 0.9 });
    P.layer(board, C.red, { rim: 0.9, depth: 1.3 });
    P.layer(frame, C.cream, { depth: 0.8 });
    P.layer(panel, '#fffaf0', { depth: 0.6 });
    P.draw((g) => { g.translate(0, (by0 + by1) / 2 + 0.02); g.scale(1, -1); g.font = '900 1.55px "Microsoft YaHei", "PingFang SC", "SimHei", "Noto Sans CJK SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.redDark; g.fillText('圣诞快乐', 0, 0); });
    P.layer((g) => { for (const [x, y] of bulbs) circ(g, x, y, 0.13); }, '#fff1b8', { depth: 0.7 });
    P.glow((gc) => { for (const [x, y] of bulbs) circ(gc, x, y, 0.15); });
    P.layer((g) => { for (const sx of [-1, 1]) { const cx = sx * (bw / 2 - 0.75), cy = by0 + 0.78; D.ell(g, cx - 0.22, cy + 0.1, 0.3, 0.15, 0.5); D.ell(g, cx + 0.22, cy + 0.1, 0.3, 0.15, -0.5); } }, C.pine, { depth: 0.8 });
    P.layer((g) => { for (const sx of [-1, 1]) { const cx = sx * (bw / 2 - 0.75), cy = by0 + 0.62; circ(g, cx - 0.1, cy, 0.1); circ(g, cx + 0.1, cy, 0.1); circ(g, cx, cy - 0.14, 0.1); } }, C.red, { depth: 0.8 });
    grain(P);
  };
  return [pts, paint];
}


// ------------------------------------------------------------------------------------------------ the grand tree
export function treeGeom(seed = 3, bare = false) {
  const r = rng(seed), n = 6, trunkH = 1.5, tip = 14.2, step = (tip - trunkH) / n;
  const half = (i) => 5.2 * (1 - i / (n + 0.5));
  const tiers = [];
  for (let i = 0; i < n; i++) {
    const yb = trunkH + i * step, wb = half(i), last = i === n - 1;
    const wt = last ? 0.22 : half(i + 1) * 0.6, yt = last ? tip : yb + step * 1.8;
    const sc = Math.max(3, Math.round((wb * 2) / 1.5)), s = Math.min(0.5, step * 0.2), pts = [];
    for (let k = 0; k < sc; k++) for (let j = k ? 1 : 0; j <= 6; j++) { const f = j / 6; pts.push([-wb + (k + f) * ((2 * wb) / sc), yb - s * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2))]); }
    for (let j = 1; j <= 6; j++) { const t = j / 6; pts.push([lerp(wb, wt, t) + 0.12 * wb * Math.sin(PI * t), lerp(yb, yt, t)]); }
    // Close the crown across its full width and retrace the opposite slope in reverse.
    pts.push([-wt, yt]);
    for (let j = 1; j < 6; j++) { const t = j / 6; pts.push([-lerp(wt, wb, t) - 0.12 * wb * Math.sin(PI * t), lerp(yt, yb, t)]); }
    tiers.push({ pts, yb, yt, wb, wt, s, i });
  }
  // Keep the printed cord and the night lights on the very same curve.
  const strings = tiers.map(({ yb, wb, i }) => {
    const n = Math.max(2, Math.ceil(wb * 1.18)), width = wb * (i === 5 ? 0.55 : 0.72);
    return Array.from({ length: 2 * n + 1 }, (_, k) => {
      const t = (k - n) / n;
      return [width * t, yb + 0.52 + t * t * Math.min(0.65, width * 0.22)];
    });
  });
  const star = roundPoly(starPts(0, tip + 0.72, 1.32, 0.66), 0.2), starIn = roundPoly(starPts(0, tip + 0.72, 0.78, 0.4), 0.12);
  const trunk = P2.shape.rect(1.5, trunkH + 0.8);
  const pts = P2.shape.fromDrawing((g) => { fillPoly(g, trunk); for (const t of tiers) fillPoly(g, t.pts); if (!bare) fillPoly(g, star); }, { w: 11.4, h: bare ? 14.9 : 17.4, res: 40, name: bare ? 'bare tree' : 'grand tree' });
  const paint = (sd) => (P) => {
    const q = rng(sd * 13 + 5), bulbs = [];
    P.fill(C.pineDark);
    P.layer(trunk, C.cocoa, { shadow: 0.5, rim: 0 });
    P.draw((g) => { g.strokeStyle = rgba('#3a2214', 0.4); g.lineWidth = 0.06; g.beginPath(); for (let k = 0; k < 9; k++) { const y = 0.15 + k * 0.24; g.moveTo(-0.7, y); g.lineTo(0.7, y + 0.1); } g.stroke(); });
    tiers.forEach((t, i) => {
      P.layer(t.pts, mix(C.pineDark, C.pineLight, 0.22 + 0.62 * (i / (n - 1))), { rim: 0.9, depth: 1.5 });
      P.draw((g) => {                                   // needles: dark ticks and pale ticks, clipped to the tier
        g.save(); g.clip(pathOf(t.pts)); g.lineCap = 'round'; g.lineWidth = 0.055;
        const N = Math.round(t.wb * 16);
        for (const [cc, a] of [[rgba('#15342a', 0.4), 0.95], [rgba('#b4d8b6', 0.32), 0.6]]) {
          g.strokeStyle = cc; g.beginPath();
          for (let k = 0; k < N; k++) { const x = (q() * 2 - 1) * t.wb, y = t.yb + q() * (t.yt - t.yb), L = (0.2 + q() * 0.16) * a, an = -PI / 2 + (x / t.wb) * 0.5 + (q() - 0.5) * 0.3; g.moveTo(x, y); g.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L); }
          g.stroke();
        }
        g.restore();
      });
      if (bare) P.draw(g => {
        g.beginPath();
        for (const [x,y] of strings[i]) g.lineTo(x,y);
        g.lineWidth = 0.043; g.strokeStyle = '#bc9558'; g.stroke();
        for (const [x,y] of strings[i]) {
          g.fillStyle = '#f6d599'; circ(g,x,y,0.086);
          g.fillStyle = '#fff5df'; circ(g,x-0.015,y+0.014,0.043);
        }
      });
      if (!bare) {
      const yTop = i < n - 1 ? tiers[i + 1].yb - tiers[i + 1].s - 0.16 : tip - 1.15;
      const hwAt = (y) => lerp(t.wb, t.wt, (y - t.yb) / (t.yt - t.yb)) + 0.1 * t.wb * Math.sin(PI * Math.min(1, Math.max(0, (y - t.yb) / (t.yt - t.yb))));
      const yG = yTop - 0.05, hw = Math.max(0.35, hwAt(yG) - 0.3), sag = Math.min(0.62, 0.2 + t.wb * 0.085);
      const nb = Math.max(4, Math.round((hw * 2) / 0.36)), beads = [], bal = [];
      for (let k = 0; k <= nb; k++) { const u = k / nb; beads.push([lerp(-hw, hw, u), yG - sag * (1 - (2 * u - 1) ** 2)]); }
      const nbal = Math.max(1, Math.round(t.wb / 0.85));
      for (let k = 0; k < nbal; k++) {
        const u = (k + 0.5 + (q() - 0.5) * 0.3) / nbal, rad = (0.3 + q() * 0.12) * Math.sqrt(t.wb / 5.2) + 0.07;
        bal.push([lerp(-hw, hw, u), Math.max(t.yb + rad * 0.85, yG - sag * (1 - (2 * u - 1) ** 2) - 0.16 - rad), rad, [C.red, C.gold, C.pink, C.teal, C.cream][Math.floor(q() * 5)]]);
      }
      P.layer((g) => {                                  // the red ribbon the beads sit on
        g.strokeStyle = C.red; g.lineWidth = 0.15; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
        beads.forEach(([x, y], k) => { if (!k) g.moveTo(x, y); else if (k === nb) g.lineTo(x, y); else { const [x0, y0] = beads[k - 1]; g.quadraticCurveTo(x0, y0, (x0 + x) / 2, (y0 + y) / 2); } });
        g.stroke();
      }, null, { depth: 0.7 });
      P.layer((g) => {                                  // one layer: garland beads, bulbs, bows, baubles
        beads.forEach(([x, y], k) => { const bulb = k % 3 === 1; g.fillStyle = bulb ? '#fff1b8' : k % 2 ? C.cream : C.gold; circ(g, x, y, bulb ? 0.15 : 0.105); if (bulb) bulbs.push([x, y, 0.21]); });
        g.fillStyle = C.red; bowAt(g, beads[0][0], beads[0][1], 0.3); bowAt(g, beads[nb][0], beads[nb][1], 0.3);
        for (const [x, y, rad, col] of bal) { g.fillStyle = col; circ(g, x, y, rad); g.fillStyle = C.goldPale; g.fillRect(x - 0.055, y + rad - 0.03, 0.11, 0.12); }
      }, null, { depth: 0.9 });
      P.draw((g) => {
        g.fillStyle = 'rgba(255,255,255,0.6)'; for (const [x, y, rad] of bal) D.ell(g, x - rad * 0.32, y + rad * 0.34, rad * 0.22, rad * 0.15, 0.6);
        g.fillStyle = 'rgba(255,248,224,0.85)'; for (let k = 0; k < 5; k++) { const y = t.yb + 0.25 + q() * Math.max(0.2, yTop - t.yb - 0.5), x = (q() * 2 - 1) * (hwAt(y) - 0.35); sparkle(g, x, y, 0.13 + q() * 0.07, q()); }
      });
      }
    });
    if (!bare) {
      P.layer(star, C.gold, { rim: 0.8, depth: 1.3 });
      P.layer(starIn, C.goldPale, { depth: 0.8 });
      P.glow((gc) => { for (const [x, y, rr] of bulbs) circ(gc, x, y, rr); fillPoly(gc, roundPoly(starPts(0, tip + 0.72, 1.0, 0.5), 0.15)); });
    }
    grain(P);
  };
  return { pts, paint, tiers, tip, trunkH, n, strings };
}
export function grandTree(H, x, z, seed = 3) {
  const g = treeGeom(seed), phi = Math.atan2(H.camera.position.x - x, H.camera.position.z - z), glow = [];
  for (const [k, off] of [[0, 0.42], [1, 0.42 + PI / 4]]) {
    const h = H.popup(g.pts, g.paint(seed + k * 50), { x, z, yaw: phi + off, cross: true, sway: 0.2, res: 1.5 });
    H.glowing(h.pivot.children[0]); h.pivot.children[0].traverse((m) => { if (m.userData.setGlow) glow.push(m.userData.setGlow); });
  }
  return glow;
}

// ------------------------------------------------------------------------------------------------ the cast of the square
export function pinePiece(seed, hgt = 4.4) {
  const r = rng(seed), n = 3, w = 1.5, tiers = [];
  for (let i = 0; i < n; i++) { const yb = 0.55 + (i * (hgt - 0.55)) / n * 0.9, wb = w * (1 - i * 0.25), yt = i === n - 1 ? hgt : yb + ((hgt - 0.55) / n) * 1.55; tiers.push([[-wb, yb], [wb, yb], [0, yt]]); }
  const trunk = P2.shape.rect(0.4, 0.9);
  const pts = P2.shape.fromDrawing((g) => { fillPoly(g, trunk); for (const t of tiers) fillPoly(g, t); }, { w: 3.4, h: hgt + 0.3, res: 50, name: 'pine' });
  const paint = (P) => {
    P.fill(C.pineDark); P.layer(trunk, C.cocoa, { shadow: 0.4 });
    tiers.forEach((t, i) => {
      P.layer(t, mix(C.pineDark, C.pineLight, 0.3 + 0.25 * i), { rim: 0.9, depth: 1.3 });
      P.draw((g) => { g.save(); g.clip(pathOf(t)); g.strokeStyle = rgba('#15342a', 0.38); g.lineWidth = 0.05; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < 26; k++) { const x = (r() * 2 - 1) * w, y = t[0][1] + r() * (t[2][1] - t[0][1]), an = -PI / 2 + (x / w) * 0.55; g.moveTo(x, y); g.lineTo(x + Math.cos(an) * 0.24, y + Math.sin(an) * 0.24); } g.stroke(); g.restore(); });
      const yb = t[0][1], snow = [];
      for (let j = 0; j <= 7; j++) { const u = j / 7; snow.push([lerp(t[0][0], t[1][0], u), yb + 0.3 + 0.11 * Math.sin(u * PI * 5 + seed)]); }
      snow.push([t[1][0], yb], [t[0][0], yb]);
      P.layer(snow, C.snowCap, { depth: 0.9 });
    });
    grain(P);
  };
  return [pts, paint];
}
export function pinkTreePiece(seed) {
  const r = rng(seed), pts = P2.shape.radial(r, { cx: 0, cy: 4.2, rx: 2.0, ry: 1.85, lobes: 8, depth: 0.16, stalk: { w: 0.44, base: 0 } });
  const paint = (P) => {
    P.fill(C.pink); P.felt(0.4);
    P.marks('dab', { color: rgba(C.pinkDeep, 0.45), size: 0.07, density: 1.2, region: { x0: -2, y0: 2.4, x1: 2, y1: 6.1 } });
    P.layer(P2.shape.rect(0.44, 3.0), C.cocoa, { shadow: 0.3 });
    P.layer((g) => { for (let k = 0; k < 7; k++) { const a = 0.5 + r() * 2.1, d = 0.3 + r() * 1.3; D.ell(g, Math.cos(a) * d * 1.2, 4.35 + Math.sin(a) * d, 0.42 + r() * 0.25, 0.2 + r() * 0.1, (r() - 0.5) * 0.5); } }, C.snowCap, { depth: 1 });
    P.layer((g) => { for (let k = 0; k < 22; k++) { const a = r() * TAU, d = Math.sqrt(r()) * 1.7; circ(g, Math.cos(a) * d * 1.05, 4.2 + Math.sin(a) * d * 0.9, 0.09 + r() * 0.05); } }, C.pinkDeep, { depth: 0.6 });
    P.innerShade('#8a4a60', { alpha: 0.25, blurPx: 10 });
    grain(P);
  };
  return [pts, paint];
}
export function canePiece() {
  const pts = P2.shape.fromDrawing((g) => { g.strokeStyle = '#000'; g.lineWidth = 0.46; g.lineCap = 'butt'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 3.2); g.arc(0.56, 3.2, 0.56, PI, 0, true); g.lineTo(1.12, 2.5); g.stroke(); }, { w: 2.9, h: 4.1, res: 60, name: 'cane' });
  const paint = (P) => { P.fill(C.cream); P.draw((g) => { g.save(); g.clip(pathOf(pts)); g.strokeStyle = C.red; g.lineWidth = 0.2; g.beginPath(); for (let y = -1.2; y < 4.2; y += 0.5) { g.moveTo(-0.6, y); g.lineTo(1.5, y + 1.2); } g.stroke(); g.restore(); }); grain(P); };
  return [pts, paint];
}
export function lanternPiece() {
  const post = P2.shape.rect(0.3, 3.5), base = P2.shape.rect(0.8, 0.34), body = [[-0.52, 3.45], [0.52, 3.45], [0.4, 4.4], [-0.4, 4.4]], roof = [[-0.62, 4.38], [0.62, 4.38], [0, 4.95]];
  const pts = P2.shape.fromDrawing((g) => { fillPoly(g, post); fillPoly(g, base); fillPoly(g, body); fillPoly(g, roof); D.ell(g, 0, 5.0, 0.11, 0.11); }, { w: 1.5, h: 5.3, res: 70, name: 'lantern' });
  const paint = (P) => {
    const dark = '#2f4a40';
    P.fill(dark); P.layer(base, dark, { shadow: 0.4 }); P.layer(body, dark, { rim: 0.5 });
    P.layer((g) => { D.rect(g, -0.36, 3.6, 0.3, 0.68, 0.05); D.rect(g, 0.06, 3.6, 0.3, 0.68, 0.05); }, '#ffe9a8', { shadow: 0, lip: 0, shade: 0 });
    P.layer(roof, C.red, { rim: 0.6 });
    P.layer([[-0.52, 4.5], [-0.3, 4.72], [0, 4.93], [0.3, 4.72], [0.52, 4.5], [0.2, 4.58], [-0.2, 4.58]], C.snowCap, { depth: 0.8 });
    P.glow((gc) => { D.rect(gc, -0.36, 3.6, 0.3, 0.68, 0.05); D.rect(gc, 0.06, 3.6, 0.3, 0.68, 0.05); });
    grain(P);
  };
  return [pts, paint];
}
export function snowmanPiece() {
  const arms = (g, col) => { g.strokeStyle = col; g.lineWidth = 0.16; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.7, 2.3); g.lineTo(-1.55, 2.95); g.moveTo(-1.3, 2.76); g.lineTo(-1.62, 2.55); g.moveTo(0.7, 2.3); g.lineTo(1.55, 2.95); g.moveTo(1.3, 2.76); g.lineTo(1.62, 2.55); g.stroke(); };
  const pts = P2.shape.fromDrawing((g) => { arms(g, '#000'); D.rect(g, -0.8, 0, 1.6, 0.5, 0.2); D.ell(g, 0, 0.95, 1.12, 0.95); D.ell(g, 0, 2.15, 0.8, 0.72); D.ell(g, 0, 3.12, 0.56, 0.52); D.rect(g, -0.4, 3.45, 0.8, 0.78, 0.06); D.rect(g, -0.68, 3.42, 1.36, 0.16, 0.06); }, { w: 3.7, h: 4.5, res: 60, name: 'snowman' });
  const paint = (P) => {
    P.fill(C.snowCap); P.innerShade('#8f96c8', { alpha: 0.42, blurPx: 12 });
    P.draw((g) => arms(g, C.cocoa));
    P.layer((g) => { D.rect(g, -0.62, 2.5, 1.24, 0.3, 0.12); D.rect(g, 0.22, 1.82, 0.3, 0.8, 0.1); }, C.red, { depth: 0.9 });
    P.layer((g) => { D.rect(g, -0.4, 3.45, 0.8, 0.78, 0.06); D.rect(g, -0.68, 3.42, 1.36, 0.16, 0.06); }, C.ink, { depth: 0.9 });
    P.layer((g) => D.rect(g, -0.4, 3.56, 0.8, 0.16), C.red, { depth: 0.5 });
    P.layer((g) => D.poly(g, roundPoly([[-0.02, 3.16], [0.3, 3.02], [-0.02, 2.98]], 0.03)), '#e98a3a', { depth: 0.5 });
    P.draw((g) => { g.fillStyle = C.ink; for (const [x, y] of [[-0.2, 3.26], [0.2, 3.26], [-0.16, 2.86], [0, 2.8], [0.16, 2.86], [0, 2.1], [0, 1.75], [0, 1.4]]) circ(g, x, y, 0.05); });
    grain(P);
  };
  return [pts, paint];
}
export const capOf = (pts, frac, drop, wob) => {        // a snow cap: the top run of a mound outline, with a wavy lower edge
  let ym = 0; for (const [, y] of pts) ym = Math.max(ym, y);
  const top = pts.filter(([, y]) => y > ym * frac);
  return [...top.map(([x, y]) => [x * 0.99, y + 0.03]), ...top.slice().reverse().map(([x, y], i) => [x * 0.99, y - drop - wob * Math.sin(i * 1.9 + x)])];
};
export function bushPiece(seed) {
  const r = rng(seed), pts = P2.shape.mound(r, { w: 3.0, h: 1.35, lobes: 6, depth: 0.16 });
  const paint = (P) => {
    P.fill(C.pineDark); P.felt(0.5);
    P.layer(pts.map(([x, y]) => [x * 0.8, y * 0.78 + 0.02]), C.pineMid, { depth: 1.1 });
    P.marks('leaf', { color: rgba('#15342a', 0.38), size: 0.07, density: 1.1 });
    P.layer((g) => { for (let k = 0; k < 9; k++) circ(g, (r() * 2 - 1) * 1.15, 0.25 + r() * 0.72, 0.105); }, C.red, { depth: 0.7 });
    P.layer(capOf(pts, 0.7, 0.2, 0.07), C.snowCap, { depth: 0.9 });
    grain(P);
  };
  return [pts, paint];
}
export function driftPiece(seed) {
  const r = rng(seed), pts = P2.shape.mound(r, { w: 6.6, h: 1.3, lobes: 3, depth: 0.07 });
  const paint = (P) => { P.fill('#f5f6fc'); P.innerShade('#8f96c8', { alpha: 0.4, blurPx: 12 }); P.draw((g) => { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.09; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < 5; k++) { const x = (r() * 2 - 1) * 1.9, y = 0.25 + r() * 0.4; g.moveTo(x, y); g.lineTo(x + 0.5 + r() * 0.5, y + 0.04); } g.stroke(); }); grain(P); };
  return [pts, paint];
}
export function rockPiece(seed) {
  const r = rng(seed), pts = P2.shape.mound(r, { w: 2.3, h: 1.15, lobes: 3, depth: 0.1 });
  const paint = (P) => { P.fill('#a8a5ba'); P.felt(0.5); P.layer(pts.map(([x, y]) => [x * 0.72, y * 0.7 + 0.02]), '#bfbcd0', { depth: 1 }); P.layer(capOf(pts, 0.62, 0.22, 0.06), C.snowCap, { depth: 0.9 }); P.innerShade('#5a5670', { alpha: 0.3, blurPx: 9 }); grain(P); };
  return [pts, paint];
}
export function fencePiece() {
  const n = 6, pw = 0.36, gap = 0.78, Hf = 1.5;
  const pts = P2.shape.fromDrawing((g) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * gap; D.poly(g, [[x - pw / 2, 0], [x + pw / 2, 0], [x + pw / 2, Hf - 0.18], [x, Hf], [x - pw / 2, Hf - 0.18]]); } D.rect(g, -2.3, 0.45, 4.6, 0.2); D.rect(g, -2.3, 1.0, 4.6, 0.2); }, { w: 4.8, h: 1.7, res: 60, name: 'fence' });
  const paint = (P) => { P.fill('#f3ead8'); P.draw((g) => { g.fillStyle = '#e0d3ba'; g.fillRect(-2.4, 0.45, 4.8, 0.2); g.fillRect(-2.4, 1.0, 4.8, 0.2); }); P.layer((g) => { for (let i = 0; i < n; i++) D.ell(g, (i - (n - 1) / 2) * gap, Hf - 0.04, 0.24, 0.13); }, C.snowCap, { depth: 0.8 }); grain(P); };
  return [pts, paint];
}
export function reindeerPiece() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.cocoaLight); for (const x of [-0.75, -0.3, 0.25, 0.68]) D.rect(g, x, 0, 0.26, 0.95, 0.1);
    D.ell(g, 0.1, 1.25, 1.0, 0.52);
    D.poly(g, roundPoly([[0.5, 1.4], [0.98, 1.5], [1.22, 2.28], [0.74, 2.32]], 0.1));
    g.fillStyle = ink(C.cocoa); D.ell(g, 1.12, 2.38, 0.46, 0.32, -0.25);
    g.fillStyle = ink('#dccaa8'); D.poly(g, roundPoly([[0.92, 2.6], [0.76, 3.14], [0.92, 3.2], [1.08, 2.66]], 0.04)); D.poly(g, roundPoly([[1.14, 2.62], [1.22, 3.2], [1.38, 3.14], [1.28, 2.6]], 0.04));
    g.fillStyle = ink(C.cream); D.ell(g, -0.84, 1.42, 0.17, 0.14); D.ell(g, 0.05, 1.05, 0.6, 0.26);
    g.fillStyle = ink(C.red); D.rect(g, 0.46, 1.42, 0.66, 0.2, 0.08); D.ell(g, 1.53, 2.27, 0.1, 0.09);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, 1.2, 2.47, 0.05, 0.06);
  }, { w: 3.2, h: 3.4, res: 80, name: 'reindeer' });
}
export function bunnyPiece() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#b7b0d6'); D.rect(g, -0.4, 0, 0.8, 0.3, 0.1); D.ell(g, 0, 0.5, 0.55, 0.48); D.ell(g, 0.22, 1.02, 0.36, 0.32);
    D.ell(g, 0.08, 1.55, 0.1, 0.34, 0.15); D.ell(g, 0.34, 1.55, 0.1, 0.34, -0.1); D.ell(g, -0.5, 0.62, 0.16, 0.16);
    g.fillStyle = ink(C.white); D.ell(g, 0.34, 0.42, 0.26, 0.3); D.ell(g, -0.52, 0.62, 0.1, 0.1);
    g.fillStyle = ink(C.pink); D.ell(g, 0.08, 1.53, 0.045, 0.24, 0.15); D.ell(g, 0.34, 1.53, 0.045, 0.24, -0.1);
    g.fillStyle = ink(C.red); D.rect(g, -0.04, 0.72, 0.54, 0.14, 0.06);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.34, 1.08, 0.045, 0.055); D.ell(g, 0.56, 0.98, 0.04, 0.03);
  }, { w: 1.5, h: 2.0, res: 90, name: 'bunny' });
}
export function nutcrackerPiece() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.navy); D.rect(g, -0.42, 0, 0.36, 1.5, 0.06); D.rect(g, 0.06, 0, 0.36, 1.5, 0.06);
    g.fillStyle = ink(C.red); D.rect(g, -0.6, 1.4, 1.2, 1.75, 0.12); D.rect(g, -0.92, 1.75, 0.36, 1.25, 0.12); D.rect(g, 0.56, 1.75, 0.36, 1.25, 0.12);
    g.fillStyle = ink(C.gold); D.rect(g, -0.94, 1.68, 0.4, 0.2, 0.06); D.rect(g, 0.54, 1.68, 0.4, 0.2, 0.06);
    g.fillStyle = ink(C.cream); D.ell(g, 0, 3.55, 0.5, 0.46);
    g.fillStyle = ink(C.white); D.ell(g, -0.5, 3.3, 0.14, 0.3); D.ell(g, 0.5, 3.3, 0.14, 0.3); D.ell(g, 0, 3.1, 0.3, 0.2);
    g.fillStyle = ink(C.navy); D.rect(g, -0.52, 3.86, 1.04, 1.1, 0.08);
    g.fillStyle = ink(C.gold); D.rect(g, -0.56, 3.84, 1.12, 0.2, 0.05);
    g.fillStyle = ink(C.red); D.ell(g, 0, 5.02, 0.14, 0.14);
    const p = g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.2, 3.62, 0.055, 0.07); D.ell(g, 0.2, 3.62, 0.055, 0.07);
    g.fillStyle = ink(C.gold, 'print'); for (const y of [2.7, 2.3, 1.9]) D.ell(g, 0, y, 0.07, 0.07);
    g.fillStyle = ink(C.navy, 'print'); D.rect(g, -0.6, 1.5, 1.2, 0.16);
  }, { w: 2.1, h: 5.3, res: 80, name: 'nutcracker' });
}
export function trainPiece() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.red); D.rect(g, -0.6, 0.42, 1.9, 0.85, 0.1);
    g.fillStyle = ink(C.pine); D.rect(g, -1.5, 0.42, 1.0, 1.3, 0.08);
    g.fillStyle = ink('#3a3340'); D.rect(g, 0.72, 1.2, 0.34, 0.55, 0.05);
    g.fillStyle = ink(C.gold); D.rect(g, 0.64, 1.68, 0.5, 0.16, 0.05);
    g.fillStyle = ink(C.red); D.poly(g, roundPoly([[1.3, 0.42], [1.75, 0.42], [1.3, 0.95]], 0.04));
    g.fillStyle = ink(C.gold); for (const x of [-0.9, 0, 0.85]) D.ell(g, x, 0.36, 0.36, 0.36);
    g.fillStyle = ink(C.cream); D.rect(g, -1.32, 1.02, 0.62, 0.48, 0.06);
    g.fillStyle = ink(C.redDark, 'print'); for (const x of [-0.9, 0, 0.85]) D.ell(g, x, 0.36, 0.12, 0.12);
    g.fillStyle = ink(C.gold, 'print'); D.rect(g, 0.1, 0.42, 0.12, 0.85); D.rect(g, 0.62, 0.42, 0.12, 0.85);
    g.fillStyle = ink(C.snowCap); D.rect(g, 0.6, 1.8, 0.58, 0.12, 0.05);
  }, { w: 3.5, h: 2.05, res: 80, name: 'train' });
}
export function sledPiece() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.gold); D.rect(g, -1.4, 0, 2.8, 0.14, 0.06); D.poly(g, roundPoly([[1.3, 0], [1.62, 0.1], [1.62, 0.6], [1.42, 0.62], [1.4, 0.14]], 0.04));
    g.fillStyle = ink(C.red); D.rect(g, -1.3, 0.42, 2.5, 0.2, 0.06); D.rect(g, -1.22, 0.1, 0.14, 0.4); D.rect(g, 0.9, 0.1, 0.14, 0.4);
    D.poly(g, roundPoly([[-1.3, 0.6], [-1.05, 0.6], [-0.9, 1.45], [-1.2, 1.45]], 0.06));
    g.fillStyle = ink(C.snowCap); D.ell(g, -1.06, 1.47, 0.2, 0.1);
  }, { w: 3.5, h: 1.7, res: 80, name: 'sled' });
}
export function archGatePiece() {
  const W = 8.4, Hh = 7.6, pw = 1.15, hi = Hh - W / 2, wi = W / 2 - pw, outer = [[-W / 2, 0]], inner = [];
  for (let k = 0; k <= 24; k++) { const a = PI - (k / 24) * PI; outer.push([Math.cos(a) * (W / 2), hi + Math.sin(a) * (W / 2)]); }
  outer.push([W / 2, 0]);
  for (let k = 0; k <= 20; k++) { const a = (k / 20) * PI; inner.push([Math.cos(a) * wi, hi + Math.sin(a) * wi]); }
  const pts = [...outer, [wi, 0], ...inner, [-wi, 0]], wy = hi + W / 2 - 1.15, bulbs = [];
  for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU + 0.3; bulbs.push([Math.cos(a) * 0.88, wy + Math.sin(a) * 0.88]); }
  const paint = (P) => {
    P.fill(C.red);
    P.draw((g) => { g.fillStyle = C.cream; for (let y = 0.25; y < Hh; y += 1.1) g.fillRect(-W / 2 - 0.1, y, W + 0.2, 0.55); });
    P.layer((g) => { g.beginPath(); g.arc(0, wy, 1.18, 0, TAU); g.arc(0, wy, 0.6, 0, TAU, true); g.fill('evenodd'); }, C.pine, { depth: 1.2 });
    P.layer((g) => { g.fillStyle = C.pineMid; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; D.ell(g, Math.cos(a) * 0.9, wy + Math.sin(a) * 0.9, 0.3, 0.2, a + PI / 2); } }, null, { depth: 0.7 });
    P.layer((g) => { for (const [x, y] of bulbs) circ(g, x, y, 0.11); }, '#fff1b8', { depth: 0.5 });
    P.layer((g) => bowAt(g, 0, wy - 0.98, 0.62), C.red, { depth: 0.9 });
    P.glow((gc) => { for (const [x, y] of bulbs) circ(gc, x, y, 0.15); });
    grain(P);
  };
  return [pts, paint];
}
export function gingerbreadHouse(H, x, z, yaw) {
  const w = 6, d = 4.6, wallH = 3.4, roofH = 2.4, o = H.cardOpts(x, z, 1, null, 1.2);
  const win = (g, cx, cy, s) => { g.fillStyle = C.white; g.beginPath(); g.roundRect(cx - s * 0.62, cy - s * 0.62, s * 1.24, s * 1.24, 0.12); g.fill(); };
  const front = (P) => {
    P.fill(C.ginger); P.felt(0.5);
    P.marks('dot', { color: rgba('#6b3d1e', 0.28), size: 0.05, density: 0.9 });
    P.layer(P2.shape.roundedRect(1.75, 2.6, 0.85).map(([x, y]) => [x, y]), C.white, { depth: 0.9 });
    P.layer(P2.shape.roundedRect(1.3, 2.25, 0.62).map(([x, y]) => [x, y]), C.gingerDark, { depth: 0.9 });
    P.draw((g) => { g.fillStyle = C.gold; circ(g, 0.38, 1.15, 0.08); g.fillStyle = C.red; for (const [cx, cy] of [[0, 1.75]]) { g.beginPath(); g.arc(cx - 0.1, cy, 0.1, 0, TAU); g.arc(cx + 0.1, cy, 0.1, 0, TAU); g.fill(); g.beginPath(); g.moveTo(cx - 0.19, cy - 0.02); g.lineTo(cx, cy - 0.3); g.lineTo(cx + 0.19, cy - 0.02); g.fill(); } });
    for (const sx of [-1.95, 1.95]) { P.layer((g) => win(g, sx, 1.75, 1.0), null, { depth: 0.8 }); P.layer(P2.shape.rect(0.92, 0.92).map(([x, y]) => [x + sx, y + 1.29]), '#ffe6a0', { shadow: 0, lip: 0, shade: 0 }); P.draw((g) => { g.fillStyle = C.white; g.fillRect(sx - 0.05, 1.29, 0.1, 0.92); g.fillRect(sx - 0.46, 1.7, 0.92, 0.1); }); }
    P.layer((g) => { for (let k = 0; k < 8; k++) D.ell(g, -2.65 + k * 0.76, 3.4, 0.44, 0.3); }, C.white, { depth: 0.9 });
    [[C.red, 0], [C.pine, 1], [C.pink, 2]].forEach(([col, k]) => P.layer((g) => { g.fillStyle = col; for (let i = k; i < 9; i += 3) D.ell(g, -2.7 + i * 0.675, 0.3, 0.24, 0.27); }, null, { depth: 0.8 }));
    P.glow((gc) => { for (const sx of [-1.95, 1.95]) gc.fillRect(sx - 0.46, 1.29, 0.92, 0.92); });
    grain(P);
  };
  const gable = (P) => {
    P.fill(C.ginger); P.felt(0.5);
    P.marks('dot', { color: rgba('#6b3d1e', 0.28), size: 0.05, density: 0.9 });
    P.draw((g) => { g.strokeStyle = C.white; g.lineWidth = 0.34; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0.1, wallH - 0.05); g.lineTo(d / 2, wallH + roofH - 0.15); g.lineTo(d - 0.1, wallH - 0.05); g.stroke(); });
    P.layer((g) => { g.beginPath(); g.arc(d / 2, wallH + 0.45, 0.62, 0, TAU); g.fill(); }, C.white, { depth: 0.8 });
    P.layer((g) => { g.beginPath(); g.arc(d / 2, wallH + 0.45, 0.44, 0, TAU); g.fill(); }, '#ffe6a0', { shadow: 0, lip: 0, shade: 0 });
    P.layer((g) => { g.fillStyle = C.red; for (const y of [0.3, 1.5]) D.ell(g, d / 2, y, 0.24, 0.27); }, null, { depth: 0.8 });
    P.glow((gc) => { gc.beginPath(); gc.arc(d / 2, wallH + 0.45, 0.44, 0, TAU); gc.fill(); });
    grain(P);
  };
  const roof = (P) => {
    const b = P.box;
    P.fill(C.ginger); P.felt(0.5);
    const snow = []; for (let k = 0; k <= 14; k++) { const u = k / 14; snow.push([lerp(b.x0 - 0.1, b.x1 + 0.1, u), b.y0 + 1.0 + 0.35 * Math.abs(Math.sin(u * PI * 7))]); }
    snow.push([b.x1 + 0.1, b.y1 + 0.1], [b.x0 - 0.1, b.y1 + 0.1]);
    P.layer(snow, C.white, { depth: 1.2, rim: 0.6 });
    [[C.red, 0], [C.pine, 1], [C.pink, 2]].forEach(([col, k]) => P.layer((g) => { g.fillStyle = col; for (let i = k; i < 9; i += 3) { const x = lerp(b.x0 + 0.5, b.x1 - 0.5, i / 8); circ(g, x, b.y0 + 0.5, 0.17); circ(g, x + 0.3, b.y0 + 1.9, 0.15); } }, null, { depth: 0.8 }));
    grain(P);
  };
  const node = boxFold({ w, d, wallH, roofH, paper: H.paper, seed: 61, thickness: 0.08, edgeWidth: 0.08, print: o, paints: { front, gable, roof } });
  const chim = makeCard(P2.shape.rect(0.8, 1.5), { ...o, paper: H.paper, thickness: 0.08, paint: (P) => { P.fill(C.gingerDark); P.layer(P2.shape.rect(1.0, 0.3).map(([x, y]) => [x, y + 1.3]), C.white, { depth: 0.8 }); grain(P); } });
  chim.position.set(1.5, 0, 0); node.userData.ridge.add(chim);
  const h = H.popup(null, null, { node, height: wallH + roofH + 1.2, x, z, yaw });
  H.glowing(h.pivot.children[0]);
  const S = Math.hypot(d / 2, roofH);
  return { h, chimney: [x + 1.5 * Math.cos(yaw), wallH + S + 1.5, z - 1.5 * Math.sin(yaw)] };
}
