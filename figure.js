// figure.js — 纸艺小人 DIY：基础纸艺组件（头、帽子、五官、身体、手臂、配饰、纸色）。
// 坐标：x 居中，y 从 0（脚底）到约 5.5（帽顶）。所有部件必须相连（一张卡一个剪影）。
import * as P2 from './lib/paperkit-2d.js';
import { C, D, circ, fillPoly, roundPoly, starPts, bowAt, sparkle, mix } from './pieces.js';
import { ring } from './ornaments.js';

const PI = Math.PI, TAU = PI * 2;
const HY = 3.6, HR = 0.95, SY = 2.55, SX = 0.6, ARM = 1.08, EX = 0.36, EY = 3.64;
const both = (fn) => { for (const s of [-1, 1]) fn(s); };
const feet = (g, ink, col, dx = 0.3) => { g.fillStyle = ink(col); both((s) => D.ell(g, s * dx, 0.13, 0.25, 0.14)); };
const legs = (g, ink, col, dx = 0.28, w = 0.26, y0 = 0.14, y1 = 1.0) => { g.fillStyle = ink(col); both((s) => D.rect(g, s * dx - w / 2, y0, w, y1 - y0, 0.08)); };
const stroke = (g, col, w, fn) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); fn(g); g.stroke(); };
const arcTo = (c, cx, cy, r, a0, a1) => { c.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); c.arc(cx, cy, r, a0, a1); };

export const BODIES = {
  dress: { name: '连衣裙', draw(g, ink, s) {
    legs(g, ink, s.skin); feet(g, ink, s.accent);
    g.fillStyle = ink(s.main); D.poly(g, roundPoly([[-0.5, 2.85], [0.5, 2.85], [1.05, 0.78], [-1.05, 0.78]], 0.1));
    g.fillStyle = ink(s.accent); D.rect(g, -0.95, 0.8, 1.9, 0.2, 0.06);
    g.fillStyle = ink(C.white); D.poly(g, roundPoly([[-0.36, 2.87], [0, 2.87], [-0.2, 2.54]], 0.04)); D.poly(g, roundPoly([[0.36, 2.87], [0, 2.87], [0.2, 2.54]], 0.04));
  } },
  coat: { name: '大衣', draw(g, ink, s) {
    legs(g, ink, C.navy, 0.26, 0.3, 0.22, 0.95);
    g.fillStyle = ink(C.cocoa); both((x) => D.rect(g, x * 0.26 - 0.2, 0.02, 0.4, 0.36, 0.1));
    g.fillStyle = ink(s.main); D.rect(g, -0.66, 0.72, 1.32, 2.15, 0.2);
    g.fillStyle = ink(s.accent); D.rect(g, -0.66, 1.68, 1.32, 0.2, 0.04);
    g.fillStyle = ink(C.white); D.rect(g, -0.5, 2.5, 1.0, 0.38, 0.12);
    g.fillStyle = ink(C.gold, 'print'); for (const y of [1.34, 1.06]) circ(g, 0, y, 0.07);
  } },
  sweater: { name: '毛衣', draw(g, ink, s) {
    legs(g, ink, mix(s.main, C.ink, 0.4), 0.27, 0.36, 0.16, 1.4); feet(g, ink, C.cocoa);
    g.fillStyle = ink(s.main); D.rect(g, -0.7, 1.2, 1.4, 1.68, 0.22);
    stroke(g, s.accent, 0.09, (c) => { for (let i = 0; i <= 8; i++) { const x = -0.6 + i * 0.15, y = i % 2 ? 1.98 : 2.2; i ? c.lineTo(x, y) : c.moveTo(x, y); } });
    stroke(g, s.accent, 0.07, (c) => { c.moveTo(-0.6, 1.42); c.lineTo(0.6, 1.42); });
  } },
  overalls: { name: '背带裤', draw(g, ink, s) {
    g.fillStyle = ink(s.accent); D.rect(g, -0.66, 1.0, 1.32, 1.88, 0.2);
    g.fillStyle = ink(s.main); both((x) => D.rect(g, x * 0.3 - 0.25, 0.2, 0.5, 1.3, 0.1)); D.rect(g, -0.52, 1.5, 1.04, 0.78, 0.1);
    D.rect(g, -0.42, 2.2, 0.14, 0.68, 0.03); D.rect(g, 0.28, 2.2, 0.14, 0.68, 0.03);
    feet(g, ink, C.cocoa);
    g.fillStyle = ink(C.gold, 'print'); circ(g, -0.35, 2.25, 0.06); circ(g, 0.35, 2.25, 0.06);
    stroke(g, mix(s.main, C.ink, 0.35), 0.04, (c) => { c.moveTo(-0.16, 1.96); c.lineTo(0.16, 1.96); c.lineTo(0.16, 1.74); c.lineTo(-0.16, 1.74); c.closePath(); });
  } },
  cape: { name: '斗篷', behind: true, draw(g, ink, s) {
    legs(g, ink, mix(s.main, C.ink, 0.4), 0.26, 0.26, 0.14, 0.8); feet(g, ink, C.cocoa, 0.26);
    g.fillStyle = ink(s.main); D.poly(g, roundPoly([[-0.55, 2.9], [0.55, 2.9], [1.3, 0.6], [-1.3, 0.6]], 0.14));
    g.fillStyle = ink(C.white); D.rect(g, -1.16, 0.62, 2.32, 0.24, 0.1);
    D.ell(g, -0.3, 2.86, 0.32, 0.17); D.ell(g, 0.3, 2.86, 0.32, 0.17);
    g.fillStyle = ink(C.gold); circ(g, 0, 2.7, 0.1);
  } },
};

const arm = (g, ink, s, sx, ang, hand = true) => {
  g.save(); g.translate(sx * SX, SY); g.rotate(ang);
  g.fillStyle = ink(s.sleeve); D.rect(g, -0.17, -ARM, 0.34, ARM + 0.12, 0.15);
  if (hand) { g.fillStyle = ink(s.skin); circ(g, 0, -ARM - 0.02, 0.17); }
  g.restore();
};
export const ARMS = {
  down: { name: '垂手', draw(g, ink, s) { arm(g, ink, s, -1, -0.2); arm(g, ink, s, 1, 0.2); } },
  up: { name: '举手', draw(g, ink, s) { arm(g, ink, s, -1, -2.45); arm(g, ink, s, 1, 2.45); } },
  wave: { name: '挥手', draw(g, ink, s) { arm(g, ink, s, -1, -0.2); arm(g, ink, s, 1, 2.45); } },
  hold: { name: '抱礼物', draw(g, ink, s) {
    arm(g, ink, s, -1, 0.55, false); arm(g, ink, s, 1, -0.55, false);
    g.fillStyle = ink(C.teal); D.rect(g, -0.36, 1.42, 0.72, 0.56, 0.06);
    g.fillStyle = ink(C.gold); D.rect(g, -0.07, 1.42, 0.14, 0.56); D.rect(g, -0.36, 1.63, 0.72, 0.12);
    g.fillStyle = ink(C.red); bowAt(g, 0, 2.0, 0.42);
    g.fillStyle = ink(s.skin); circ(g, -0.38, 1.62, 0.15); circ(g, 0.38, 1.62, 0.15);
  } },
};

export const HEADS = {
  round: { name: '圆头', draw(g, ink, s) { g.fillStyle = ink(s.skin); circ(g, 0, HY, HR); } },
  square: { name: '方头', draw(g, ink, s) { g.fillStyle = ink(s.skin); D.rect(g, -0.98, 2.72, 1.96, 1.8, 0.42); } },
  cat: { name: '猫耳', draw(g, ink, s) { g.fillStyle = ink(s.skin); circ(g, 0, HY, HR); for (const x of [-1, 1]) D.poly(g, roundPoly([[x * 0.88, 3.96], [x * 0.76, 4.8], [x * 0.2, 4.42]], 0.08)); } },
  bear: { name: '熊耳', draw(g, ink, s) { g.fillStyle = ink(s.skin); circ(g, 0, HY, HR); circ(g, -0.72, 4.36, 0.35); circ(g, 0.72, 4.36, 0.35); g.fillStyle = ink(C.pink); circ(g, -0.72, 4.36, 0.18); circ(g, 0.72, 4.36, 0.18); } },
  bunny: { name: '兔耳', draw(g, ink, s) { g.fillStyle = ink(s.skin); circ(g, 0, HY, HR); D.ell(g, -0.4, 4.84, 0.21, 0.6, 0.12); D.ell(g, 0.4, 4.84, 0.21, 0.6, -0.12); g.fillStyle = ink(C.pink); D.ell(g, -0.4, 4.86, 0.1, 0.42, 0.12); D.ell(g, 0.4, 4.86, 0.1, 0.42, -0.12); } },
};

export const EYES = {
  dot: { name: '圆点眼', draw(g, ink) { g.fillStyle = ink(C.ink, 'print'); both((x) => D.ell(g, x * EX, EY, 0.085, 0.115)); } },
  smile: { name: '笑眼', draw(g, ink) { stroke(g, C.ink, 0.075, (c) => both((x) => arcTo(c, x * EX, EY - 0.06, 0.14, PI * 0.15, PI * 0.85))); } },
  closed: { name: '闭眼', draw(g, ink) { stroke(g, C.ink, 0.075, (c) => both((x) => arcTo(c, x * EX, EY + 0.08, 0.14, PI * 1.15, PI * 1.85))); } },
  big: { name: '大眼', draw(g, ink) { g.fillStyle = ink(C.white); both((x) => circ(g, x * EX, EY, 0.2)); g.fillStyle = ink(C.ink, 'print'); both((x) => circ(g, x * EX, EY - 0.01, 0.11)); g.fillStyle = ink(C.white, 'print'); both((x) => circ(g, x * EX + 0.04, EY + 0.05, 0.035)); } },
  star: { name: '星星眼', draw(g, ink) { g.fillStyle = ink(C.gold); both((x) => sparkle(g, x * EX, EY, 0.2)); g.fillStyle = ink(C.ink, 'print'); both((x) => circ(g, x * EX, EY, 0.045)); } },
};
export const NOSES = {
  oval: { name: '椭圆鼻', draw(g, ink) { g.fillStyle = ink(C.gold); D.ell(g, 0, 3.38, 0.15, 0.1); } },
  round: { name: '圆鼻', draw(g, ink) { g.fillStyle = ink(C.pinkDeep); circ(g, 0, 3.38, 0.11); } },
  tri: { name: '三角鼻', draw(g, ink) { g.fillStyle = ink(C.cocoa); D.poly(g, roundPoly([[-0.12, 3.46], [0.12, 3.46], [0, 3.28]], 0.04)); } },
  none: { name: '无', draw() {} },
};
export const MOUTHS = {
  smile: { name: '微笑', draw(g, ink) { stroke(g, C.ink, 0.06, (c) => arcTo(c, 0, 3.26, 0.2, PI * 1.18, PI * 1.82)); } },
  cat: { name: '猫嘴', draw(g, ink) { stroke(g, C.ink, 0.055, (c) => { arcTo(c, -0.1, 3.2, 0.1, PI * 1.1, PI * 1.95); arcTo(c, 0.1, 3.2, 0.1, PI * 1.05, PI * 1.9); }); } },
  open: { name: '开心', draw(g, ink) { g.fillStyle = ink(C.redDark); g.beginPath(); g.arc(0, 3.2, 0.2, PI, TAU); g.closePath(); g.fill(); g.fillStyle = ink(C.pink, 'print'); D.ell(g, 0, 3.08, 0.1, 0.05); } },
  none: { name: '无', draw() {} },
};
export const CHEEKS = {
  pink: { name: '腮红', draw(g, ink) { g.fillStyle = ink(C.pink); both((x) => D.ell(g, x * 0.62, 3.26, 0.18, 0.11)); } },
  freckle: { name: '雀斑', draw(g, ink) { g.fillStyle = ink(C.cocoaLight, 'print'); both((x) => { for (const [dx, dy] of [[0, 0], [0.12, 0.06], [0.1, -0.07]]) circ(g, x * 0.58 + dx * x, 3.28 + dy, 0.028); }); } },
  none: { name: '无', draw() {} },
};

export const HATS = {
  none: { name: '无', draw() {} },
  santa: { name: '圣诞帽', draw(g, ink) {
    g.fillStyle = ink(C.red); D.poly(g, roundPoly([[-0.74, 4.18], [0.74, 4.18], [0.44, 4.86], [-0.1, 5.22], [-0.5, 4.7]], 0.1));
    g.fillStyle = ink(C.white); D.rect(g, -0.82, 4.06, 1.64, 0.27, 0.11); circ(g, -0.1, 5.22, 0.17);
  } },
  top: { name: '礼帽', draw(g, ink) {
    g.fillStyle = ink(C.ink); D.rect(g, -0.5, 4.36, 1.0, 0.98, 0.06); D.rect(g, -0.76, 4.26, 1.52, 0.18, 0.06);
    g.fillStyle = ink(C.red); D.rect(g, -0.5, 4.48, 1.0, 0.17);
  } },
  beanie: { name: '毛线帽', draw(g, ink, s) {
    g.fillStyle = ink(s.accent); g.beginPath(); g.ellipse(0, 4.28, 0.84, 0.8, 0, 0, PI); g.closePath(); g.fill();
    g.fillStyle = ink(C.white); D.rect(g, -0.88, 4.16, 1.76, 0.25, 0.1); circ(g, 0, 5.1, 0.18);
  } },
  antler: { name: '驯鹿角', draw(g, ink) {
    g.fillStyle = ink(C.cocoaLight);
    for (const x of [-1, 1]) {
      D.poly(g, roundPoly([[x * 0.34, 4.3], [x * 0.46, 5.2], [x * 0.6, 5.16], [x * 0.52, 4.28]], 0.05));
      D.ell(g, x * 0.7, 4.98, 0.2, 0.06, x * 0.7); D.ell(g, x * 0.36, 5.02, 0.16, 0.055, -x * 0.8);
    }
    g.fillStyle = ink(C.red); D.rect(g, -0.6, 4.3, 1.2, 0.12, 0.05);
  } },
  bow: { name: '蝴蝶结', draw(g, ink, s) { g.fillStyle = ink(s.accent); bowAt(g, 0, 4.5, 1.25); g.fillStyle = ink(mix(s.accent, C.ink, 0.25)); D.ell(g, 0, 4.56, 0.18, 0.2); } },
  wreath: { name: '花环', draw(g, ink) {
    g.fillStyle = ink(C.pine); g.beginPath(); g.ellipse(0, 4.36, 0.9, 0.34, 0, 0, TAU); g.ellipse(0, 4.36, 0.5, 0.13, 0, 0, TAU, true); g.fill('evenodd');
    g.fillStyle = ink(C.red); for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) circ(g, x, 4.36 + (Math.abs(x) < 0.4 ? 0.24 : 0.1), 0.06);
  } },
  crown: { name: '金冠', draw(g, ink) {
    g.fillStyle = ink(C.gold); D.poly(g, roundPoly([[-0.6, 4.36], [-0.68, 5.02], [-0.33, 4.74], [0, 5.1], [0.33, 4.74], [0.68, 5.02], [0.6, 4.36]], 0.05));
    g.fillStyle = ink(C.red); circ(g, 0, 4.56, 0.08);
  } },
  earmuff: { name: '耳罩', draw(g, ink, s) {
    g.fillStyle = ink(s.accent); fillPoly(g, ring(0, 3.66, 0.84, 1.08, 0, PI, 18));
    g.fillStyle = ink(C.white); circ(g, -1.0, 3.7, 0.3); circ(g, 1.0, 3.7, 0.3);
  } },
};

export const ACCS = {
  none: { name: '无', draw() {} },
  scarf: { name: '围巾', draw(g, ink, s) {
    g.fillStyle = ink(s.accent); D.rect(g, -0.58, 2.64, 1.16, 0.36, 0.15); D.rect(g, 0.14, 1.86, 0.32, 0.92, 0.1);
    stroke(g, C.white, 0.05, (c) => { c.moveTo(0.14, 2.06); c.lineTo(0.46, 2.06); c.moveTo(0.14, 2.26); c.lineTo(0.46, 2.26); });
  } },
  bowtie: { name: '领结', draw(g, ink, s) { g.fillStyle = ink(s.accent); bowAt(g, 0, 2.72, 0.72); g.fillStyle = ink(mix(s.accent, C.ink, 0.25)); D.ell(g, 0, 2.77, 0.1, 0.12); } },
  buttons: { name: '纽扣', draw(g, ink) { g.fillStyle = ink(C.gold); for (const y of [2.2, 1.76, 1.32]) circ(g, 0, y, 0.09); } },
  bell: { name: '铃铛', draw(g, ink) {
    g.fillStyle = ink(C.red); D.rect(g, -0.52, 2.7, 1.04, 0.18, 0.08);
    g.fillStyle = ink(C.gold); circ(g, 0, 2.52, 0.18);
    stroke(g, C.goldDark, 0.035, (c) => { c.moveTo(-0.1, 2.44); c.lineTo(0.1, 2.44); c.moveTo(0, 2.44); c.lineTo(0, 2.36); });
  } },
  bag: { name: '礼物袋', draw(g, ink) {
    g.fillStyle = ink(C.redDark); D.ell(g, 0.9, 0.72, 0.5, 0.6); D.ell(g, 0.9, 1.36, 0.2, 0.14);
    g.fillStyle = ink(C.gold, 'print'); sparkle(g, 0.9, 0.72, 0.2);
  } },
  wand: { name: '魔法棒', draw(g, ink) {
    g.fillStyle = ink(C.cocoa); g.save(); g.translate(0.9, 2.4); g.rotate(1.3); D.rect(g, -1.05, -0.04, 2.1, 0.08, 0.03); g.restore();
    g.fillStyle = ink(C.gold); fillPoly(g, roundPoly(starPts(1.18, 3.46, 0.27, 0.14), 0.04));
  } },
  lights: { name: '灯串', draw(g, ink) {
    stroke(g, C.pineDark, 0.035, (c) => { c.moveTo(-0.62, 2.34); c.quadraticCurveTo(0, 1.76, 0.62, 2.34); });
    [[-0.5, 2.2, C.red], [-0.25, 2.02, C.gold], [0, 1.96, C.teal], [0.25, 2.02, C.pink], [0.5, 2.2, C.gold]].forEach(([x, y, col]) => { g.fillStyle = ink(col); circ(g, x, y - 0.07, 0.085); });
  } },
};

export const SKINS = [['#fbf8f1', '白'], ['#f7eeda', '奶油'], ['#f6d2bd', '桃'], ['#e2b48f', '麦色'], ['#b98a66', '可可']];
export const COLORS = [[C.red, '红'], [C.pine, '松绿'], [C.gold, '金'], [C.pink, '粉'], [C.teal, '青'], [C.navy, '蓝'], [C.lilac, '淡紫'], [C.cream, '奶油']];

/** 面板分组：每组是一类组件；colors 组是纸色 */
export const GROUPS = [
  { key: 'head', name: '头型', list: HEADS }, { key: 'hat', name: '帽子', list: HATS },
  { key: 'eyes', name: '眼睛', list: EYES }, { key: 'nose', name: '鼻子', list: NOSES }, { key: 'mouth', name: '嘴巴', list: MOUTHS }, { key: 'cheeks', name: '脸颊', list: CHEEKS },
  { key: 'body', name: '身体', list: BODIES }, { key: 'arms', name: '手臂', list: ARMS }, { key: 'acc', name: '配饰', list: ACCS },
  { key: 'skin', name: '纸色', colors: SKINS }, { key: 'main', name: '衣服', colors: COLORS }, { key: 'accent', name: '点缀', colors: COLORS },
];
export const FIGURE_BOX = { w: 3.4, h: 5.7, res: 84 };
export const DEFAULT_FIGURE = { body: 'dress', arms: 'down', head: 'round', eyes: 'dot', nose: 'oval', mouth: 'smile', cheeks: 'pink', hat: 'santa', acc: 'scarf', skin: '#fbf8f1', main: C.red, accent: C.pine };

export function drawFigure(g, ink, raw) {
  const s = { ...DEFAULT_FIGURE, ...raw };
  s.sleeve = s.body === 'overalls' ? s.accent : s.main;
  const body = BODIES[s.body] || BODIES.dress, armS = ARMS[s.arms] || ARMS.down;
  if (body.behind) armS.draw(g, ink, s);
  body.draw(g, ink, s);
  if (!body.behind) armS.draw(g, ink, s);
  (HEADS[s.head] || HEADS.round).draw(g, ink, s);
  (EYES[s.eyes] || EYES.dot).draw(g, ink, s); (NOSES[s.nose] || NOSES.oval).draw(g, ink, s); (MOUTHS[s.mouth] || MOUTHS.smile).draw(g, ink, s); (CHEEKS[s.cheeks] || CHEEKS.pink).draw(g, ink, s);
  (HATS[s.hat] || HATS.none).draw(g, ink, s);
  (ACCS[s.acc] || ACCS.none).draw(g, ink, s);
}
/** [pts, paint]：给 makeCard 用 */
export function figurePiece(s) { const st = { ...DEFAULT_FIGURE, ...s }; return P2.drawnPiece((g, ink) => drawFigure(g, ink, st), { ...FIGURE_BOX, name: 'figure' }); }
/** 2D 预览：印好的 canvas */
export function figureIcon(s, px = 48) { const [pts, paint] = figurePiece(s); return P2.printCard(pts, { pxPerUnit: px, paint, seed: 7 }).canvas; }
