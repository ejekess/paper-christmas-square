// play.js — 可交互的纸艺圣诞广场
// 玩法：点击躺着的纸件让它立起来；开礼物盒收下小物件；捡起地上的装饰品挂到光秃秃的圣诞树上；
//       在工坊里用纸艺组件拼小人，或直接选一个完整角色（cast/ 目录里一个文件一个角色，play.js 不认识它们中的任何一个）；
//       广场上的角色都能拖动、转方向、放大缩小、放倒；拖动旋转视角；合影留念。
import * as THREE from 'three';
import * as P2 from './lib/paperkit-2d.js';
import { makeCard, prismFold, hinge } from './lib/paperkit-3d.js';
import { createLife } from './lib/paper-life.js';
import { FlapSpring, polarCameraPos } from './lib/paper-motion.js';
import { createHarness, MOODS } from './harness.js';
import { FeltPianoPlayer } from './lib/paper-music.js';
import { decorateTree, lightModes, starGlow, makeCelebration } from './festive.js';
import CAST from './cast/index.js';   // every complete character: one file each in cast/, listed by build.mjs
import { UPLOAD_MAX, UPLOAD_TEMPLATE, parseUpload, makeUpload, loadUploads, saveUploads } from './cast/_upload.js';   // characters uploaded in the workshop
import { DRAWING_MAX, exportDrawing, drawingText } from './cast/_draw.js';   // a flat character as a drawing file: export it, upload it back
import * as K from './pieces.js';
import { ORNAMENTS, ORNAMENT_IDS, GROUND_KINDS, GIFT_KINDS, ornamentIcon } from './ornaments.js';
import { GROUPS, DEFAULT_FIGURE, figurePiece, figureIcon } from './figure.js';

const { PI, TAU, rng, mix, rgba, D, C, TREE, GUEST, GIFT, HOUSE, GATE, PATH, lerp, pathOf, fillPoly, circ, roundPoly, starPts, bowAt, sparkle, grain, pattern, wrapPaint, lidPaint, bowPiece, buildHeroGift, bannerPiece, treeGeom, pinePiece, pinkTreePiece, canePiece, lanternPiece, snowmanPiece, bushPiece, driftPiece, rockPiece, fencePiece, reindeerPiece, bunnyPiece, nutcrackerPiece, trainPiece, sledPiece, archGatePiece, gingerbreadHouse, starPiece } = K;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------------------------------------ harness
// evening: the harness's measured dusk light, a touch brighter so the snow keeps its pink
const EVE = { ...MOODS.dusk, ki: 3.0, post: { ...MOODS.dusk.post, exposure: 0.98, hazeAmount: 0.32 } };
const NIGHT = { ...MOODS.night, ki: 1.26, lamp: 7, glow: 2.4,
  post: { ...MOODS.night.post, hazeStart: 34, hazeEnd: 116, hazeAmount: 0.5, exposure: 0.85, vignette: 0.2 } };
const H = createHarness({
  interactive: true,
  ground: C.snow, stock: '#eef1f6', bounds: { x0: -64, x1: 64, z0: -62, z1: 38 },
  view: { pitch: 47, dist: 66, target: [-1, 1.5, -7], fov: 26 }, testView: { dist: 40, target: [1.6, 2.6, -5.2] },
  light: { key: '#fff0dc', keyIntensity: 3.15, fill: '#c4bfe6', fillIntensity: 0.72, leak: '#8579b4', sky: '#fff6f2', ground: '#b3a4c2', skyIntensity: 0.42 },
  lens: { haze: '#d6cde0', hazeStart: 44, hazeEnd: 120, hazeAmount: 0.2, tint: [1.03, 0.99, 0.985], saturation: 1.0, greenDesat: 0.2, exposure: 0.9, contrast: 1.1, vignette: 0.05 },
  moods: { ...MOODS, eve: EVE, night: NIGHT }, autoOpen: false, roam: true, crossTurn: 40, heroHeight: 5.6,
});
const { flags } = H;
const TEST = flags.TEST;
const yawTo = (x, z, off = 0) => Math.atan2(H.camera.position.x - x, H.camera.position.z - z) + off;

// ------------------------------------------------------------------------------------------------ saved progress
const SAVE_KEY = 'paper-christmas-play-v1';
const state = { inv: {}, tree: [], taken: {}, gifts: {}, hero: 0, night: false, lights: 0, figs: [], topper: false, eve: false, tasks: { raised: 0, gifts: 0, photos: 0 }, done: {}, cam: null, music: false, helped: false };
let hasSave = false;
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.v === 1) { Object.assign(state, s); hasSave = true; } } catch (e) { /* no save yet */ }
// Preserve the old nested-box save and replace duplicate stars with icicles.
if (state.inv.star) { state.inv.ice = (state.inv.ice || 0) + state.inv.star; delete state.inv.star; }
for (const rec of state.tree) if (rec.kind === 'star') rec.kind = 'ice';
state.inv.topstar = state.topper ? 0 : (state.inv.topstar || state.hero >= 5) ? 1 : 0;
state.hero = state.topper || state.inv.topstar ? 5 : state.hero ? 4 : 0;
// The complete characters are workshop figures like any other. A first visit, and saves from before they were figures,
// find the ones with a home position standing where they always stood. Characters uploaded in the workshop join the list too.
const BUILTIN_IDS = new Set(CAST.map((c) => c.id));
const CAST_BY_ID = Object.assign(Object.create(null), Object.fromEntries(CAST.map((c) => [c.id, c])));
const addCast = (c) => { CAST.push(c); CAST_BY_ID[c.id] = c; };
const removeCast = (id) => { const i = CAST.findIndex((c) => c.id === id); if (i >= 0) CAST.splice(i, 1); delete CAST_BY_ID[id]; };
const uploads = loadUploads().filter((u) => !BUILTIN_IDS.has(u.id)).slice(0, UPLOAD_MAX);   // [{ id, name, scale, options }]
for (const u of uploads) addCast(makeUpload(u));
if (!Array.isArray(state.figs)) state.figs = [];
state.figs = state.figs.filter((f) => !f.cast || CAST_BY_ID[f.cast]);   // a character whose file is gone takes its figures with it
const nextFigId = () => state.figs.reduce((m, f) => Math.max(m, f.id), 0) + 1;
if (!state.cast) {
  state.cast = true;
  for (const c of CAST) if (c.home) state.figs.push({ id: nextFigId(), cast: c.id, x: c.home.x, z: c.home.z, yaw: c.home.yaw ?? 0, scale: c.scale });
}
state.music = false;   // browsers only start audio after a click, so every visit begins with the music off
let saveT = 0;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, ...state })); } catch (e) { /* storage unavailable */ } }, 200); };

// ------------------------------------------------------------------------------------------------ picking helpers
const pickables = [];
const addPick = (obj, data) => obj.traverse((o) => { if (o.isMesh) { Object.assign(o.userData, data); if (!pickables.includes(o)) pickables.push(o); } });
const dropPick = (obj) => obj.traverse((o) => { const i = pickables.indexOf(o); if (i >= 0) pickables.splice(i, 1); });

// one print per kind, stamped on every card of that kind
const ornMats = {};
let seedN = 5000;
function ornamentCard(kind, scale = 1) {
  let m = ornMats[kind];
  if (!m) {
    const [pts, paint] = ORNAMENTS[kind].make();
    const card = makeCard(pts, { paint, paper: H.paper, seed: seedN++, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 72, effects: 1, back: 'mirror' });
    m = ornMats[kind] = { pts, mat: card.material, hang: Math.max(...pts.map((p) => p[1])) - 0.09 };   // hang: where the hook sits above the card's foot
    const front = Array.isArray(card.material) ? card.material[0] : card.material;
    if (front.emissiveMap) front.emissiveIntensity = 0.35;
  }
  const c = makeCard(m.pts, { materials: m.mat, thickness: 0.06, edgeWidth: 0.05, folds: [] });
  c.scale.setScalar(scale);
  return c;
}
const ORN_S = 1.3;   // ornaments hang on the tree a little larger than they lie on the ground
const hangOf = (kind) => (ornMats[kind] ? ornMats[kind].hang : 1.0) * ORN_S;

// ------------------------------------------------------------------------------------------------ the printed ground
H.printGround((t) => {
  const { g, ppu, X, Z, rnd, washes, torn, line, drifts } = t;
  washes([C.snowShade, '#e6e2f0', '#f8f3f3', '#e8e4f1', '#f3ecf1']);
  for (let i = 0; i < 11; i++) {                      // big soft snowfields: torn sheets of slightly different whites
    const cx = -62 + rnd() * 124, cz = -58 + rnd() * 92, rx = 9 + rnd() * 14, rz = 5 + rnd() * 8, pts = [];
    for (let k = 0; k < 26; k++) { const a = (k / 26) * TAU; pts.push([cx + Math.cos(a) * rx * (0.8 + rnd() * 0.4), cz + Math.sin(a) * rz * (0.8 + rnd() * 0.4)]); }
    torn(pts, rnd() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(214,219,238,0.42)');
  }
  // the tree skirt: a scalloped cream cloth with a red and a gold band
  const ring = (R, n = 90) => { const o = []; for (let k = 0; k <= n; k++) { const a = (k / n) * TAU; o.push([TREE.x + Math.cos(a) * R, TREE.z + Math.sin(a) * R * 0.96]); } return o; };
  const sk = []; for (let k = 0; k < 90; k++) { const a = (k / 90) * TAU, rr = 6.7 + 0.32 * Math.cos(a * 18); sk.push([TREE.x + Math.cos(a) * rr, TREE.z + Math.sin(a) * rr * 0.96]); }
  torn(sk.map(([x, z]) => [x + 0.12, z + 0.16]), 'rgba(126,132,186,0.26)', 'rgba(126,132,186,0)');
  torn(sk, '#f3e3c4');
  line(ring(5.75), 0.46, C.red); line(ring(5.05), 0.16, C.gold);
  // the stepping-stone path
  for (let i = 3; i < PATH.pts.length - 2; i += 4) {
    const [x, z] = PATH.pts[i], [nx, nz] = PATH.pts[i + 1], a = Math.atan2(nz - z, nx - x), st = [];
    for (let k = 0; k < 12; k++) { const b = (k / 12) * TAU, px = Math.cos(b) * (0.85 + rnd() * 0.3), pz = Math.sin(b) * (0.6 + rnd() * 0.2); st.push([x + px * Math.cos(a) - pz * Math.sin(a), z + px * Math.sin(a) + pz * Math.cos(a)]); }
    torn(st.map(([px, pz]) => [px + 0.1, pz + 0.14]), 'rgba(126,132,186,0.28)', 'rgba(126,132,186,0)');
    torn(st, C.stone);
  }
  // 主角's little footprints from the path to her place
  g.fillStyle = 'rgba(140,146,196,0.5)';
  for (let k = 0; k < 7; k++) { const u = k / 6, x = lerp(3.4, 1.3, u) + (k % 2 ? 0.2 : -0.2), z = lerp(-1.6, -3.4, u); g.beginPath(); g.ellipse(X(x), Z(z), 0.2 * ppu, 0.13 * ppu, 0.6, 0, TAU); g.fill(); }
  drifts((px, py) => { g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(px, py, 0.05 * ppu, 0, TAU); g.fill(); }, { n: 2600, inside: 0.5 });
}, { ppu: 22 });

// ------------------------------------------------------------------------------------------------ the world
const label = (h, text) => { h.label = text; return h; };
const hero = buildHeroGift(H, { x: GIFT.x, z: GIFT.z, yaw: 0.06, scale: 1.35, single: true });
label(hero.h, '大礼物');

// the bare tree: two crossed cards, nothing on them; the topper only appears when the star is hung
const TREE_G = treeGeom(3, true);
const treeHs = [0.42, 0.42 + PI / 4].map((off, k) => label(H.popup(TREE_G.pts, TREE_G.paint(3 + k * 50), { x: TREE.x, z: TREE.z, yaw: yawTo(TREE.x, TREE.z) + off, cross: true, level: true, res: 1.5 }), '圣诞树'));
const treeMeshes = [];
const placed = [];   // ornament cards currently hanging on the tree
treeHs.forEach((h) => h.pivot.traverse((o) => { if (o.isMesh && o.userData.card) { o.userData.treeK = treeMeshes.length; treeMeshes.push(o); } }));   // treeK: index into treeMeshes
treeHs[1].order = treeHs[0].order;
treeHs[1].jit = treeHs[0].jit;
const halfAt = (y) => { let m = 0; for (const t of TREE_G.tiers) { if (y < t.yb - t.s || y > t.yt) continue; const u = (y - t.yb) / (t.yt - t.yb); m = Math.max(m, lerp(t.wb, t.wt, u) + 0.12 * t.wb * Math.sin(PI * u)); } return m; };
const validSpot = (x, y) => y > 1.8 && y < TREE_G.tip - 0.6 && Math.abs(x) > 0.42 && Math.abs(x) < halfAt(y) - 0.25;
// two ornaments do not stack on one spot: compare the middles of their bodies, not their rings
const crowded = (k, side, x, y, kind) => state.tree.some((r) => r.k === k && r.side === side
  && Math.hypot(r.x - x, (r.y - hangOf(r.kind) / 2) - (y - hangOf(kind) / 2)) < 1.15);
// A single star on the central fold.
const TOP_R = 1.15, TOP_C = 1.6, topP = starPiece(TOP_R), topO = H.cardOpts(TREE.x, TREE.z, 1, null, 1.6);
const topC = makeCard(topP[0], { ...topO, paper: H.paper, thickness: 0.08, back: 'mirror', paint: topP[1] });
topC.position.set(0, TOP_C, 0);
const topPole = makeCard(P2.shape.rect(0.18, TOP_C - 0.66), { ...topO, paper: H.paper, thickness: 0.06, back: 'mirror', paint: (P) => { P.fill(C.goldDark); P.felt(0.4); } });
const topNode = new THREE.Group(); topNode.add(topC, topPole);
const topWrap = new THREE.Group(); topWrap.rotation.y = -0.42; topWrap.position.z = 0.07; treeHs[0].pivot.add(topWrap);
const topH = hinge(topNode, { at: new THREE.Vector3(0, TREE_G.tip - 0.15, 0), yaw: 0, flat: -PI / 2 + 0.01, rest: 0, open: 0, spring: new FlapSpring({ p: 0, size: 0.5 }) });
topWrap.add(topH.group); topH.group.visible = false; topH.update(0); H.glowing(topC);
const crownGlow = starGlow(topC, 5.5);
const boxGlow = starGlow(hero.starC, 3.6);
const treeUp = () => treeHs[0].p > 0.85;

// gifts that open: walls, a tissue floor, a lid on a hinge, and little things that spring up inside
const GIFT_DEFS = [
  { x: -2.9, z: -6.6, w: 1.7, h: 1.35, bg: C.teal, pat: 'dots', pc: C.cream, rib: C.gold, bow: [C.gold, C.goldDark], yaw: 0.25, items: ['angel', 'deer'] },
  { x: -7.6, z: -5.1, w: 1.5, h: 1.0, bg: C.pink, pat: 'stars', pc: C.white, rib: C.cream, bow: [C.cream, C.goldPale], yaw: -0.3, items: ['santa', 'drum'] },
  { x: -8.9, z: -3.9, w: 1.1, h: 0.8, bg: C.gold, pat: 'stripe', pc: C.red, rib: C.red, bow: [C.red, C.redDark], yaw: 0.5, items: ['snowman'] },
  { x: -9.9, z: -7.5, w: 1.6, h: 1.5, bg: C.red, pat: 'dots', pc: C.cream, rib: C.gold, bow: [C.gold, C.goldDark], yaw: 0.15, items: ['house', 'lantern'] },
  { x: 1.9, z: -8.4, w: 1.2, h: 0.9, bg: C.pine, pat: 'stars', pc: C.cream, rib: C.red, bow: [C.red, C.redDark], yaw: -0.2, items: ['bird'] },
  { x: -5.1, z: -3.6, w: 1.0, h: 0.7, bg: C.cream, pat: 'dots', pc: C.red, rib: C.red, bow: [C.red, C.redDark], yaw: 0.7, items: ['candle'] },
  { x: -1.6, z: -9.1, w: 1.3, h: 1.1, bg: C.pinkPale, pat: 'stripe', pc: C.pinkDeep, rib: C.pinkDeep, bow: [C.cream, C.goldPale], yaw: -0.1, items: ['minigift'] },
  { x: 9.6, z: -4.0, w: 2.2, h: 1.7, bg: C.red, pat: 'stars', pc: C.goldPale, rib: C.gold, ribW: 0.4, bow: [C.gold, C.goldDark], yaw: yawTo(9.6, -4.0, 0.3), items: ['wreath', 'tree', 'minigift'] },
];
const gifts = [];
function openGift(d, i) {
  const { x, z, w, h, bg, pat, pc, rib, ribW = 0.26, bow, yaw, items } = d;
  const T = 0.08, dd = w * 0.86, o = H.cardOpts(x, z, 1, null, 1.6), paper = H.paper;
  const root = new THREE.Group();
  const walls = prismFold([[-w / 2, dd / 2], [w / 2, dd / 2], [w / 2, -dd / 2], [-w / 2, -dd / 2]], { h, roof: 'none', paper, seed: 70 + i * 3, thickness: T, edgeWidth: 0.08, center: true, print: o, paints: { wall: wrapPaint(bg, pat, pc, rib, ribW) } });
  const floorY = h * 0.32;
  const floor = makeCard(P2.shape.rect(w - 0.12, dd - 0.12), { ...o, paper, thickness: 0.04, folds: [], paint: (P) => { P.fill(C.cream); P.felt(0.5); } });
  floor.rotation.x = -PI / 2; floor.position.set(0, floorY, dd / 2 - 0.06);
  const lw = w + 0.16, ld = dd + 0.16;
  const lidC = makeCard(P2.shape.rect(lw, ld), { ...o, paper, thickness: T, back: 'mirror', paint: lidPaint(bg, pat, pc, rib, ribW) });
  const lidH = hinge(lidC, { at: new THREE.Vector3(0, h + 0.05, -dd / 2 - 0.08), yaw: PI, flat: -PI / 2 + 0.01, rest: 0.32, open: 0, spring: new FlapSpring({ p: 0, size: 0.45 }) });
  const bp = bowPiece(bow[0], bow[1]);
  const bowC = makeCard(bp[0], { ...o, paper, thickness: T, back: 'mirror', paint: bp[1] });
  bowC.position.set(0, ld / 2, T / 2 + 0.03); bowC.scale.setScalar(0.62 * w); lidC.add(bowC);
  root.add(walls, floor, lidH.group);
  const n = items.length, s = Math.min(0.5, (w * 0.8) / (n * 1.3));
  const its = items.map((kind, k) => {
    const c = ornamentCard(kind, s), u = k - (n - 1) / 2;
    const ih = hinge(c, { at: new THREE.Vector3(u * ((w * 0.8) / n), floorY + 0.05, -dd / 2 + 0.14), yaw: u * -0.3, flat: PI / 2 - 0.01, rest: 0, open: 0, spring: new FlapSpring({ p: 0, size: 0.25 }) });
    root.add(ih.group);
    return { kind, card: c, hinge: ih, taken: false };
  });
  const ph = label(H.popup(null, null, { node: root, height: h + 0.8, x, z, yaw }), '礼物盒');
  const g = { i, def: d, ph, lidH, items: its, open: false, x, z };
  addPick(root, { act: { type: 'gift', gift: g } });
  for (const it of its) addPick(it.card, { act: { type: 'item', gift: g, item: it } });
  return g;
}
const groundOrns = [];
let life = null, stars = null, confetti = null, free = () => false, taken = [];

if (TEST) {
  const pine = pinePiece(8), bush = bushPiece(3), cane = canePiece(), lantern = lanternPiece(), snow = snowmanPiece(), drift = driftPiece(2);
  H.popup(pine[0], pine[1], { x: 6.6, z: -8.4, cross: true, sway: 0.25 });
  H.popup(bush[0], bush[1], { x: -1.6, z: -3.0 });
  H.popup(cane[0], cane[1], { x: 5.9, z: -5.2, cross: true });
  const lh = H.popup(lantern[0], lantern[1], { x: -1.4, z: -7.4, cross: true }); H.glowing(lh.pivot.children[0]);
  H.popup(snow[0], snow[1], { x: 8.6, z: -6.6, cross: 'half' });
  H.popup(drift[0], drift[1], { x: 3.6, z: -0.6 });
} else {
  GIFT_DEFS.forEach((d, i) => gifts.push(openGift(d, i)));
  addPick(hero.root, { act: { type: 'hero' } });
  addPick(hero.starC, { act: { type: 'star' } });
  topNode.traverse((o) => { if (o.isMesh) o.userData.act = { type: 'topper' }; });

  const P = (pts, paint, opt = {}) => ({ pts, mat: H.printed(pts, paint, { cross: !!opt.cross, res: opt.res ?? 1.15 }), label: opt.label });
  const PR = {
    pine: [8, 15, 23].map((s) => P(...pinePiece(s), { cross: true, label: '松树' })),
    pink: [4, 9].map((s) => P(...pinkTreePiece(s), { cross: true, label: '粉色雪树' })),
    bush: [3, 6, 11].map((s) => P(...bushPiece(s), { label: '浆果丛' })),
    rock: [2, 5].map((s) => P(...rockPiece(s), { label: '雪石' })),
    drift: [2, 7, 12].map((s) => P(...driftPiece(s), { label: '雪堆' })),
    cane: P(...canePiece(), { cross: true, label: '糖果杖' }), lantern: P(...lanternPiece(), { cross: true, label: '路灯' }),
    fence: P(...fencePiece(), { label: '栅栏' }), reindeer: P(...reindeerPiece(), { label: '驯鹿' }), bunny: P(...bunnyPiece(), { label: '兔子' }),
  };
  // keep-out discs: the tree, the house, the gate, the big gift, the cast (wherever a character stands on a first visit); `taken` grows as pieces are placed
  const keep = [[TREE.x, TREE.z, 7.4], [GUEST.x + 1.7, GUEST.z + 0.4, 5.0], [HOUSE.x, HOUSE.z, 6.2], [GATE.x, GATE.z, 5], [9.8, -7.8, 2.6], [-14.6, -7.6, 4.4], [GIFT.x, GIFT.z, 3.6]];
  for (const c of CAST) if (c.home) keep.push([c.home.x, c.home.z, 1.8]);
  for (const d of GIFT_DEFS) keep.push([d.x, d.z, d.w / 2 + 1.1]);
  free = (x, z, r, pathR = 1.7) => keep.every(([a, b, c]) => Math.hypot(x - a, z - b) > c + r) && PATH.dist(x, z) > pathR + r && taken.every(([a, b, c]) => Math.hypot(x - a, z - b) > r + c);
  const stamp = (p, x, z, o = {}) => { const h = H.popup(p.pts, null, { x, z, materials: p.mat, cross: o.cross, scale: o.scale ?? 1, sway: o.sway ?? 0, yaw: o.yaw ?? null }); h.label = p.label; taken.push([x, z, 1.3]); return h; };
  const put = (p, x, z, o = {}) => { const h = H.popup(p.pts, p.paint, { x, z, cross: o.cross, scale: o.scale ?? 1, sway: o.sway ?? 0, yaw: o.yaw ?? null, res: o.res ?? 1.2 }); h.label = o.label; taken.push([x, z, o.r ?? 1.6]); return h; };
  const lamp = (x, z, off = 0) => { const h = stamp(PR.lantern, x, z, { cross: true, scale: 1.2, yaw: yawTo(x, z, off) }); H.glowing(h.pivot.children[0]); H.lamp(x, 4.8, z, 1, 12); };

  // landmarks and the cast round the tree
  const one = (p) => ({ pts: p[0], paint: p[1] });
  const house = gingerbreadHouse(H, HOUSE.x, HOUSE.z, yawTo(HOUSE.x, HOUSE.z, 0)); label(house.h, '姜饼屋');
  const gate = put(one(archGatePiece()), GATE.x, GATE.z, { yaw: yawTo(GATE.x, GATE.z), label: '糖果拱门', r: 4 }); H.glowing(gate.pivot.children[0]);
  const snowH = put(one(snowmanPiece()), 9.8, -7.8, { cross: 'half', yaw: yawTo(9.8, -7.8), label: '雪人' });
  const nutH = put(one(nutcrackerPiece()), 5.4, -9.8, { yaw: yawTo(5.4, -9.8, 0.12), label: '胡桃夹子' });
  const trainH = put(one(trainPiece()), 7.4, -1.9, { yaw: yawTo(7.4, -1.9, -0.25), label: '玩具火车', r: 2.2 });
  const sledH = put(one(sledPiece()), -9.6, 0.6, { yaw: yawTo(-9.6, 0.6, 0.3), label: '雪橇', r: 2.2 });
  const bannerH = put(one(bannerPiece()), -14.6, -7.6, { yaw: yawTo(-14.6, -7.6), label: '告示牌', r: 4 }); H.glowing(bannerH.pivot.children[0]);
  lamp(6.4, -6.6, 0.3); lamp(-7.4, -1.4, -0.3); lamp(-18.4, -2.4, 0.2); lamp(13.4, -5.6, -0.2); lamp(1.5, -17.5, 0);
  stamp(PR.pink[0], -16.5, -12.5, { cross: true, scale: 1.25, sway: 0.2 }); stamp(PR.pink[1], 11.6, -13.2, { cross: true, scale: 1.1, sway: 0.2 });
  stamp(PR.pink[0], 20.5, -6.5, { cross: true, scale: 1.0, sway: 0.2 }); stamp(PR.pink[1], -22.5, -5.5, { cross: true, scale: 1.15, sway: 0.2 });
  stamp(PR.pine[0], 6.8, -8.6, { cross: true, scale: 1.15, sway: 0.25 }); stamp(PR.pine[1], -18.8, -10.8, { cross: true, scale: 1.3, sway: 0.25 });
  stamp(PR.pine[2], 2.6, -12.4, { cross: true, scale: 0.9, sway: 0.25 }); stamp(PR.pine[0], 10.2, -17.6, { cross: true, scale: 1.2, sway: 0.25 });
  stamp(PR.cane, 6.3, -4.6, { cross: true, yaw: yawTo(6.3, -4.6, 0.5) }); stamp(PR.cane, -9.6, 0.4, { cross: true, yaw: yawTo(-9.6, 0.4, -0.4) });
  stamp(PR.cane, -19.4, -5.6, { cross: true, yaw: yawTo(-19.4, -5.6, 0.3) }); stamp(PR.cane, 14.8, -3.6, { cross: true, yaw: yawTo(14.8, -3.6, -0.5) });
  stamp(PR.bush[0], -0.9, -7.6, {}); stamp(PR.bush[1], 4.2, -7.9, {}); stamp(PR.bush[2], -10.4, -4.2, {});
  stamp(PR.drift[0], 3.9, -0.4, { scale: 0.9 }); stamp(PR.drift[1], -5.2, -1.6, { scale: 1.1 });
  stamp(PR.drift[2], 10.4, 1.6, {}); stamp(PR.drift[0], -14.2, 2.8, { scale: 1.2 });
  for (const [fx, fz] of [[18.4, -1.2], [22.4, -2.2], [-18.6, 1.4], [-22.6, 0.2]]) stamp(PR.fence, fx, fz, { yaw: yawTo(fx, fz, fx > 0 ? -0.25 : 0.25) });
  for (const [x, z] of [[-12.6, -1.6], [11.6, -0.6]]) stamp(PR.reindeer, x, z, { yaw: yawTo(x, z), scale: 1.0 });
  for (const [x, z] of [[6.4, 0.4], [-6.4, -0.4]]) stamp(PR.bunny, x, z, { yaw: yawTo(x, z), scale: 0.9 });

  // far rows: nested snow hills along the top edge
  const hillR = rng(31);
  for (const [hx, hz, hw, hh, yaw] of [[-24, -31, 46, 5.2, 0.1], [14, -33, 50, 6, -0.08], [-4, -37, 60, 7.5, 0]]) {
    for (const h of H.stack(hx, hz, [
      { pts: P2.shape.hill(hillR, { w: hw, h: hh, bumps: 3 }), paint: (Q) => { Q.fill('#dfe3f1'); Q.innerShade('#8f96c8', { alpha: 0.4, blurPx: 14 }); }, d: 0 },
      { pts: P2.shape.hill(hillR, { w: hw * 0.86, h: hh * 0.66, bumps: 4 }), paint: (Q) => { Q.fill('#eef0f8'); Q.innerShade('#8f96c8', { alpha: 0.36, blurPx: 14 }); }, d: 2.6 },
    ], { yaw, res: 0.8 })) label(h, '远山');
  }

  // the ornaments lying on the snow: two of each common kind, all face up, waiting to be picked up
  const or = rng(2024);
  GROUND_KINDS.flatMap((k) => [k, k]).forEach((kind, i) => {
    for (let tries = 0; tries < 4000; tries++) {
      const x = -18 + or() * 36, z = -18 + or() * 22.5;
      if (!free(x, z, 0.78, 0.9)) continue;
      taken.push([x, z, 0.78]);
      const holder = new THREE.Group(); holder.position.set(x, 0.035, z); holder.rotation.y = (or() - 0.5) * 1.6;
      const c = ornamentCard(kind, 1); c.rotation.x = -PI / 2 + 0.02; c.position.set(0, 0, 0.7);
      holder.add(c); H.scene.add(holder);
      const o = { id: i, kind, holder, card: c, gone: false };
      addPick(c, { act: { type: 'pickup', orn: o } });
      groundOrns.push(o);
      break;
    }
  });

  // fill: mid pieces on a jittered grid, low pieces between them; never on the path, the tree, the house or in front of 主角
  const fr = rng(77), pick = (arr) => arr[Math.floor(fr() * arr.length)];
  for (let gz = -39; gz <= 7; gz += 6.2) for (let gx = -46; gx <= 46; gx += 6.2) {
    const x = gx + (fr() - 0.5) * 4.4, z = gz + (fr() - 0.5) * 4.4, k = fr();
    if (!free(x, z, 1.5) || !H.inFrame(x, z, 0.25)) continue;
    taken.push([x, z, 1.5]);
    const s = 0.85 + fr() * 0.45;
    if (k < 0.38) stamp(pick(PR.pine), x, z, { cross: true, scale: s, sway: 0.25 });
    else if (k < 0.5) stamp(pick(PR.bush), x, z, { scale: s });
    else if (k < 0.6) stamp(pick(PR.rock), x, z, { scale: s });
    else if (k < 0.7) stamp(PR.cane, x, z, { cross: true, scale: s, yaw: yawTo(x, z, (fr() - 0.5) * 1.2) });
    else if (k < 0.82 && z < -8) stamp(pick(PR.pink), x, z, { cross: true, scale: s * 1.05, sway: 0.2 });
    else stamp(pick(PR.pine), x, z, { cross: true, scale: s * 0.8, sway: 0.25 });
  }
  for (let gz = -38; gz <= 8; gz += 4.4) for (let gx = -46; gx <= 46; gx += 4.4) {
    const x = gx + (fr() - 0.5) * 3.2, z = gz + (fr() - 0.5) * 3.2, k = fr();
    if (!free(x, z, 0.9) || !H.inFrame(x, z, 0.2)) continue;
    taken.push([x, z, 0.9]);
    const s = 0.6 + fr() * 0.4;
    if (k < 0.5) stamp(pick(PR.drift), x, z, { scale: s, yaw: yawTo(x, z, (fr() - 0.5) * 0.5) });
    else if (k < 0.78) stamp(pick(PR.bush), x, z, { scale: s * 0.8 });
    else stamp(pick(PR.rock), x, z, { scale: s });
  }
  // big soft pieces at the near edge: the lens blurs them, they frame the picture
  stamp(PR.pine[1], -13.5, 6.6, { cross: true, scale: 1.5, sway: 0.25 }); stamp(PR.pink[0], 17.5, 6.2, { cross: true, scale: 1.3, sway: 0.2 });
  stamp(PR.cane, -21, 4.6, { cross: true, scale: 1.3, yaw: yawTo(-21, 4.6, 0.4) }); stamp(PR.bush[1], -5.4, 7.2, { scale: 1.4 }); stamp(PR.drift[1], 3.5, 7.6, { scale: 1.5 });

  // life: snowfall, chimney smoke, cardinals, and the bursts for celebrations
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 11, wind: [0.9, 0.35] });
  life.fallers({ count: 80, colors: ['#ffffff', '#f4f6ff', '#e6eaf8'], cut: 'flake', size: [0.1, 0.17], fall: [0.4, 0.75], sway: 0.5, tumble: 1.1, land: 7, wind: 0.45 });
  const snow = createLife({ scene: H.scene, camera: H.camera, heroHeight: 1, seed: 813,
    box: { w: 57, d: 45, h: 19 }, wind: [0.8, 0.2] });
  const flakes = snow.fallers({ count: 550, day: 0, night: 1, colors: ['#ffffff', '#fff6e8', '#c7e2ff'], cut: 'flake',
    size: [0.14, 0.32], fall: [1.6, 3.1], sway: 0.5, tumble: 0.8, land: 0.4, wind: 0.5 });
  flakes.mesh.material.emissive.set('#c9dcff');
  flakes.mesh.material.depthWrite = false;
  flakes.mesh.material.transparent = true;
  snow.reset(H.target);
  H.lamp(-1.8,5.8,-0.7,0.6,10);
  H.onStep((t,dt) => { snow.setNight(nightK); if (nightK > 0) snow.update(dt,H.target); snow.group.visible = nightK > 0; });
  life.puffs({ at: [house.chimney], perEmitter: 4, life: 5.5, rise: 0.5, size: [0.07, 0.15], colors: ['#f6f3f0', '#e9e6ee'] });
  life.flyers({ count: 5, colors: [C.red, C.redDark], cut: 'birdWing', size: 0.24, roam: 2.4, height: [1.4, 3.2], flap: 12 });
  stars = life.bursts({ capacity: 60, cut: 'flake', colors: [C.gold, C.goldPale, C.cream, C.pink], size: [0.14, 0.24], gravity: 1.1, drag: 1.6 });
  confetti = life.bursts({ capacity: 60, cut: 'confetti', colors: [C.red, C.gold, C.pink, C.teal, C.cream], size: [0.1, 0.16], gravity: 1.4, drag: 1.7 });
  life.reset(H.target);
}

// Include the house, hillside, lamps and all the other late additions.
for (const h of H.hinges) addPick(h.pivot, { hinge: h });
const garland = decorateTree(treeMeshes, TREE_G.strings);

// ------------------------------------------------------------------------------------------------ small tools
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const spatial = (x, y, z) => { _v.set(x, y, z).project(H.camera); return { pan: clamp(_v.x, -1, 1), distance: Math.hypot(x - H.target.x, z - H.target.z) * 0.45 }; };
const flap = (key, size, up = true, at = null) => H.recordFlap({ size, up, key, ...(at ? spatial(...at) : { pan: 0, distance: 1 }) });
const anims = [];
const tween = (dur, update, done) => anims.push({ t: 0, dur, update, done });
const celebrate = makeCelebration(H, ornamentCard, tween);
let toastT = 0;
const toast = (text) => { const t = $('toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); };
const tip = $('tip');
const showTip = (text, x, y) => { if (!text) { tip.classList.remove('show'); return; } tip.textContent = text; tip.style.transform = `translate(${clamp(x+16,6,innerWidth-tip.offsetWidth-6)}px, ${clamp(y+18,6,innerHeight-tip.offsetHeight-6)}px)`; tip.classList.add('show'); };
const burst = (at, n = 10, big = false) => { if (stars) stars.spawn(at, { count: n, speed: big ? [0.7, 1.5] : [0.4, 1.0], upBoost: 1.5, scale: big ? 1 : 0.6, life: [0.7, 1.3] }); };

// music: the film's felt-piano tune, looped live
const CH = { C: [48, 55, 60, 64], Am: [45, 52, 57, 60], F: [41, 48, 53, 57], G: [43, 50, 55, 59] };
const bar = (name, melody, beats = 4) => { const [b, t1, t2, t3] = CH[name]; return { beats, chord: [t1, t2, t3], bass: [[0, b, 0.3], [0.5, t1, 0.16], [1, t2, 0.16], [1.5, t3, 0.16], [2.5, t2, 0.15], [3.5, t1, 0.15]].filter(([bt]) => bt < beats), melody }; };
const player = new FeltPianoPlayer({ bpm: 100, seed: 12, bars: [
  bar('C', [[0, 64], [2, 67]]), bar('Am', [[0, 69], [2, 64]]),
  bar('F', [[0, 65], [1, 69], [2, 72]]), bar('G', [[0, 71], [1, 74], [2, 67]]),
  bar('C', [[0, 72], [1, 76], [2, 79]]), bar('Am', [[0, 76], [1, 79], [2, 81], [3, 84]]),
  bar('F', [[0, 81], [1, 77]], 2), bar('G', [[0, 74], [1, 79]], 2),
  bar('C', [[0, 76], [1, 72], [2, 76], [3, 79]]), bar('F', [[0, 77], [1, 72], [2, 69], [3, 72]]),
  bar('G', [[0, 74], [1, 71]], 2), bar('C', [[0, 72]], 2),
] });
const chime = (notes) => { if (state.music) player.chime(notes); };
function setMusic(on) { state.music = on; if (on) player.start(); else player.stop(); const b = $('btnMusic'); b.textContent = on ? '配乐：开' : '配乐：关'; b.classList.toggle('on', on); save(); }

// ------------------------------------------------------------------------------------------------ camera: orbit, zoom, pan
const cam = { az: 0, pitch: 47, dist: 66, x: -1, y: 4.25, z: -7 }, goal = { ...cam };
const LIM = { az: [-1.2, 1.2], pitch: [30, 64], dist: [20, 84], x: [-24, 24], z: [-26, 8] };
if (!state.cam && innerWidth < innerHeight) {
  Object.assign(cam,{ x:-1.6, z:-6.4, pitch:39, dist:56, y:3.25 });
  Object.assign(goal,cam);
}
if (state.cam) Object.assign(cam, state.cam), Object.assign(goal, state.cam);
H.setCameraController((time, dt, ctx) => {
  const k = dt > 0 ? 1 - Math.exp(-dt * 9) : 1;
  for (const key of Object.keys(cam)) cam[key] += (goal[key] - cam[key]) * k;
  ctx.target.set(cam.x, cam.y, cam.z);
  // Keep both foreground faces in the sharp band of the wide shot.
  const wide = clamp((cam.dist - 32) / 24, 0, 1);
  ctx.setFocus(cam.x, cam.y + (3-cam.y)*wide, cam.z + 1.25*wide);
  const p = polarCameraPos({ target: [cam.x, cam.y, cam.z], azim: cam.az, pitchDeg: cam.pitch, dist: cam.dist, time, drift: 0 });
  ctx.camera.position.set(p[0], p[1], p[2]); ctx.camera.lookAt(ctx.target);
  if (ctx.shadowAt.distanceTo(ctx.target) > 2) { ctx.shadowAt.copy(ctx.target); ctx.fitShadow(ctx.lights, ctx.shadowAt); }
});
const orbit = (dx, dy) => { goal.az = clamp(goal.az - dx * 0.005, ...LIM.az); goal.pitch = clamp(goal.pitch + dy * 0.2, ...LIM.pitch); };
const pan = (dx, dy) => { const k = goal.dist * 0.0016, c = Math.cos(cam.az), s = Math.sin(cam.az); goal.x = clamp(goal.x - (dx * c + dy * s) * k, ...LIM.x); goal.z = clamp(goal.z - (-dx * s + dy * c) * k, ...LIM.z); };
const zoom = (dy) => { goal.dist = clamp(goal.dist * Math.exp(dy * 0.0012), ...LIM.dist); };

// ------------------------------------------------------------------------------------------------ picking
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const canvas = H.renderer.domElement;
function setRay(cx, cy) { const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, H.camera); }
const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
// cards are single-sided meshes; test both faces so a wing seen from behind still takes ornaments
function cast(objs) {
  const seen = new Set(), restore = [];
  for (const o of objs) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) if (m && !seen.has(m)) { seen.add(m); if (m.side !== THREE.DoubleSide) { restore.push([m, m.side]); m.side = THREE.DoubleSide; } } }
  const hits = ray.intersectObjects(objs, false);
  for (const [m, s] of restore) m.side = s;
  return hits;
}
function pick(cx, cy) {
  setRay(cx, cy);
  const hits = cast(pickables);
  for (const hit of hits) {
    const o = hit.object;
    if (!shown(o)) continue;
    if (o.userData.act) return { act: o.userData.act, point: hit.point, object: o };
    if (o.userData.orn) return { orn: o.userData.orn, point: hit.point, object: o };
    if (o.userData.hinge) return { hinge: o.userData.hinge, point: hit.point, object: o };
  }
  return null;
}
let heroStage = 0;   // 0 closed, 4 open, 5 collected (same save codes)
function describe(hit) {
  if (!hit) return '';
  const a = hit.act;
  if (a) {
    if (a.type === 'pickup') return `${ORNAMENTS[a.orn.kind].name} · 点击捡起`;
    if (a.type === 'gift') return a.gift.ph.open < 0.5 ? '礼物盒 · 点击立起' : a.gift.open ? '礼物盒 · 点击合上' : '礼物盒 · 点击打开';
    if (a.type === 'item') return a.gift.open ? `${ORNAMENTS[a.item.kind].name} · 点击收进收纳盒` : '礼物盒 · 先把盖子打开';
    if (a.type === 'hero' || a.type === 'star') return !hero.h.open ? '大礼物 · 点击立起' : heroStage === 0 ? '点击打开大礼物' : heroStage === 4 ? '树顶星 · 点击收下' : '空礼盒 · 点击放倒';
    if (a.type === 'topper') return '树顶星';
    if (a.type === 'figure') return `${figName(a.fig)} · ${a.fig.h.open < 0.5 ? '点击立起' : '拖动移动，点击选中'}`;
  }
  if (hit.orn) return `${ORNAMENTS[hit.orn.kind].name} · 拖动移位，拖出树外收回`;
  if (hit.hinge) { const n = hit.hinge.label || '纸件'; return hit.hinge.open < 0.5 ? `${n} · 点击立起` : `${n} · 点击放倒`; }
  return '';
}

// ------------------------------------------------------------------------------------------------ the tray
const iconCache = {};
const iconFor = (id) => iconCache[id] || (iconCache[id] = ornamentIcon(id, 72));
function renderTray(bump = null) {
  const box = $('trayItems'); box.innerHTML = '';
  let n = 0;
  for (const id of ORNAMENT_IDS) {
    const c = state.inv[id] || 0; if (!c) continue; n += c;
    const chip = document.createElement('div'); chip.className = 'chip' + (id === bump ? ' bump' : ''); chip.title = `${ORNAMENTS[id].name}：按住拖到圣诞树上`;
    const src = iconFor(id), cv = document.createElement('canvas'); cv.width = 88; cv.height = 88;
    const s = Math.min(88 / src.width, 88 / src.height); cv.getContext('2d').drawImage(src, (88 - src.width * s) / 2, (88 - src.height * s) / 2, src.width * s, src.height * s);
    chip.appendChild(cv); const cnt = document.createElement('span'); cnt.className = 'cnt'; cnt.textContent = String(c); chip.appendChild(cnt);
    chip.addEventListener('pointerdown', e => { if (e.button === 0 && !photoMode) beginPointer(e,id); });
    box.appendChild(chip);
  }
  $('trayEmpty').style.display = n ? 'none' : 'block';
  const st = $('treeStat'); if (st) st.textContent = `树上装饰 ${state.tree.length} 件 · 收纳盒 ${n} 件`;
}
const give = (kind, n = 1) => { state.inv[kind] = (state.inv[kind] || 0) + n; renderTray(kind); chime([72, 76, 79, 84]); save(); };

// something leaves the scene and flies to the tray at the bottom of the screen
function flyToTray(obj, done) {
  H.scene.attach(obj);
  const p0 = obj.position.clone(), q0 = obj.quaternion.clone();
  const dir = H.camera.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(H.camera.quaternion);
  const d = 9, hh = d * Math.tan((H.camera.fov * PI) / 360);
  const p2 = H.camera.position.clone().addScaledVector(dir, d).addScaledVector(up, -hh * 0.98);
  tween(0.6, (u) => { const e = u * u * (3 - 2 * u); obj.position.lerpVectors(p0, p2, e); obj.position.y += Math.sin(PI * u) * 1.4; obj.quaternion.slerpQuaternions(q0, H.camera.quaternion, e); },
    () => { obj.removeFromParent(); if (done) done(); });
}

// ------------------------------------------------------------------------------------------------ tasks
const TASKS = [
  { id: 'raise', text: '立起 10 件纸艺', test: () => H.hinges.filter((h) => h.open > 0.5).length >= 10 },
  { id: 'gift', text: '打开 3 个礼物盒', test: () => state.tasks.gifts >= 3 },
  { id: 'tree', text: '给圣诞树挂上 12 件装饰', test: () => state.tree.length >= 12 },
  { id: 'top', text: '把星星挂上树顶', test: () => state.topper },
  { id: 'fig', text: '拼一个纸艺小人', test: () => state.figs.some((f) => !f.cast) },
  { id: 'photo', text: '拍一张合影', test: () => state.tasks.photos >= 1 },
];
function renderTasks() {
  const ul = $('taskList'); ul.innerHTML = '';
  for (const t of TASKS) { const li = document.createElement('li'); if (state.done[t.id]) li.className = 'done'; li.innerHTML = '<i></i>'; li.appendChild(document.createTextNode(t.text)); ul.appendChild(li); }
  const n = TASKS.filter((t) => state.done[t.id]).length;
  $('taskCount').textContent = `${n}/${TASKS.length}`;
  $('treeStat').textContent = `树上装饰 ${state.tree.length} 件 · 收纳盒 ${Object.values(state.inv).reduce((a, b) => a + b, 0)} 件`;
}
function checkTasks() {
  let changed = false;
  for (const t of TASKS) if (!state.done[t.id] && t.test()) {
    state.done[t.id] = 1; changed = true; toast('完成：' + t.text);
    if (confetti) confetti.spawn([TREE.x, 9, TREE.z + 3], { count: 18, speed: [0.8, 1.7], upBoost: 1.6, scale: 0.9, life: [1.2, 2.0] });
    chime([76, 79, 84, 88]);
  }
  if (changed && TASKS.every((t) => state.done[t.id]) && !state.done.all) {
    state.done.all = 1; toast('全部完成！圣诞快乐'); state.eve = false; state.night = true; syncEve();
    if (confetti) for (const [x, z] of [[TREE.x, TREE.z + 3], [GUEST.x, GUEST.z], [GIFT.x, GIFT.z]]) confetti.spawn([x, 7, z], { count: 20, speed: [0.8, 1.8], upBoost: 1.7, scale: 1, life: [1.3, 2.2] });
  }
  if (changed) { renderTasks(); save(); }
}
function syncEve() {
  $('btnEve').textContent = state.eve ? '白天' : '傍晚';
  $('btnEve').classList.toggle('on', state.eve);
  $('btnNight').textContent = state.night ? '白天' : '夜晚';
  $('btnNight').classList.toggle('on', state.night);
  $('btnLights').textContent = '彩灯 · ' + lightModes[state.lights];
}

// ------------------------------------------------------------------------------------------------ actions
function toggleHinge(h) {
  const up = h.open < 0.5;
  if (treeHs.includes(h)) treeHs.forEach(wing => H.fold(wing, up));
  else H.fold(h, up);
  if (up) { state.tasks.raised++; burst([h.x, 1.2, h.z], 4); }
  checkTasks(); save();
}
function clickGift(g) {
  if (g.ph.open < 0.5) { H.fold(g.ph, true); checkTasks(); return; }
  g.open = !g.open;
  g.lidH.set(g.open ? 1 : 0);
  g.items.forEach((it, k) => { if (!it.taken) it.hinge.set(g.open ? 1 : 0, g.open ? 0.22 + k * 0.12 : 0); });
  flap('lid' + g.i, 0.5, g.open, [g.x, 2, g.z]);
  const s = state.gifts[g.i] || (state.gifts[g.i] = { open: false, taken: [] });
  if (g.open && !s.counted) { state.tasks.gifts++; s.counted = true; }
  s.open = g.open;
  if (g.open) {
    const at = [g.x, g.def.h + 0.45, g.z];
    celebrate(at, false);
    confetti?.spawn(at, { count: 24, speed: [0.52,1.16], upBoost: 1.8, scale: 0.48, life: [0.85,1.55] });
  }
  checkTasks(); save();
}
function clickItem(g, it) {
  if (!g.ph.open || !g.open) return clickGift(g);
  if (it.taken) return;
  it.taken = true; dropPick(it.card);
  const s = state.gifts[g.i] || (state.gifts[g.i] = { open: true, taken: [] });
  s.taken = [...new Set([...(s.taken || []), g.items.indexOf(it)])];
  flyToTray(it.card); give(it.kind);
}
function clickHero() {
  if (!hero.h.open || heroStage === 5) return toggleHinge(hero.h);
  if (heroStage === 4) {
    heroStage = state.hero = 5;
    dropPick(hero.starC);
    flyToTray(hero.starC);
    give('topstar');
    toast('得到树顶星！从收纳盒拖到树顶，或轻点星星');
    return;
  }
  heroStage = state.hero = 4;
  hero.lids[0].set(1);
  hero.starH.set(1, 0.18);
  hero.starC.visible = true;
  const at = [GIFT.x, 2.2, GIFT.z];
  celebrate(at, true);
  confetti?.spawn(at, { count: 44, speed: [0.6,1.45], upBoost: 1.85, scale: 0.6, life: [1,1.8] });
  state.tasks.gifts++;
  toast('唯一的树顶星，轻点收下');
  checkTasks(); save();
}
function pickupGround(o) {
  if (o.gone) return;
  o.gone = true; state.taken[o.id] = 1; dropPick(o.card);
  const c = o.card, x0 = c.rotation.x, holder = o.holder;
  flap('pick' + o.id, 0.3, true, [holder.position.x, 0.5, holder.position.z]);
  tween(0.24, (u) => { const e = 1 - (1 - u) ** 3; c.rotation.x = lerp(x0, 0, e); c.position.y = e * 0.7; }, () => flyToTray(c, () => holder.removeFromParent()));
  give(o.kind);
}
function placeOnTree(kind, spot, quiet = false) {
  const m = treeMeshes[spot.k]; if (!m) return;
  const T = m.userData.card.thickness;
  const c = ornamentCard(kind, ORN_S);
  c.position.set(spot.x, spot.y - hangOf(kind), spot.side * (T / 2 + 0.056));
  c.rotation.set(0, spot.side > 0 ? 0 : PI, spot.rot || 0);
  garland.hang(c, kind);
  m.add(c);
  const rec = { kind, k: spot.k, x: +spot.x.toFixed(3), y: +spot.y.toFixed(3), side: spot.side, rot: spot.rot };
  addPick(c, { orn: { kind, rec, card: c } });
  state.tree.push(rec); placed.push(c);
  if (!quiet) { flap('hang' + state.tree.length, 0.25, true, [TREE.x, spot.y, TREE.z]); burst([TREE.x, spot.y, TREE.z + 1.5], 4); chime([79, 84]); }
  checkTasks(); save();
}
function removeFromTree(orn) {
  dropPick(orn.card); orn.card.removeFromParent();
  const pi = placed.indexOf(orn.card); if (pi >= 0) placed.splice(pi, 1);
  const i = state.tree.indexOf(orn.rec); if (i >= 0) state.tree.splice(i, 1);
}
function placeTopper() {
  if (state.topper) return;
  state.topper = true; state.inv.topstar = 0;
  topH.group.visible = true; topH.reset(0); topH.set(1);
  flap('topper', 0.7, true, [TREE.x, TREE_G.tip, TREE.z]);
  burst([TREE.x, TREE_G.tip + 1, TREE.z], 24, true);
  toast('树顶星挂好了！');
  checkTasks(); save();
}

// ---- dragging an ornament (from the tray, or one already on the tree)
let drag = null;
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function startOrnDrag(o, cx, cy) {
  if (drag) return;
  if (o.from) removeFromTree(o.from);
  const ghost = ornamentCard(o.kind, ORN_S); H.scene.add(ghost);
  drag = { kind: o.kind, from: o.from || null, ghost, spot: null, top: false, rot: (Math.random() - 0.5) * 0.24 };
  updateOrnDrag(cx, cy);
}
function updateOrnDrag(cx, cy) {
  const d = drag; if (!d) return;
  setRay(cx, cy);
  const r = canvas.getBoundingClientRect(), up = treeUp(), hang = hangOf(d.kind);
  d.spot = null; d.top = false; d.busy = false;
  let ok = false;
  const th = up ? cast(treeMeshes)[0] : null, tl = th ? th.object.worldToLocal(th.point.clone()) : null;
  if (up && d.kind === 'topstar' && !state.topper) {
    const tp = topC.getWorldPosition(_v).project(H.camera);
    const sx = r.left + (tp.x * 0.5 + 0.5) * r.width, sy = r.top + (-tp.y * 0.5 + 0.5) * r.height;
    if (Math.hypot(cx - sx, cy - sy) < 90 || (tl && tl.y > TREE_G.tip - 1.6)) {
      d.top = true; ok = true;
      topC.getWorldPosition(d.ghost.position); d.ghost.quaternion.copy(topC.getWorldQuaternion(_q));
    }
  }
  if (d.kind !== 'topstar' && !ok && th && validSpot(tl.x, tl.y)) {
    const m = th.object, side = tl.z >= 0 ? 1 : -1;
    if (crowded(m.userData.treeK, side, tl.x, tl.y, d.kind)) d.busy = true;
    else {
      d.spot = { k: m.userData.treeK, x: tl.x, y: tl.y, side, rot: d.rot }; ok = true;
      d.ghost.position.copy(m.localToWorld(new THREE.Vector3(tl.x, tl.y - hang, side * (m.userData.card.thickness / 2 + 0.056))));
      d.ghost.quaternion.copy(m.getWorldQuaternion(_q)).multiply(_q2.setFromEuler(new THREE.Euler(0, side > 0 ? 0 : PI, d.rot)));
    }
  }
  if (!ok) {
    const n = H.camera.getWorldDirection(_v).setY(0).normalize();
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, new THREE.Vector3(TREE.x, 4, TREE.z));
    if (ray.ray.intersectPlane(pl, _v)) d.ghost.position.copy(_v);
    d.ghost.quaternion.copy(H.camera.quaternion);
  }
  showTip(d.top ? '松手：挂上树顶' : d.spot ? '松手：挂在这里' : d.busy ? '这里已经有装饰了，换个位置' : !up ? '先点一下圣诞树，让它立起来' : d.from ? '松手：收回收纳盒' : '拖到圣诞树上', cx, cy);
}
function endOrnDrag() {
  const d = drag; if (!d) return;
  drag = null; d.ghost.removeFromParent(); showTip('');
  if ((d.spot || d.top) && !treeUp()) { if (d.from) give(d.kind); return toast('先点一下圣诞树，让它立起来'); }
  if (d.top) { state.inv.topstar = Math.max(0, (state.inv.topstar || 0) - 1); placeTopper(); }
  else if (d.spot) { if (!d.from) state.inv[d.kind] = Math.max(0, (state.inv[d.kind] || 0) - 1); placeOnTree(d.kind, d.spot); }
  else if (d.from) { give(d.kind); toast(`已收回：${ORNAMENTS[d.kind].name}`); }
  renderTray(); checkTasks(); save();
}

// ---- figures
const figs = [];
let selFig = null;
const figName = (fig) => CAST_BY_ID[fig.f.cast]?.name ?? '纸艺小人';
// a clear patch of snow in front of the tree for a new figure: off the path, clear of the gifts and the tree, and its card
// (a thin upright strip) cutting through no scenery, no ornament on the snow and no other figure
function figSpot(scale = 1) {
  const w = 1.15 * scale;
  const clear = (x, z, a, b, r) => { const dx = a - x, t = Math.max(-w, Math.min(w, dx)); return Math.hypot(dx - t, z - b) > r; };
  const open = (x, z) => PATH.dist(x, z) > 1.7 && taken.every(([a, b, c]) => clear(x, z, a, b, c > 1 ? c + 0.2 : c * 0.8 + 0.2))   // low drifts and bushes may stand close behind it
    && Math.hypot(TREE.x - x, TREE.z - z) > 5 && Math.hypot(GIFT.x - x, GIFT.z - z) > 4.2
    && GIFT_DEFS.every((d) => Math.hypot(d.x - x, d.z - z) > d.w / 2 + 1.3)
    && groundOrns.every((o) => o.gone || clear(x, z, o.holder.position.x, o.holder.position.z + 0.4, 0.95));
  let best = null;
  const C = H.camera.position;
  for (let z = 1; z >= -7.5; z -= 0.5) for (let x = -12; x <= 12; x += 0.5) {
    if (!open(x, z) || !figs.every((g) => Math.hypot(g.f.x - x, g.f.z - z) > 2.4 + Math.max(0, g.f.scale - 1) * 1.2)) continue;
    let d = Math.hypot(x + 1.2, z + 1.8) + Math.abs(x + 1.2) * 0.3;
    for (const g of figs) {   // seen from the camera: not in front of someone, and not hidden behind
      const dx = x - g.f.x, dz = z - g.f.z, cx = C.x - g.f.x, cz = C.z - g.f.z, cl = Math.hypot(cx, cz) || 1;
      const along = (dx * cx + dz * cz) / cl, across = Math.abs(dx * cz - dz * cx) / cl;
      const ov = 1.25 * (g.f.scale + scale) - across;   // how much the two cards would overlap on screen
      if (ov > 0) d += (along > 0 ? 3 : 1.5) * ov;
    }
    if (!best || d < best.d) best = { x, z, d };
  }
  return best || { x: -3.4 + (figs.length % 6) * 1.8, z: -1.2 + Math.floor(figs.length / 6) * 1.8 };
}
function addFigure(f, raise = true) {
  let h, card;
  const c = CAST_BY_ID[f.cast];
  if (c) ({ h, card } = c.build(H, { x: f.x, z: f.z, yaw: f.yaw, scale: f.scale }));   // a complete character: its own file builds it
  else {
    const [pts, paint] = figurePiece(f.parts);
    card = makeCard(pts, { paper: H.paper, thickness: 0.08, edgeWidth: 0.08, pxPerUnit: 56, effects: 1, seed: 900 + f.id, back: 'mirror', paint });
    h = H.popup(null, null, { node: card, height: 5.6 * f.scale, x: f.x, z: f.z, yaw: f.yaw, scale: f.scale });
  }
  const fig = { f, h, card };
  h.label = figName(fig);
  addPick(card, { act: { type: 'figure', fig } });
  figs.push(fig);
  if (raise) H.fold(h, true, 0.05);
  return fig;
}
function removeFigure(fig) {
  dropPick(fig.card); fig.h.group.removeFromParent();
  const hi = H.hinges.indexOf(fig.h); if (hi >= 0) H.hinges.splice(hi, 1);
  const i = figs.indexOf(fig); if (i >= 0) figs.splice(i, 1);
  const j = state.figs.indexOf(fig.f); if (j >= 0) state.figs.splice(j, 1);
  if (selFig === fig) selectFig(null);
  if (ws.edit === fig) ws.edit = null;
}
function selectFig(fig) {
  selFig = fig; $('figbar').classList.toggle('hidden', !fig || photoMode);
  if (fig) { $('figbar').querySelector('b').textContent = figName(fig); $('figEdit').classList.toggle('hidden', !!fig.f.cast); }
}
function moveFig(cx, cy) {
  const fig = selFig; if (!fig) return;
  setRay(cx, cy);
  if (ray.ray.intersectPlane(groundPlane, _v)) { fig.f.x = clamp(_v.x, -24, 24); fig.f.z = clamp(_v.z, -20, 8); fig.h.group.position.x = fig.f.x; fig.h.group.position.z = fig.f.z; }
}

// ------------------------------------------------------------------------------------------------ pointer input
let photoMode = false;
const ptr = { mode: null, down: null };
const touches = new Map();
function span() {
  const [a,b] = touches.values();
  return { x: (a.x+b.x)/2, y: (a.y+b.y)/2, d: Math.max(10,Math.hypot(a.x-b.x,a.y-b.y)) };
}
function cancelDrag() {
  if (drag) {
    const { ghost, from } = drag;
    ghost.removeFromParent(); drag = null;
    if (from) placeOnTree(from.kind, from.rec, true);
  }
  ptr.down = ptr.mode = null;
  showTip(''); canvas.style.cursor = 'grab';
}
function beginPointer(e, kind = null) {
  if (e.button > 2) return;
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId,{ x:e.clientX, y:e.clientY });
    if (touches.size > 1) {
      cancelDrag();
      ptr.pinch = span();
      return;
    }
  }
  if (ptr.down) return;
  const hit = kind || photoMode ? null : pick(e.clientX,e.clientY);
  ptr.down = { id:e.pointerId, x:e.clientX, y:e.clientY, lx:e.clientX, ly:e.clientY,
    moved:0, limit:e.pointerType === 'touch' ? 9 : 5, button:e.button, kind, hit };
  ptr.mode = 'cam';
  if (kind || (e.button === 0 && hit?.orn)) ptr.mode = 'orn';
  if (e.button === 0 && hit?.act?.type === 'figure' && hit.act.fig.h.open) ptr.mode = 'fig';
  if (e.target.hasPointerCapture?.(e.pointerId) === false && e.isTrusted) e.target.setPointerCapture(e.pointerId);
}
canvas.addEventListener('pointerdown', e => {
  setMenu(false);
  $('tasks').classList.remove('open');
  beginPointer(e);
});
addEventListener('pointermove', e => {
  if (touches.has(e.pointerId)) {
    touches.set(e.pointerId,{ x:e.clientX, y:e.clientY });
    if (touches.size > 1) {
      const next = span(), old = ptr.pinch;
      goal.dist = clamp(goal.dist*old.d/next.d,...LIM.dist);
      pan(next.x-old.x,next.y-old.y);
      ptr.pinch = next;
      return;
    }
  }
  const d = ptr.down;
  if (!d) {
    if (e.pointerType === 'touch' || e.target !== canvas || photoMode) { showTip(''); return; }
    const now = performance.now(); if (now - (ptr.hoverT || 0) < 55) return; ptr.hoverT = now;
    const hit = pick(e.clientX,e.clientY);
    showTip(describe(hit),e.clientX,e.clientY); canvas.style.cursor = hit ? 'pointer' : 'grab';
    return;
  }
  if (d.id !== e.pointerId) return;
  d.moved = Math.max(d.moved,Math.hypot(e.clientX-d.x,e.clientY-d.y));
  if (d.moved < d.limit) return;
  if (ptr.mode === 'cam') {
    const dx=e.clientX-d.lx, dy=e.clientY-d.ly;
    d.lx=e.clientX; d.ly=e.clientY;
    if (d.button === 2 || e.shiftKey) pan(dx,dy); else orbit(dx,dy);
    canvas.style.cursor = 'grabbing'; showTip('');
  } else if (ptr.mode === 'orn') {
    if (!drag) startOrnDrag({ kind:d.kind || d.hit.orn.kind, from:d.hit?.orn },e.clientX,e.clientY);
    else updateOrnDrag(e.clientX,e.clientY);
  } else if (ptr.mode === 'fig') {
    if (selFig !== d.hit.act.fig) selectFig(d.hit.act.fig);
    moveFig(e.clientX,e.clientY);
  }
});
addEventListener('pointerup', e => {
  if (touches.delete(e.pointerId) && ptr.pinch) {
    if (touches.size === 0) { ptr.pinch = null; state.cam = {...goal}; save(); }
    else if (touches.size >= 2) ptr.pinch = span();
    return;
  }
  const d = ptr.down;
  if (!d || d.id !== e.pointerId) return;
  ptr.down = ptr.mode = null; canvas.style.cursor = 'grab';
  if (drag) { updateOrnDrag(e.clientX,e.clientY); endOrnDrag(); }
  else if (d.moved < d.limit && d.button === 0) {
    if (d.kind === 'topstar' && state.inv.topstar && !state.topper) {
      if (!treeUp()) return toast('先立起圣诞树');
      state.inv.topstar = 0; placeTopper(); renderTray();
    } else if (d.kind) toast('向上拖到树枝上，松手挂好');
    else { if (!d.hit) selectFig(null); click(d.hit); }
  } else { state.cam = {...goal}; save(); }
});
addEventListener('pointercancel', e => {
  touches.delete(e.pointerId);
  if (!touches.size) ptr.pinch = null;
  if (ptr.down?.id === e.pointerId) cancelDrag();
});
addEventListener('blur', () => { touches.clear(); ptr.pinch = null; cancelDrag(); });
canvas.addEventListener('pointerleave', () => showTip(''));
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY); state.cam = { ...goal }; save(); }, { passive: false });
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (photoMode || drag || e.pointerType === 'touch') return;
  const hit = pick(e.clientX, e.clientY);
  if (hit?.orn) { removeFromTree(hit.orn); give(hit.orn.kind); toast(`已收回：${ORNAMENTS[hit.orn.kind].name}`); renderTasks(); save(); }
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (drag) cancelDrag(); else if (photoMode) setPhoto(false); else if (ws.open) setWorkshop(false); } });

function click(hit) {
  if (!hit || photoMode) return;
  const a = hit.act;
  if (a) {
    if (a.type === 'pickup') return pickupGround(a.orn);
    if (a.type === 'gift') return clickGift(a.gift);
    if (a.type === 'item') return clickItem(a.gift, a.item);
    if (a.type === 'hero') return clickHero();
    if (a.type === 'star') return clickHero();
    if (a.type === 'topper') return toggleHinge(treeHs[0]);
    if (a.type === 'figure') { const fig = a.fig; if (fig.h.open < 0.5) { H.fold(fig.h, true); checkTasks(); } else selectFig(fig); return; }
  }
  if (hit.orn) return;                              // on the tree: only dragging moves it
  if (hit.hinge) return toggleHinge(hit.hinge);
}

// ------------------------------------------------------------------------------------------------ workshop
const ws = { open: false, parts: { ...DEFAULT_FIGURE }, group: CAST.length ? 'cast' : 'head', cast: CAST[0]?.id ?? null, edit: null, icons: new Map() };
const wsIcon = (key, id) => { const k = key + ':' + id; if (!ws.icons.has(k)) ws.icons.set(k, figureIcon({ ...DEFAULT_FIGURE, [key]: id }, 24)); return ws.icons.get(k); };
// the complete characters: one flat print each, used for the option tile and the preview
const wsCastIcon = (id) => { const k = 'cast:' + id; if (!ws.icons.has(k)) { const [pts, paint] = CAST_BY_ID[id].icon(); ws.icons.set(k, P2.printCard(pts, { pxPerUnit: 60, paint, seed: 7 }).canvas); } return ws.icons.get(k); };
const wsMode = () => { const cast = ws.group === 'cast'; $('wsHint').textContent = cast ? '选一个完整角色，放到广场' : '挑组件，拼一个纸人'; $('wsRand').classList.toggle('hidden', cast); };
function wsPreview() {
  const src = ws.group === 'cast' ? wsCastIcon(ws.cast) : figureIcon(ws.parts, 60), c = $('wsCanvas'), g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  const s = Math.min(c.width / src.width, c.height / src.height);
  g.drawImage(src, (c.width - src.width * s) / 2, (c.height - src.height * s) / 2, src.width * s, src.height * s);
}
function wsTabs() {
  const box = $('wsTabs'); box.innerHTML = '';
  for (const G of CAST.length ? [{ key: 'cast', name: '完整角色' }, ...GROUPS] : GROUPS) { const b = document.createElement('button'); b.textContent = G.name; if (G.key === ws.group) b.className = 'on'; b.onclick = () => { ws.group = G.key; wsMode(); wsTabs(); wsOpts(); wsPreview(); }; box.appendChild(b); }
}
function wsOpts() {
  const box = $('wsOpts'); box.innerHTML = '';
  wsCastFoot();
  if (ws.group === 'cast') {
    box.classList.remove('colors');
    for (const c of CAST) {
      const d = document.createElement('div'); d.className = 'opt' + (ws.cast === c.id ? ' sel' : '');
      const src = wsCastIcon(c.id), cv = document.createElement('canvas'); cv.width = 92; cv.height = 152;
      const s = Math.min(92 / src.width, 152 / src.height); cv.getContext('2d').drawImage(src, (92 - src.width * s) / 2, (152 - src.height * s) / 2, src.width * s, src.height * s);
      d.appendChild(cv); d.appendChild(document.createTextNode(c.name));
      if (c.uploaded) { const t = document.createElement('i'); t.className = 'tag'; t.textContent = '自传'; d.appendChild(t); }
      d.onclick = () => { ws.cast = c.id; wsOpts(); wsPreview(); }; box.appendChild(d);
    }
    return;
  }
  const G = GROUPS.find((g) => g.key === ws.group);
  if (G.colors) {
    box.classList.add('colors');
    for (const [col, name] of G.colors) {
      const d = document.createElement('div'); d.className = 'sw' + (String(ws.parts[G.key]).toLowerCase() === col.toLowerCase() ? ' sel' : ''); d.style.background = col; d.title = name;
      d.onclick = () => { ws.parts[G.key] = col; wsOpts(); wsPreview(); }; box.appendChild(d);
    }
    return;
  }
  box.classList.remove('colors');
  for (const [id, part] of Object.entries(G.list)) {
    const d = document.createElement('div'); d.className = 'opt' + (ws.parts[G.key] === id ? ' sel' : '');
    const src = wsIcon(G.key, id), cv = document.createElement('canvas'); cv.width = 92; cv.height = 152;
    const s = Math.min(92 / src.width, 152 / src.height); cv.getContext('2d').drawImage(src, (92 - src.width * s) / 2, (152 - src.height * s) / 2, src.width * s, src.height * s);
    d.appendChild(cv); d.appendChild(document.createTextNode(part.name));
    d.onclick = () => { ws.parts[G.key] = id; wsOpts(); wsPreview(); }; box.appendChild(d);
  }
}
function setWorkshop(on, fig = null) {
  ws.open = on; ws.edit = fig;
  $('workshop').classList.toggle('hidden', !on);
  if (on) {
    if (fig) { ws.parts = { ...fig.f.parts }; if (ws.group === 'cast') ws.group = 'head'; }   // only a built figure can be edited
    $('wsGo').textContent = fig ? '保存修改' : '放到广场';
    wsMode(); wsTabs(); wsOpts(); wsPreview();
  }
}

// ---- characters uploaded by the visitor (cast/_upload.js): add or update from a .json file, delete with the figures standing on the square
const wsCastSel = () => CAST_BY_ID[ws.cast];
const wsCastFoot = () => { const cast = ws.group === 'cast', c = cast ? wsCastSel() : null; $('wsUp').classList.toggle('hidden', !cast); $('wsTpl').classList.toggle('hidden', !cast); $('wsDel').classList.toggle('hidden', !(c && c.uploaded)); $('wsExp').classList.toggle('hidden', !(c && c.flat)); };
async function wsUpload(file) {
  if (!file) return;
  if (!/\.json$/i.test(file.name)) return toast('请上传 .json 角色文件');
  if (file.size > DRAWING_MAX) return toast('文件太大（上限 256 KB）');
  let r;
  try { r = parseUpload(await file.text()); } catch (e) { return toast('文件读不出来'); }
  if (r.error) return toast('文件不能用：' + r.error);
  if (r.kind !== 'drawing' && file.size > 65536) return toast('文件太大（上限 64 KB）');
  if (BUILTIN_IDS.has(r.id)) return toast(`id「${r.id}」是内置角色的，请换一个`);
  const at = uploads.findIndex((u) => u.id === r.id);
  if (at < 0 && uploads.length >= UPLOAD_MAX) return toast(`最多上传 ${UPLOAD_MAX} 个角色，先删掉一个`);
  const c = makeUpload(r);
  try { const [pts, paint] = c.icon(); ws.icons.set('cast:' + c.id, P2.printCard(pts, { pxPerUnit: 60, paint, seed: 7 }).canvas); } catch (e) { return toast('文件不能用：这个角色画不出来'); }
  const next = uploads.slice(); if (at >= 0) next[at] = r; else next.push(r);
  if (!saveUploads(next)) return toast('浏览器存不下这个角色，可能存储空间已满');
  uploads.length = 0; uploads.push(...next);
  if (at >= 0) {                              // the same id again: the figures on the square get the new drawing
    removeCast(r.id);
    for (const fig of figs.filter((g) => g.f.cast === r.id)) { const f = fig.f, up = fig.h.open > 0.5; removeFigure(fig); state.figs.push(f); addFigure(f, up); }
  }
  addCast(c);
  ws.cast = c.id; wsOpts(); wsPreview();
  toast(at >= 0 ? `已更新「${c.name}」` : `已添加「${c.name}」，可以放到广场了`);
}
async function wsDeleteCast() {
  const c = wsCastSel(); if (!c || !c.uploaded) return;
  const mine = figs.filter((g) => g.f.cast === c.id), n = mine.length;
  if (!(await ask(`删除「${c.name}」这个角色？${n ? `广场上的 ${n} 个小人也会一起删掉。` : ''}`, '删除'))) return;
  for (const fig of mine) removeFigure(fig);
  removeCast(c.id); ws.icons.delete('cast:' + c.id);
  const i = uploads.findIndex((u) => u.id === c.id); if (i >= 0) uploads.splice(i, 1);
  saveUploads(uploads);
  if (!wsCastSel()) ws.cast = CAST[0]?.id ?? null;
  wsTabs(); wsOpts(); wsPreview(); renderTasks(); save();
  toast(`已删除「${c.name}」`);
}
// a flat character -> a drawing file (shapes and colours, no code): upload it on any page to get the character back
function wsExportCast() {
  const c = wsCastSel(); if (!c || !c.flat) return;
  let text;
  try { text = drawingText(exportDrawing(c)); } catch (e) { return toast('这个角色导出不了：' + (e && e.message ? e.message : '画法里有不支持的操作')); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = `${c.name}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(`已导出「${c.name}」`);
}
function ask(text, yes = '确定') {             // a yes/no box in the page's own style
  return new Promise((res) => {
    $('askText').textContent = text; $('askYes').textContent = yes; $('ask').classList.remove('hidden');
    const done = (v) => { $('ask').classList.add('hidden'); $('askYes').onclick = $('askNo').onclick = null; res(v); };
    $('askYes').onclick = () => done(true); $('askNo').onclick = () => done(false);
  });
}

// ------------------------------------------------------------------------------------------------ photo
function setPhoto(on) { photoMode = on; document.body.classList.toggle('photo', on); $('photoBar').classList.toggle('hidden', !on); if (on) { selectFig(null); setWorkshop(false); } }
function shoot() {
  const fl = $('flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  const url = H.photo(clamp(2880 / canvas.clientWidth, 1, 2));
  state.tasks.photos++; checkTasks(); save();
  compose(url);
}
function compose(url) {
  const img = new Image();
  img.onload = () => {
    const W = img.width, H = img.height, m = Math.round(W * 0.028), b = Math.round(W * 0.085);
    const c = document.createElement('canvas'); c.width = W + m * 2; c.height = H + m + b;
    const g = c.getContext('2d');
    g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = 'rgba(160,140,120,0.07)'; for (let i = 0; i < 3200; i++) g.fillRect(Math.random() * c.width, Math.random() * c.height, 1.5, 1.5);
    g.drawImage(img, m, m);
    g.strokeStyle = 'rgba(53,34,43,0.28)'; g.lineWidth = Math.max(1, W / 900); g.strokeRect(m, m, W, H);
    const cy = H + m + b * 0.52, font = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = C.redDark; g.font = `900 ${Math.round(W * 0.036)}px ${font}`; g.fillText('圣诞快乐', m + W * 0.01, cy);
    const d = new Date(), ds = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
    g.textAlign = 'right'; g.fillStyle = 'rgba(53,34,43,0.62)'; g.font = `${Math.round(W * 0.016)}px ${font}`; g.fillText(`纸艺圣诞广场 · ${ds}`, c.width - m - W * 0.01, cy);
    c.toBlob((blob) => {
      const u = URL.createObjectURL(blob);
      if ($('photoImg').dataset.u) URL.revokeObjectURL($('photoImg').dataset.u);
      $('photoImg').src = u; $('photoImg').dataset.u = u; $('photoSave').href = u; $('photoModal').classList.remove('hidden');
    }, 'image/png');
  };
  img.src = url;
}

// ------------------------------------------------------------------------------------------------ per-frame extras
let eveK = state.night ? 2 : state.eve ? 1 : 0;
let nightK = Math.max(0, eveK - 1);
function applySky() {
  nightK = Math.max(0, eveK - 1);
  if (eveK <= 1) H.mixMood('day','eve',eveK);
  else H.mixMood('eve','night',nightK);
}
H.onStep((t, dt) => {
  if (life) { life.setNight(nightK); life.update(dt, H.target); }
  for (const g of gifts) { g.lidH.update(dt); for (const it of g.items) it.hinge.update(dt); }
  for (const l of hero.lids) l.update(dt);
  hero.starH.update(dt); topH.update(dt);
  for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t += dt; const u = Math.min(1, a.t / a.dur); a.update(u); if (u >= 1) { anims.splice(i, 1); if (a.done) a.done(); } }
  const k = (state.night ? 2 : state.eve ? 1 : 0) - eveK;
  if (k) { eveK += Math.sign(k)*Math.min(Math.abs(k), dt*1.1); applySky(); }
  garland.update(t,nightK,state.lights);
  const pulse = 0.75 + 0.12*Math.sin(t*2.6);
  crownGlow.opacity = pulse;
  boxGlow.opacity = pulse * Math.min(1, Math.max(0,hero.starH.p));
  if (heroStage === 4) hero.starC.position.y = hero.STAR_OFF + hero.starH.p*(0.74+0.09*Math.sin(t*2.6));
  for (const {mat} of Object.values(ornMats)) {
    for (const i of [0,2]) if (mat[i]) {
      if (!mat[i].emissiveMap) { mat[i].emissiveMap = mat[i].map; mat[i].emissive.set('#fff2cf'); mat[i].needsUpdate = true; }
      mat[i].emissiveIntensity = mat[i].emissiveMap === mat[i].map ? 0.53*nightK : 0.35+1.55*nightK;
    }
  }
});

function setMenu(on) {
  $('btnMore').parentElement.classList.toggle('expanded', on);
  $('btnMore').setAttribute('aria-expanded',String(on));
  $('btnMore').textContent = on ? '收起' : '更多';
}
// ------------------------------------------------------------------------------------------------ start
H.start();
$('loading').remove();
if (TEST) { $('ui').style.display = 'none'; H.setOpen(true); window.__ready = true; } else {
  // buttons
  $('btnMore').parentElement.addEventListener('click', e => {
    const open = e.target === $('btnMore') && $('btnMore').getAttribute('aria-expanded') !== 'true';
    setMenu(open);
    if (e.target !== $('btnTasks')) $('tasks').classList.remove('open');
  });
  $('btnTasks').onclick = () => { setWorkshop(false); $('tasks').classList.toggle('open'); };
  $('tasks').onclick = () => $('tasks').classList.remove('open');
  $('figFold').onclick = () => { if (selFig) toggleHinge(selFig.h); selectFig(null); };
  $('btnUp').onclick = () => { H.setOpen(true); setTimeout(checkTasks, 400); };
  $('btnDown').onclick = () => { H.setOpen(false); selectFig(null); };
  $('btnEve').onclick = () => { state.eve = !state.eve; state.night = false; syncEve(); save(); };
  $('btnNight').onclick = () => { state.night = !state.night; state.eve = false; syncEve(); save(); };
  $('btnLights').onclick = () => {
    if (state.night) state.lights = (state.lights+1) % lightModes.length;
    else { state.night = true; state.eve = false; if (state.lights === 3) state.lights = 0; }
    syncEve(); save();
  };
  $('btnMusic').onclick = () => setMusic(!state.music);
  $('btnWorkshop').onclick = () => setWorkshop(!ws.open);
  $('wsClose').onclick = () => setWorkshop(false);
  $('btnPhoto').onclick = () => setPhoto(true);
  $('photoBack').onclick = () => setPhoto(false);
  $('shutter').onclick = shoot;
  $('photoClose').onclick = () => $('photoModal').classList.add('hidden');
  $('btnHelp').onclick = () => $('help').classList.remove('hidden');
  $('helpOk').onclick = () => { $('help').classList.add('hidden'); state.helped = true; save(); };
  $('btnReset').onclick = () => { if (confirm('清空所有进度，回到最初那张平躺的纸页？')) { localStorage.removeItem(SAVE_KEY); hasSave = false; location.reload(); } };
  $('wsRand').onclick = () => { for (const G of GROUPS) { const L = G.list ? Object.keys(G.list) : G.colors.map((c) => c[0]); ws.parts[G.key] = L[Math.floor(Math.random() * L.length)]; } wsOpts(); wsPreview(); };
  $('wsGo').onclick = () => {
    if (ws.edit) { const old = ws.edit, f = old.f; removeFigure(old); const nf = addFigure({ ...f, parts: { ...ws.parts } }, true); selectFig(nf); toast('已更新'); }
    else {
      if (state.figs.length >= 12) return toast('广场上的角色太多啦（最多 12 个），先删掉一个');
      const c = ws.group === 'cast' ? CAST_BY_ID[ws.cast] : null, scale = c ? c.scale : 1, spot = figSpot(scale);
      const id = nextFigId();
      const f = c
        ? { id, cast: c.id, x: spot.x, z: spot.z, yaw: yawTo(spot.x, spot.z), scale }
        : { id, parts: { ...ws.parts }, x: spot.x, z: spot.z, yaw: yawTo(spot.x, spot.z), scale };
      state.figs.push(f); selectFig(addFigure(f, true)); toast('已放到广场，拖动可以移动');
    }
    setWorkshop(false); checkTasks(); save();
  };
  $('wsUp').onclick = () => $('wsFile').click();
  $('wsFile').onchange = () => { const f = $('wsFile').files[0]; $('wsFile').value = ''; wsUpload(f); };
  $('wsTpl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([UPLOAD_TEMPLATE], { type: 'application/json' })); a.download = '纸艺小人模板.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  $('wsDel').onclick = wsDeleteCast;
  $('wsExp').onclick = wsExportCast;
  const turn = (d) => { const fig = selFig; if (!fig) return; fig.f.yaw += d; fig.h.group.rotation.y = fig.f.yaw; save(); };
  const resize = (d) => { const fig = selFig; if (!fig) return; fig.f.scale = clamp(+(fig.f.scale + d).toFixed(2), 0.6, fig.f.cast ? 2.4 : 1.6); fig.card.scale.setScalar(fig.f.scale); save(); };
  $('figL').onclick = () => turn(0.26); $('figR').onclick = () => turn(-0.26);
  $('figUp').onclick = () => resize(0.1); $('figDn').onclick = () => resize(-0.1);
  $('figFace').onclick = () => { const fig = selFig; if (!fig) return; fig.f.yaw = yawTo(fig.f.x, fig.f.z); fig.h.group.rotation.y = fig.f.yaw; save(); };
  $('figEdit').onclick = () => { if (selFig && !selFig.f.cast) setWorkshop(true, selFig); };
  $('figDel').onclick = () => { if (selFig) { removeFigure(selFig); renderTasks(); save(); } };

  for (const f of state.figs) addFigure(f, false);   // saved figures (the two regulars among them) lie flat until the world rises
  if (hasSave) {
    // a returning visitor finds the square standing, with everything where they left it
    const mo = Math.max(1e-6, ...H.hinges.map((h) => h.order));
    for (const h of H.hinges) H.fold(h, true, 0.05 + 1.3 * (h.order / mo));
    for (const o of groundOrns) if (state.taken[o.id]) { o.gone = true; o.holder.removeFromParent(); dropPick(o.card); }
    for (const g of gifts) {
      const s = state.gifts[g.i]; if (!s) continue;
      g.open = !!s.open; if (s.open || s.taken?.length) s.counted = true; g.lidH.reset(g.open ? 1 : 0);
      g.items.forEach((it, k) => { if ((s.taken || []).includes(k)) { it.taken = true; dropPick(it.card); it.card.removeFromParent(); } else it.hinge.reset(g.open ? 1 : 0); });
    }
    heroStage = state.hero || 0; hero.lids.forEach((l, i) => l.reset(i < heroStage ? 1 : 0));
    if (heroStage >= 5) { dropPick(hero.starC); hero.starC.removeFromParent(); } else hero.starH.reset(heroStage >= 4 ? 1 : 0);
    const hung = state.tree; state.tree = [];
    for (const rec of hung) if (ORNAMENTS[rec.kind] && treeMeshes[rec.k]) placeOnTree(rec.kind, rec, true);
    if (state.topper) { topH.group.visible = true; topH.reset(1); }
  } else {
    // first visit: the page lies flat; the tree and 主角 stand up first so the goal is in view
    H.fold(treeHs[0], true, 0.9); H.fold(treeHs[1], true, 0.9);
    figs.forEach((fig, i) => H.fold(fig.h, true, 1.4 + i * 0.15));
    H.fold(hero.h, true, 1.65);
  }
  hero.starC.visible = heroStage === 4;
  syncEve(); renderTray(); renderTasks();
  if (eveK > 0) applySky();
  if (!state.helped) $('help').classList.remove('hidden');
  window.__play = { H, state, cam, goal, pick, click, describe, gifts, hero, figs, groundOrns, treeHs, treeMeshes, placed, topH, ws, setWorkshop, setPhoto, shoot, give, placeOnTree, placeTopper, checkTasks, get drag() { return drag; }, get heroStage() { return heroStage; }, get selFig() { return selFig; } };
  window.__ready = true;
}
