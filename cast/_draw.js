// cast/_draw.js — the drawing file: one JSON file = one flat character, written as drawing steps and colours (no code).
//   export: exportDrawing(character) writes down what its drawing does, step by step
//   import: parseDrawing(file) checks every step, makeDrawing(file) replays them through drawnPiece()
// A file can only say things like "fill this ellipse with that colour", so it cannot run anything, and the character it
// makes is cut and printed exactly like the ones in cast/.
// (Files starting with "_" are helpers, never characters.)
import { drawnPiece } from '../lib/paperkit-2d.js';
import { flatCharacter } from './_flat.js';

export const DRAWING_MAX = 262144;        // bytes: the largest drawing file the workshop accepts
const MAX_OPS = 6000;                     // drawing steps in one file
const TAU = Math.PI * 2;
const HEX = /^#[0-9a-f]{6}$/i;            // a colour handed to ink()
const RAW = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;   // a colour set on the context directly
const PATH = /^[MmLlHhVvCcSsQqTtAaZz0-9eE+\-.,\s]*$/;         // SVG path data, nothing else
const CAPS = ['butt', 'round', 'square'], JOINS = ['miter', 'round', 'bevel'];
const LAYER = ['shadow', 'lip', 'shade', 'rim', 'felt', 'depth', 'alpha'];   // drawnPiece({ layer }) multipliers
const num = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1e5;

// ------------------------------------------------------------------------------------------------ recording
// draw(g, ink) is run once against this stand-in for a canvas context. Every call is written down as one step; anything
// a flat character is not expected to do throws, and the workshop says the character cannot be exported.
class Ink { constructor(c, how) { this.c = c; this.how = how === 'print' ? 'print' : 'layer'; } }

function record(draw) {
  const ops = [], paths = new WeakMap(), stack = [];
  const st = { fill: null, stroke: null, lineWidth: 1, lineCap: 'butt', lineJoin: 'miter' };
  const N = (v) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('坐标不是数字'); return v; };
  const style = (v, key) => {
    if (v instanceof Ink) {
      if (typeof v.c !== 'string' || !HEX.test(v.c)) throw new Error(`颜色 ${String(v.c).slice(0, 24)} 不是 #RRGGBB`);
      st[key] = { c: v.c, how: v.how };
      return v.c;
    }
    if (typeof v === 'string' && RAW.test(v)) { st[key] = { raw: v }; return v; }
    throw new Error('颜色不是用 ink() 设置的');
  };
  const word = (v, list, what) => { if (!list.includes(v)) throw new Error(`${what}只能是 ${list.join(' / ')}`); return v; };
  const dOf = (p) => { if (p === undefined || p === null) return undefined; const s = paths.get(p); if (typeof s !== 'string') throw new Error('有不支持的路径对象'); return s; };
  const g = {
    set fillStyle(v) { style(v, 'fill'); }, get fillStyle() { return st.fill ? st.fill.raw ?? st.fill.c : '#000000'; },
    set strokeStyle(v) { style(v, 'stroke'); }, get strokeStyle() { return st.stroke ? st.stroke.raw ?? st.stroke.c : '#000000'; },
    set lineWidth(v) { st.lineWidth = N(v); ops.push(['lineWidth', v]); }, get lineWidth() { return st.lineWidth; },
    set lineCap(v) { st.lineCap = word(v, CAPS, '线帽'); ops.push(['lineCap', v]); }, get lineCap() { return st.lineCap; },
    set lineJoin(v) { st.lineJoin = word(v, JOINS, '连接'); ops.push(['lineJoin', v]); }, get lineJoin() { return st.lineJoin; },
    save() { stack.push({ ...st }); ops.push(['save']); },
    restore() { if (stack.length) Object.assign(st, stack.pop()); ops.push(['restore']); },
    translate(x, y) { ops.push(['translate', N(x), N(y)]); },
    rotate(a) { ops.push(['rotate', N(a)]); },
    scale(x, y) { ops.push(['scale', N(x), N(y)]); },
    beginPath() { ops.push(['beginPath']); },
    closePath() { ops.push(['closePath']); },
    moveTo(x, y) { ops.push(['moveTo', N(x), N(y)]); },
    lineTo(x, y) { ops.push(['lineTo', N(x), N(y)]); },
    quadraticCurveTo(a, b, x, y) { ops.push(['quadraticCurveTo', N(a), N(b), N(x), N(y)]); },
    bezierCurveTo(a, b, c, e, x, y) { ops.push(['bezierCurveTo', N(a), N(b), N(c), N(e), N(x), N(y)]); },
    arcTo(x1, y1, x2, y2, r) { ops.push(['arcTo', N(x1), N(y1), N(x2), N(y2), N(r)]); },
    arc(x, y, r, a0, a1, ccw = false) { ops.push(['arc', N(x), N(y), N(r), N(a0), N(a1), ccw ? 1 : 0]); },
    ellipse(x, y, rx, ry, rot = 0, a0 = 0, a1 = TAU, ccw = false) { ops.push(['ellipse', N(x), N(y), N(rx), N(ry), N(rot), N(a0), N(a1), ccw ? 1 : 0]); },
    rect(x, y, w, h) { ops.push(['rect', N(x), N(y), N(w), N(h)]); },
    roundRect(x, y, w, h, r = 0) { if (typeof r !== 'number') throw new Error('圆角只支持一个数字'); ops.push(['roundRect', N(x), N(y), N(w), N(h), N(r)]); },
    fill(p, rule) { if (rule && rule !== 'nonzero') throw new Error('填充规则只支持 nonzero'); const d = dOf(p); ops.push(d === undefined ? ['fill', st.fill ?? { raw: '#000000' }] : ['fill', st.fill ?? { raw: '#000000' }, d]); },
    stroke(p) { const d = dOf(p); ops.push(d === undefined ? ['stroke', st.stroke ?? { raw: '#000000' }] : ['stroke', st.stroke ?? { raw: '#000000' }, d]); },
    fillRect(x, y, w, h) { ops.push(['fillRect', st.fill ?? { raw: '#000000' }, N(x), N(y), N(w), N(h)]); },
  };
  // new Path2D('M ...') keeps its text: the stand-in above needs it to write the step down
  const Real = globalThis.Path2D;
  if (typeof Real === 'function') globalThis.Path2D = class extends Real { constructor(d) { super(d); if (typeof d === 'string') paths.set(this, d); } };
  try { draw(g, (c, how) => new Ink(c, how)); } finally { if (typeof Real === 'function') globalThis.Path2D = Real; }
  return ops;
}

/**
 * A flat character (made by flatCharacter) -> its drawing file: { kind: 'drawing', id, name, scale, w, h, res, ops }.
 * Throws with a reason when the drawing uses something that cannot be written down.
 */
export function exportDrawing(c) {
  const piece = c.icon(), r = piece && piece.recipe;
  if (!r) throw new Error('这个角色不是一张平面纸片');
  const out = { kind: 'drawing', id: c.id, name: c.name, scale: c.scale, w: r.w, h: r.h, res: r.res };
  if (r.simplify !== 0.8) out.simplify = r.simplify;
  if (r.finish !== true) out.finish = r.finish;
  if (r.layered !== true) out.layered = r.layered;
  if (r.layer && typeof r.layer === 'object' && Object.keys(r.layer).length) {
    out.layer = {};
    for (const [k, v] of Object.entries(r.layer)) { if (!LAYER.includes(k) || !num(v) || v < 0 || v > 4) throw new Error(`图层参数 ${k} 不支持导出`); out.layer[k] = v; }
  }
  out.ops = record(r.draw);
  return out;
}

/** The file's text: the fields one per line, then one drawing step per line. */
export function drawingText(r) {
  const { ops, ...head } = r;
  return `{\n${Object.entries(head).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')},\n  "ops": [\n${ops.map((o) => `    ${JSON.stringify(o)}`).join(',\n')}\n  ]\n}\n`;
}

// ------------------------------------------------------------------------------------------------ checking
const NONE = ['save', 'restore', 'beginPath', 'closePath'];
const COORDS = { translate: 2, rotate: 1, scale: 2, moveTo: 2, lineTo: 2, quadraticCurveTo: 4, bezierCurveTo: 6, arcTo: 5, rect: 4, roundRect: 5 };
const styleOk = (s) => {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return false;
  const k = Object.keys(s);
  if (k.length === 1) return k[0] === 'raw' && typeof s.raw === 'string' && RAW.test(s.raw);
  return k.length === 2 && typeof s.c === 'string' && HEX.test(s.c) && (s.how === 'print' || s.how === 'layer') && 'how' in s && 'c' in s;
};
const pathOk = (d) => typeof d === 'string' && d.length <= 20000 && PATH.test(d);
function stepError(op) {
  if (!Array.isArray(op) || typeof op[0] !== 'string') return '不是一条画法';
  const m = op[0];
  if (NONE.includes(m)) return op.length === 1 ? null : '这一步不带参数';
  if (m in COORDS) return op.length === COORDS[m] + 1 && op.slice(1).every(num) ? null : '参数个数不对，或参数不是数字';
  if (m === 'arc') return op.length === 7 && op.slice(1, 6).every(num) && (op[6] === 0 || op[6] === 1) ? null : '参数不对';
  if (m === 'ellipse') return op.length === 9 && op.slice(1, 8).every(num) && (op[8] === 0 || op[8] === 1) ? null : '参数不对';
  if (m === 'lineWidth') return op.length === 2 && num(op[1]) && op[1] > 0 && op[1] <= 100 ? null : '线宽必须是 0 到 100 之间的数字';
  if (m === 'lineCap') return op.length === 2 && CAPS.includes(op[1]) ? null : `线帽只能是 ${CAPS.join(' / ')}`;
  if (m === 'lineJoin') return op.length === 2 && JOINS.includes(op[1]) ? null : `连接只能是 ${JOINS.join(' / ')}`;
  if (m === 'fillRect') return op.length === 6 && styleOk(op[1]) && op.slice(2).every(num) ? null : '参数不对';
  if (m === 'fill' || m === 'stroke') {
    if (op.length < 2 || op.length > 3) return '参数个数不对';
    if (!styleOk(op[1])) return '颜色写法不对';
    return op.length === 2 || pathOk(op[2]) ? null : '路径写法不对';
  }
  return '不认识这一步';
}

/** The parsed text of a .json file -> a checked drawing record, or { error } (a message for the visitor). */
export function parseDrawing(raw) {
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!/^[a-z0-9][a-z0-9_-]{0,31}$/i.test(id)) return { error: 'id 只能由字母、数字、下划线、连字符组成，最多 32 个字符，且以字母或数字开头' };
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name || name.length > 12) return { error: 'name 不能为空，最多 12 个字符' };
  const r = { kind: 'drawing', id, name, scale: 1.1, w: 0, h: 0, res: 0 };
  if (raw.scale != null) { if (!num(raw.scale) || !(raw.scale >= 0.3 && raw.scale <= 3)) return { error: 'scale 必须是 0.3 到 3 之间的数字' }; r.scale = raw.scale; }
  if (raw.home != null) {
    if (!raw.home || typeof raw.home !== 'object' || Array.isArray(raw.home)) return { error: 'home 必须是 { x, z, yaw } 形式的对象' };
    const { x, z, yaw = 0 } = raw.home;
    if (!num(x) || !num(z) || !num(yaw)) return { error: 'home 的 x、z、yaw 必须是数字' };
    r.home = { x, z, yaw };
  }
  for (const k of ['w', 'h', 'res']) if (!num(raw[k]) || raw[k] <= 0) return { error: `${k} 必须是大于 0 的数字` };
  if (raw.w < 0.5 || raw.w > 16 || raw.h < 0.5 || raw.h > 16) return { error: 'w 和 h 必须在 0.5 到 16 之间' };
  if (raw.res < 16 || raw.res > 320 || raw.w * raw.res > 4096 || raw.h * raw.res > 4096) return { error: 'res 必须在 16 到 320 之间，且 w × res、h × res 不超过 4096' };
  r.w = raw.w; r.h = raw.h; r.res = raw.res;
  if (raw.simplify != null) { if (!num(raw.simplify) || raw.simplify < 0 || raw.simplify > 8) return { error: 'simplify 必须是 0 到 8 之间的数字' }; r.simplify = raw.simplify; }
  for (const k of ['finish', 'layered']) if (raw[k] != null) { if (typeof raw[k] !== 'boolean') return { error: `${k} 只能是 true 或 false` }; r[k] = raw[k]; }
  if (raw.layer != null) {
    if (!raw.layer || typeof raw.layer !== 'object' || Array.isArray(raw.layer)) return { error: 'layer 必须是一个对象' };
    r.layer = {};
    for (const [k, v] of Object.entries(raw.layer)) { if (!LAYER.includes(k) || !num(v) || v < 0 || v > 4) return { error: `layer.${k} 只能是 0 到 4 之间的数字` }; r.layer[k] = v; }
  }
  if (!Array.isArray(raw.ops) || !raw.ops.length) return { error: 'ops 必须是非空的画法列表' };
  if (raw.ops.length > MAX_OPS) return { error: `ops 最多 ${MAX_OPS} 步` };
  for (let i = 0; i < raw.ops.length; i++) { const e = stepError(raw.ops[i]); if (e) return { error: `ops 第 ${i + 1} 步：${e}` }; }
  r.ops = raw.ops;
  return r;
}

// ------------------------------------------------------------------------------------------------ replaying
const colour = (g, ink, s) => (s.raw !== undefined ? s.raw : ink(s.c, s.how));
function replay(g, ink, ops) {
  for (const op of ops) {
    const a = op.slice(1);
    switch (op[0]) {
      case 'save': g.save(); break;
      case 'restore': g.restore(); break;
      case 'translate': g.translate(a[0], a[1]); break;
      case 'rotate': g.rotate(a[0]); break;
      case 'scale': g.scale(a[0], a[1]); break;
      case 'beginPath': g.beginPath(); break;
      case 'closePath': g.closePath(); break;
      case 'moveTo': g.moveTo(a[0], a[1]); break;
      case 'lineTo': g.lineTo(a[0], a[1]); break;
      case 'quadraticCurveTo': g.quadraticCurveTo(a[0], a[1], a[2], a[3]); break;
      case 'bezierCurveTo': g.bezierCurveTo(a[0], a[1], a[2], a[3], a[4], a[5]); break;
      case 'arcTo': g.arcTo(a[0], a[1], a[2], a[3], a[4]); break;
      case 'arc': g.arc(a[0], a[1], a[2], a[3], a[4], !!a[5]); break;
      case 'ellipse': g.ellipse(a[0], a[1], a[2], a[3], a[4], a[5], a[6], !!a[7]); break;
      case 'rect': g.rect(a[0], a[1], a[2], a[3]); break;
      case 'roundRect': if (g.roundRect) g.roundRect(a[0], a[1], a[2], a[3], a[4]); else g.rect(a[0], a[1], a[2], a[3]); break;
      case 'lineWidth': g.lineWidth = a[0]; break;
      case 'lineCap': g.lineCap = a[0]; break;
      case 'lineJoin': g.lineJoin = a[0]; break;
      case 'fill': g.fillStyle = colour(g, ink, a[0]); if (a[1] !== undefined) g.fill(new Path2D(a[1])); else g.fill(); break;
      case 'stroke': g.strokeStyle = colour(g, ink, a[0]); if (a[1] !== undefined) g.stroke(new Path2D(a[1])); else g.stroke(); break;
      case 'fillRect': g.fillStyle = colour(g, ink, a[0]); g.fillRect(a[1], a[2], a[3], a[4]); break;
    }
  }
}

/** A checked drawing record -> a character like the ones in cast/index.js, marked as uploaded. */
export function makeDrawing(r, builtin = false) {
  const c = flatCharacter({
    id: r.id, name: r.name, scale: r.scale, home: r.home || null,
    piece: () => drawnPiece((g, ink) => replay(g, ink, r.ops), { w: r.w, h: r.h, res: r.res, simplify: r.simplify, finish: r.finish, layered: r.layered, layer: r.layer, name: 'upload ' + r.id }),
  });
  if (!builtin) c.uploaded = true;
  return c;
}
