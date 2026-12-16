// ornaments.js — 圣诞树装饰品：每种一张带挂环的小纸卡（分层剪纸印面）。
// 坐标：x 居中，y 从 0（底）到约 1.4（挂环顶）。所有部件必须相连（一张卡一个剪影）。
import * as P2 from './lib/paperkit-2d.js';
import { C, D, circ, fillPoly, roundPoly, starPts, bowAt, sparkle, lerp } from './pieces.js';

const PI = Math.PI, TAU = PI * 2;
const BOX = { w: 1.3, h: 1.42, res: 90 };

/** make() -> [pts, paint]；glow: (gc) => 画进发光图的形状（灯、烛火、星星） */
const piece = (name, draw, glow = null) => () => {
  const [pts, paint] = P2.drawnPiece(draw, { ...BOX, name });
  return [pts, glow ? (P) => { paint(P); P.glow(glow); } : paint];
};
const hook = (g, ink, y = 1.04, r = 0.09) => {
  if (y == null) return;
  g.fillStyle = ink(C.gold); circ(g, 0, y, r);
  g.fillStyle = ink(C.goldDark, 'print'); circ(g, 0, y + r * 0.15, r * 0.42);
};
export const ring = (cx, cy, r0, r1, a0, a1, n = 14) => {
  const o = [];
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]); }
  for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n); o.push([cx + Math.cos(a) * r0, cy + Math.sin(a) * r0]); }
  return o;
};
const band = (g, ink, col, y = 0.4, h = 0.16) => { g.fillStyle = ink(col); D.rect(g, -0.445, y, 0.89, h, 0.02); };
const zig = (g, ink, col, y0, y1, n = 6, t = 0.08, w = 0.42) => {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push([lerp(-w, w, i / n), i % 2 ? y1 : y0]);
  for (let i = n; i >= 0; i--) pts.push([lerp(-w, w, i / n), (i % 2 ? y1 : y0) - t]);
  g.fillStyle = ink(col); fillPoly(g, pts);
};
const ball = (name, col, deco) => piece(name, (g, ink) => {
  hook(g, ink, 1.05);
  g.fillStyle = ink(C.gold); D.rect(g, -0.1, 0.84, 0.2, 0.17, 0.03);
  g.fillStyle = ink(col); circ(g, 0, 0.48, 0.46);
  deco(g, ink);
});
const dots = (g, ink, col, list, r = 0.045) => { g.fillStyle = ink(col, 'print'); for (const [x, y] of list) circ(g, x, y, r); };
const star = (name, R, yc, inner, glowR) => piece(name, (g, ink) => {
  hook(g, ink, yc + R * 0.98, 0.08);
  g.fillStyle = ink(C.gold); fillPoly(g, roundPoly(starPts(0, yc, R, R * 0.5), R * 0.13));
  g.fillStyle = ink(C.goldPale); fillPoly(g, roundPoly(starPts(0, yc, R * 0.58, R * 0.3), R * 0.08));
}, (gc) => fillPoly(gc, roundPoly(starPts(0, yc, glowR, glowR * 0.5), glowR * 0.12)));

export const ORNAMENTS = {
  // ---- 彩球
  ball_red: { name: '红彩球', make: ball('ball red', C.red, (g, ink) => { band(g, ink, C.gold); dots(g, ink, C.white, [[-0.22, 0.72], [0.2, 0.74], [0, 0.22], [-0.26, 0.2], [0.26, 0.18]]); }) },
  ball_teal: { name: '青彩球', make: ball('ball teal', C.teal, (g, ink) => { zig(g, ink, C.cream, 0.4, 0.6); dots(g, ink, C.goldPale, [[-0.2, 0.76], [0.2, 0.76], [0, 0.2]]); }) },
  ball_gold: { name: '金彩球', make: ball('ball gold', C.gold, (g, ink) => { band(g, ink, C.red); g.fillStyle = ink(C.red, 'print'); for (const [x, y] of [[-0.2, 0.74], [0.2, 0.72], [0, 0.2]]) sparkle(g, x, y, 0.1); }) },
  ball_pink: { name: '粉彩球', make: ball('ball pink', C.pink, (g, ink) => { band(g, ink, C.white); dots(g, ink, C.pinkDeep, [[-0.24, 0.72], [0, 0.76], [0.24, 0.72], [-0.14, 0.22], [0.14, 0.22]]); }) },
  ball_navy: { name: '蓝彩球', make: ball('ball navy', C.navy, (g, ink) => { band(g, ink, C.gold, 0.26, 0.1); band(g, ink, C.gold, 0.62, 0.1); g.fillStyle = ink(C.cream, 'print'); sparkle(g, 0, 0.49, 0.13); }) },
  // ---- 挂件
  bell: { name: '铃铛', make: piece('bell', (g, ink) => {
    hook(g, ink, 1.0, 0.08);
    g.fillStyle = ink(C.goldDark); circ(g, 0, 0.15, 0.12);
    g.fillStyle = ink(C.gold); D.poly(g, roundPoly([[-0.2, 0.98], [0.2, 0.98], [0.3, 0.5], [0.5, 0.2], [-0.5, 0.2], [-0.3, 0.5]], 0.1));
    g.fillStyle = ink(C.goldPale, 'print'); D.rect(g, -0.4, 0.26, 0.8, 0.07, 0.03);
    g.fillStyle = ink(C.red); bowAt(g, 0, 0.9, 0.42);
  }) },
  ice: { name: '冰晶吊灯', make: piece('icicle', (g,ink) => {
    hook(g,ink,1.12);
    g.fillStyle = ink('#8dcddd'); D.poly(g,[[0,1.09],[0.34,0.74],[0,0.03],[-0.34,0.74]]);
    g.fillStyle = ink('#e3f6ff'); D.poly(g,[[0,1.07],[0.13,0.74],[0,0.1],[-0.13,0.74]]);
    g.fillStyle = ink(C.gold); D.rect(g,-0.31,0.69,0.62,0.08);
  }, g => D.ell(g,0,0.64,0.07,0.25)) },
  moon: { name: '月牙灯', make: piece('moon', (g,ink) => {
    hook(g,ink,1.03);
    g.fillStyle = ink(C.gold);
    g.beginPath(); g.moveTo(0.32,0.94); g.bezierCurveTo(-0.64,1.25,-0.75,-0.17,0.22,0.1);
    g.quadraticCurveTo(0.45,0.19,0.46,0.4); g.bezierCurveTo(-0.2,0.04,-0.23,0.97,0.32,0.94); g.fill();
    g.fillStyle = ink(C.cream,'print'); circ(g,-0.27,0.54,0.08);
  }) },
  topstar: { name: '树顶星', make: star('top star', 0.6, 0.62, 0, 0.5), special: true },
  cane: { name: '糖果杖', make: piece('cane', (g, ink) => {
    g.fillStyle = ink(C.cream); D.rect(g, -0.3, 0.02, 0.22, 0.66); fillPoly(g, ring(0.14, 0.66, 0.22, 0.44, PI, -0.4));
    g.fillStyle = ink(C.red); for (const y of [0.1, 0.32, 0.54]) D.rect(g, -0.3, y, 0.22, 0.09);
    for (const [a0, a1] of [[PI - 0.1, PI - 0.42], [PI - 0.78, PI - 1.1], [PI - 1.46, PI - 1.78], [PI - 2.14, PI - 2.46]]) fillPoly(g, ring(0.14, 0.66, 0.22, 0.44, a0, a1, 5));
  }) },
  bow_red: { name: '红蝴蝶结', make: piece('bow red', (g, ink) => {
    hook(g, ink, 0.62, 0.08);
    g.fillStyle = ink(C.redDark); for (const s of [-1, 1]) D.poly(g, roundPoly([[s * 0.02, 0.42], [s * 0.26, 0.06], [s * 0.08, 0.14], [s * -0.04, 0.4]], 0.03));
    g.fillStyle = ink(C.red); bowAt(g, 0, 0.44, 0.95);
    g.fillStyle = ink(C.redDark); D.ell(g, 0, 0.48, 0.14, 0.16);
  }) },
  bow_gold: { name: '金蝴蝶结', make: piece('bow gold', (g, ink) => {
    hook(g, ink, 0.62, 0.08);
    g.fillStyle = ink(C.goldDark); for (const s of [-1, 1]) D.poly(g, roundPoly([[s * 0.02, 0.42], [s * 0.26, 0.06], [s * 0.08, 0.14], [s * -0.04, 0.4]], 0.03));
    g.fillStyle = ink(C.gold); bowAt(g, 0, 0.44, 0.95);
    g.fillStyle = ink(C.goldDark); D.ell(g, 0, 0.48, 0.14, 0.16);
  }) },
  stocking: { name: '圣诞袜', make: piece('stocking', (g, ink) => {
    hook(g, ink, 1.07, 0.08);
    g.fillStyle = ink(C.red); D.poly(g, roundPoly([[-0.26, 1.0], [0.2, 1.0], [0.2, 0.44], [0.46, 0.3], [0.46, 0.04], [-0.26, 0.04]], 0.12));
    g.fillStyle = ink(C.white); D.rect(g, -0.3, 0.82, 0.54, 0.22, 0.06);
    g.fillStyle = ink(C.gold, 'print'); sparkle(g, -0.03, 0.56, 0.1);
  }) },
  ginger: { name: '姜饼人', make: piece('gingerbread', (g, ink) => {
    hook(g, ink, 1.06, 0.08);
    g.fillStyle = ink(C.ginger);
    D.rect(g, -0.22, 0.02, 0.18, 0.4, 0.08); D.rect(g, 0.04, 0.02, 0.18, 0.4, 0.08);
    D.ell(g, -0.3, 0.52, 0.18, 0.1, 0.5); D.ell(g, 0.3, 0.52, 0.18, 0.1, -0.5);
    D.rect(g, -0.21, 0.3, 0.42, 0.38, 0.1);
    circ(g, 0, 0.8, 0.24);
    g.strokeStyle = C.white; g.lineWidth = 0.04; g.lineCap = 'round'; g.beginPath();
    for (const [x, y] of [[-0.36, 0.5], [-0.3, 0.56], [0.36, 0.5], [0.3, 0.56], [-0.13, 0.1], [0.13, 0.1]]) { g.moveTo(x - 0.04, y); g.lineTo(x + 0.04, y); } g.stroke();
    dots(g, ink, C.ink, [[-0.09, 0.84], [0.09, 0.84]], 0.035);
    dots(g, ink, C.red, [[0, 0.56]], 0.05); dots(g, ink, C.pine, [[0, 0.42]], 0.05);
  }) },
  flake: { name: '雪花', make: piece('snowflake', (g, ink) => {
    hook(g, ink, 1.0, 0.08);
    g.fillStyle = ink('#e3ecfb'); circ(g, 0, 0.52, 0.12);
    for (let k = 0; k < 6; k++) {
      g.save(); g.translate(0, 0.52); g.rotate((k * PI) / 3);
      D.rect(g, -0.045, 0, 0.09, 0.47, 0.04);
      g.save(); g.translate(0, 0.26); g.rotate(0.7); D.rect(g, -0.035, 0, 0.07, 0.17, 0.03); g.restore();
      g.save(); g.translate(0, 0.26); g.rotate(-0.7); D.rect(g, -0.035, 0, 0.07, 0.17, 0.03); g.restore();
      g.restore();
    }
    g.fillStyle = ink('#b9c8ea', 'print'); circ(g, 0, 0.52, 0.05);
  }) },
  pinecone: { name: '松果', make: piece('pinecone', (g, ink) => {
    hook(g, ink, 1.0, 0.08);
    g.fillStyle = ink(C.pine); D.ell(g, -0.12, 0.92, 0.17, 0.07, 0.5); D.ell(g, 0.12, 0.92, 0.17, 0.07, -0.5);
    g.fillStyle = ink(C.cocoa); D.ell(g, 0, 0.5, 0.32, 0.46);
    g.fillStyle = ink(C.cocoaLight);
    for (let row = 0; row < 5; row++) for (const x of row % 2 ? [-0.14, 0.14] : [0]) D.ell(g, x, 0.2 + row * 0.14, 0.13, 0.09);
  }) },
  heart: { name: '爱心', make: piece('heart', (g, ink) => {
    hook(g, ink, 0.76, 0.09);
    g.fillStyle = ink(C.red); g.beginPath(); g.moveTo(0, 0.06); g.bezierCurveTo(-0.66, 0.48, -0.38, 1.04, 0, 0.68); g.bezierCurveTo(0.38, 1.04, 0.66, 0.48, 0, 0.06); g.fill();
    g.fillStyle = ink(C.pink); g.beginPath(); g.moveTo(0, 0.26); g.bezierCurveTo(-0.36, 0.5, -0.2, 0.8, 0, 0.6); g.bezierCurveTo(0.2, 0.8, 0.36, 0.5, 0, 0.26); g.fill();
  }) },
  holly: { name: '冬青', make: piece('holly', (g, ink) => {
    hook(g, ink, 0.98, 0.08);
    g.fillStyle = ink(C.pine); D.ell(g, 0, 0.66, 0.15, 0.3); D.ell(g, -0.26, 0.44, 0.3, 0.14, 0.5); D.ell(g, 0.26, 0.44, 0.3, 0.14, -0.5);
    g.fillStyle = ink(C.pineLight, 'print'); D.ell(g, 0, 0.66, 0.03, 0.22); D.ell(g, -0.26, 0.44, 0.22, 0.03, 0.5); D.ell(g, 0.26, 0.44, 0.22, 0.03, -0.5);
    g.fillStyle = ink(C.red); circ(g, 0, 0.36, 0.1); circ(g, -0.11, 0.5, 0.1); circ(g, 0.11, 0.5, 0.1);
  }) },
  angel: { name: '小天使', make: piece('angel', (g, ink) => {
    hook(g, ink, 1.17, 0.07);
    g.fillStyle = ink(C.gold); D.ell(g, 0, 1.08, 0.17, 0.06);
    g.fillStyle = ink(C.white); D.ell(g, -0.34, 0.56, 0.25, 0.14, 0.5); D.ell(g, 0.34, 0.56, 0.25, 0.14, -0.5);
    g.fillStyle = ink(C.pinkPale); D.poly(g, roundPoly([[-0.14, 0.76], [0.14, 0.76], [0.34, 0.06], [-0.34, 0.06]], 0.06));
    g.fillStyle = ink(C.gold); D.rect(g, -0.22, 0.46, 0.44, 0.08, 0.03);
    g.fillStyle = ink(C.cream); circ(g, 0, 0.86, 0.18);
    g.fillStyle = ink(C.gold); D.ell(g, 0, 0.95, 0.18, 0.1);
    dots(g, ink, C.ink, [[-0.07, 0.85], [0.07, 0.85]], 0.028);
  }) },
  deer: { name: '小驯鹿', make: piece('deer', (g, ink) => {
    g.fillStyle = ink(C.cocoaLight);
    for (const s of [-1, 1]) {
      D.poly(g, roundPoly([[s * 0.12, 0.72], [s * 0.2, 1.1], [s * 0.29, 1.08], [s * 0.23, 0.7]], 0.04));
      D.ell(g, s * 0.35, 0.98, 0.11, 0.045, s * 0.7); D.ell(g, s * 0.12, 1.0, 0.09, 0.04, -s * 0.8);
      D.ell(g, s * 0.36, 0.66, 0.13, 0.07, s * 0.4);
    }
    g.fillStyle = ink(C.cocoa); D.ell(g, 0, 0.46, 0.33, 0.36);
    g.fillStyle = ink(C.cream); D.ell(g, 0, 0.28, 0.21, 0.16);
    g.fillStyle = ink(C.red); circ(g, 0, 0.33, 0.085);
    dots(g, ink, C.ink, [[-0.14, 0.57], [0.14, 0.57]], 0.045);
  }) },
  snowman: { name: '小雪人', make: piece('snowman', (g, ink) => {
    hook(g, ink, 1.16, 0.07);
    g.fillStyle = ink(C.snowCap); circ(g, 0, 0.32, 0.33); circ(g, 0, 0.74, 0.23);
    g.fillStyle = ink(C.ink); D.rect(g, -0.17, 0.9, 0.34, 0.23, 0.03); D.rect(g, -0.25, 0.88, 0.5, 0.07, 0.02);
    g.fillStyle = ink(C.red); D.rect(g, -0.21, 0.52, 0.42, 0.09, 0.04); D.rect(g, 0.06, 0.36, 0.1, 0.2, 0.04);
    g.fillStyle = ink('#e98a3a'); D.poly(g, [[0, 0.76], [0.17, 0.72], [0, 0.68]]);
    dots(g, ink, C.ink, [[-0.08, 0.8], [0.08, 0.8], [0, 0.36], [0, 0.22]], 0.03);
  }) },
  bird: { name: '红鸟', make: piece('cardinal', (g, ink) => {
    g.fillStyle = ink(C.redDark); D.poly(g, roundPoly([[-0.2, 0.3], [-0.54, 0.04], [-0.42, 0.3], [-0.14, 0.46]], 0.04));
    g.fillStyle = ink(C.red); D.ell(g, 0, 0.46, 0.37, 0.3); circ(g, 0.2, 0.72, 0.21);
    D.poly(g, roundPoly([[0.08, 0.84], [0.26, 1.06], [0.33, 0.82]], 0.04));
    g.fillStyle = ink(C.redDark); D.ell(g, -0.08, 0.44, 0.22, 0.14, 0.3);
    g.fillStyle = ink(C.gold); D.poly(g, [[0.38, 0.76], [0.56, 0.7], [0.38, 0.64]]);
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, 0.31, 0.72, 0.07, 0.09);
    dots(g, ink, C.white, [[0.32, 0.74]], 0.025);
  }) },
  candle: { name: '蜡烛', make: piece('candle', (g, ink) => {
    g.fillStyle = ink(C.gold); D.ell(g, 0, 1.0, 0.09, 0.15);
    g.fillStyle = ink('#fff1b8'); D.ell(g, 0, 0.97, 0.045, 0.09);
    g.fillStyle = ink(C.cream); D.rect(g, -0.13, 0.1, 0.26, 0.8, 0.04);
    g.fillStyle = ink(C.red, 'print'); for (const y of [0.26, 0.46, 0.66]) D.rect(g, -0.13, y, 0.26, 0.07);
    g.fillStyle = ink(C.gold); D.rect(g, -0.27, 0.02, 0.54, 0.11, 0.04);
    g.fillStyle = ink(C.pine); D.ell(g, -0.2, 0.16, 0.16, 0.07, 0.5); D.ell(g, 0.2, 0.16, 0.16, 0.07, -0.5);
    g.fillStyle = ink(C.red); circ(g, 0, 0.17, 0.07);
  }, (gc) => D.ell(gc, 0, 1.0, 0.09, 0.15)) },
  lantern: { name: '小灯笼', make: piece('lantern', (g, ink) => {
    hook(g, ink, 1.02, 0.07);
    g.fillStyle = ink(C.gold); D.rect(g, -0.15, 0.84, 0.3, 0.11, 0.03); D.rect(g, -0.15, 0.07, 0.3, 0.11, 0.03);
    g.fillStyle = ink(C.red); D.ell(g, 0, 0.5, 0.39, 0.37);
    g.strokeStyle = C.goldPale; g.lineWidth = 0.035; for (const rx of [0.13, 0.27]) { g.beginPath(); g.ellipse(0, 0.5, rx, 0.36, 0, 0, TAU); g.stroke(); }
    g.fillStyle = ink(C.gold); D.rect(g, -0.035, 0.0, 0.07, 0.1);
  }, (gc) => D.ell(gc, 0, 0.5, 0.3, 0.28)) },
  minigift: { name: '小礼物', make: piece('mini gift', (g, ink) => {
    hook(g, ink, 0.87, 0.08);
    g.fillStyle = ink(C.teal); D.rect(g, -0.34, 0.06, 0.68, 0.56, 0.05);
    g.fillStyle = ink(C.tealPale); D.rect(g, -0.38, 0.56, 0.76, 0.18, 0.05);
    g.fillStyle = ink(C.gold); D.rect(g, -0.07, 0.06, 0.14, 0.68);
    g.fillStyle = ink(C.red); bowAt(g, 0, 0.77, 0.5);
  }) },
  santa: { name: '圣诞老人', make: piece('santa', (g, ink) => {
    hook(g, ink, 1.12, 0.08);
    g.fillStyle = ink(C.white); D.ell(g, 0, 0.4, 0.42, 0.37);
    g.fillStyle = ink('#f6d2bd'); circ(g, 0, 0.6, 0.27);
    g.fillStyle = ink(C.red); D.poly(g, roundPoly([[-0.3, 0.74], [0.3, 0.74], [0.1, 1.1], [-0.12, 1.04]], 0.08));
    g.fillStyle = ink(C.white); D.rect(g, -0.34, 0.68, 0.68, 0.15, 0.06); circ(g, 0.12, 1.1, 0.09);
    D.ell(g, -0.13, 0.5, 0.15, 0.07, 0.2); D.ell(g, 0.13, 0.5, 0.15, 0.07, -0.2);
    dots(g, ink, C.ink, [[-0.1, 0.64], [0.1, 0.64]], 0.032); dots(g, ink, C.pinkDeep, [[0, 0.56]], 0.045);
  }) },
  wreath: { name: '花环', make: piece('wreath', (g, ink) => {
    hook(g, ink, 0.99, 0.08);
    g.fillStyle = ink(C.pine); g.beginPath(); g.arc(0, 0.5, 0.45, 0, TAU); g.arc(0, 0.5, 0.2, 0, TAU, true); g.fill('evenodd');
    g.fillStyle = ink(C.pineLight);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; D.ell(g, Math.cos(a) * 0.33, 0.5 + Math.sin(a) * 0.33, 0.12, 0.065, a + PI / 2); }
    g.fillStyle = ink(C.red); for (const a of [0.4, 1.3, 2.4, 3.5, 4.5, 5.5]) circ(g, Math.cos(a) * 0.33, 0.5 + Math.sin(a) * 0.33, 0.05);
    bowAt(g, 0, 0.14, 0.42);
  }) },
  bulb: { name: '小彩灯', make: piece('bulb', (g, ink) => {
    hook(g, ink, 0.99, 0.08);
    g.fillStyle = ink(C.gold); D.rect(g, -0.11, 0.74, 0.22, 0.2, 0.04);
    g.fillStyle = ink('#ffe27a'); D.ell(g, 0, 0.42, 0.3, 0.36);
    g.fillStyle = ink(C.white, 'print'); D.ell(g, -0.11, 0.52, 0.05, 0.11, 0.3);
  }, (gc) => D.ell(gc, 0, 0.42, 0.3, 0.36)) },
  orange: { name: '香橙', make: piece('orange', (g, ink) => {
    hook(g, ink, 0.93, 0.08);
    g.fillStyle = ink(C.pine); D.ell(g, 0.13, 0.9, 0.17, 0.07, 0.5);
    g.fillStyle = ink('#e98a3a'); circ(g, 0, 0.46, 0.42);
    dots(g, ink, C.cocoa, [[0, 0.46], [0, 0.66], [0, 0.26], [-0.2, 0.46], [0.2, 0.46], [-0.14, 0.6], [0.14, 0.6], [-0.14, 0.32], [0.14, 0.32]], 0.03);
  }) },
  apple: { name: '苹果', make: piece('apple', (g, ink) => {
    hook(g, ink, 0.95, 0.07);
    g.fillStyle = ink(C.cocoa); D.rect(g, -0.035, 0.68, 0.07, 0.26, 0.02);
    g.fillStyle = ink(C.pine); D.ell(g, 0.15, 0.84, 0.17, 0.07, 0.5);
    g.fillStyle = ink(C.red); circ(g, -0.14, 0.44, 0.32); circ(g, 0.14, 0.44, 0.32); D.rect(g, -0.3, 0.14, 0.6, 0.3, 0.1);
    g.fillStyle = ink(C.white, 'print'); D.ell(g, -0.24, 0.54, 0.05, 0.1, 0.4);
  }) },
  drum: { name: '小鼓', make: piece('drum', (g, ink) => {
    g.fillStyle = ink(C.cocoa);
    for (const s of [-1, 1]) { g.save(); g.translate(s * -0.07, 0.8); g.rotate(s * 0.55); D.rect(g, -0.34, -0.035, 0.68, 0.07, 0.03); g.restore(); }
    g.fillStyle = ink(C.red); D.rect(g, -0.36, 0.12, 0.72, 0.5, 0.05);
    g.fillStyle = ink(C.gold); D.rect(g, -0.4, 0.56, 0.8, 0.11, 0.04); D.rect(g, -0.4, 0.08, 0.8, 0.11, 0.04);
    g.strokeStyle = C.cream; g.lineWidth = 0.035; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= 6; i++) { const x = -0.33 + i * 0.11; g.lineTo(x, i % 2 ? 0.52 : 0.22); } g.stroke();
  }) },
  candy: { name: '糖果', make: piece('candy', (g, ink) => {
    hook(g, ink, 0.8, 0.08);
    g.fillStyle = ink(C.pinkPale); D.poly(g, roundPoly([[-0.26, 0.5], [-0.56, 0.72], [-0.56, 0.28]], 0.04)); D.poly(g, roundPoly([[0.26, 0.5], [0.56, 0.72], [0.56, 0.28]], 0.04));
    g.fillStyle = ink(C.red); D.ell(g, 0, 0.5, 0.34, 0.27);
    g.strokeStyle = C.white; g.lineWidth = 0.06; g.lineCap = 'round'; g.beginPath();
    for (const x of [-0.16, 0, 0.16]) { g.moveTo(x - 0.05, 0.36); g.lineTo(x + 0.05, 0.64); } g.stroke();
  }) },
  house: { name: '姜饼屋', make: piece('gingerbread house', (g, ink) => {
    hook(g, ink, 0.99, 0.07);
    g.fillStyle = ink(C.ginger); D.rect(g, -0.32, 0.06, 0.64, 0.46, 0.03);
    g.fillStyle = ink(C.gingerDark); D.poly(g, roundPoly([[-0.44, 0.46], [0, 0.97], [0.44, 0.46]], 0.05));
    g.fillStyle = ink(C.white); D.poly(g, roundPoly([[-0.44, 0.46], [-0.26, 0.66], [-0.1, 0.56], [0.06, 0.76], [0.2, 0.58], [0.44, 0.46], [0, 0.5]], 0.04));
    g.fillStyle = ink(C.red); D.rect(g, -0.09, 0.06, 0.18, 0.28, 0.05);
    g.fillStyle = ink('#ffe6a0'); D.rect(g, 0.13, 0.24, 0.13, 0.13, 0.02);
  }) },
  tree: { name: '小纸树', make: piece('mini tree', (g, ink) => {
    hook(g, ink, 1.03, 0.07);
    g.fillStyle = ink(C.cocoa); D.rect(g, -0.07, 0.02, 0.14, 0.22);
    g.fillStyle = ink(C.pine); D.poly(g, roundPoly([[-0.4, 0.16], [0.4, 0.16], [0, 0.58]], 0.04)); D.poly(g, roundPoly([[-0.32, 0.42], [0.32, 0.42], [0, 0.8]], 0.04)); D.poly(g, roundPoly([[-0.24, 0.66], [0.24, 0.66], [0, 1.02]], 0.04));
    g.fillStyle = ink(C.snowCap, 'print'); for (const [x, y] of [[-0.18, 0.24], [0.16, 0.5], [-0.1, 0.74]]) D.ell(g, x, y, 0.09, 0.04);
  }) },
  mitten: { name: '手套', make: piece('mitten', (g, ink) => {
    hook(g, ink, 0.9, 0.08);
    g.fillStyle = ink(C.red); D.rect(g, -0.24, 0.26, 0.48, 0.6, 0.2); D.ell(g, 0.27, 0.5, 0.12, 0.17, -0.3);
    g.fillStyle = ink(C.white); D.rect(g, -0.28, 0.08, 0.56, 0.22, 0.06);
    g.fillStyle = ink(C.white, 'print'); sparkle(g, -0.02, 0.56, 0.1);
  }) },
  hat: { name: '圣诞帽', make: piece('santa hat', (g, ink) => {
    hook(g, ink, 1.12, 0.07);
    g.fillStyle = ink(C.red); D.poly(g, roundPoly([[-0.38, 0.2], [0.38, 0.2], [0.26, 0.7], [-0.02, 1.0], [-0.3, 0.62]], 0.1));
    g.fillStyle = ink(C.white); D.rect(g, -0.42, 0.06, 0.84, 0.2, 0.08); circ(g, -0.04, 1.0, 0.11);
  }) },
};

export const ORNAMENT_IDS = Object.keys(ORNAMENTS);
/** 画在地面上的种类（各两件）；其余的藏在礼物盒里 */
export const GROUND_KINDS = ['ball_red', 'ball_teal', 'ball_gold', 'ball_pink', 'ball_navy', 'bell', 'ice', 'cane', 'bow_red', 'bow_gold', 'stocking', 'ginger', 'flake', 'pinecone', 'heart', 'holly', 'bulb', 'orange', 'apple', 'candy', 'mitten', 'hat', 'moon'];
export const GIFT_KINDS = ['angel', 'deer', 'snowman', 'bird', 'candle', 'lantern', 'minigift', 'santa', 'wreath', 'drum', 'house', 'tree'];

/** 2D 缩略图（托盘、面板用）：返回印好的 canvas（卡片外透明） */
export function ornamentIcon(id, px = 96) {
  const [pts, paint] = ORNAMENTS[id].make();
  return P2.printCard(pts, { pxPerUnit: px, paint, seed: 7 }).canvas;
}
