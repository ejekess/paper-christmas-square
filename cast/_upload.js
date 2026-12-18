// cast/_upload.js — the file format a visitor can upload in the workshop: one JSON file = one paper character.
// Data only, no code. Two kinds of file:
//   - a person file (below): options for personPiece() in _person.js
//   - a drawing file ("kind": "drawing", cast/_draw.js): the drawing steps of any flat character, exported by the workshop
// (Files starting with "_" are helpers, never characters.)
import { flatCharacter } from './_flat.js';
import { personPiece } from './_person.js';
import { parseDrawing, makeDrawing } from './_draw.js';

export const UPLOAD_KEY = 'paper-christmas-square-uploads-v1';   // localStorage: the characters this browser uploaded
export const UPLOAD_MAX = 12;
export const UPLOAD_TEMPLATE = `{
  "说明": "改下面的值就行。颜色写成 #RRGGBB；用不到的字段可以删掉。hairStyle: tied / long / bob / bun；fringe: middle / side / bangs；topStyle: tee / shirt / sweater；bottomStyle: skirt / trousers；pose: down / chin。",
  "id": "my-friend",
  "name": "我的朋友",
  "scale": 1.1,
  "skin": "#ffcfb2",
  "hair": "#2b2230",
  "hairStyle": "long",
  "fringe": "bangs",
  "top": "#c6382f",
  "topStyle": "sweater",
  "trim": "#f6e09c",
  "bottom": "#29334e",
  "bottomStyle": "skirt",
  "legs": "#ffcfb2",
  "shoes": "#794025",
  "glasses": false,
  "necklace": false,
  "ring": false,
  "flowers": false,
  "pose": "down"
}
`;

const COLORS = ['skin', 'hair', 'top', 'trim', 'straps', 'bottom', 'legs', 'shoes'];
const LISTS = {
  hairStyle: ['tied', 'long', 'bob', 'bun'], fringe: ['middle', 'side', 'bangs'],
  topStyle: ['tee', 'shirt', 'sweater'], bottomStyle: ['skirt', 'trousers'], pose: ['down', 'chin'],
};
const FLAGS = ['glasses', 'necklace', 'ring', 'flowers'];
const HEX = /^#[0-9a-f]{6}$/i;

/** text of a .json file -> { id, name, scale, options } or { error } (a message for the visitor). */
export function parseUpload(text) {
  let raw;
  try { raw = JSON.parse(text); } catch (e) { return { error: '不是合法的 JSON' }; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: '内容应该是一个 JSON 对象' };
  if (raw.kind === 'drawing' || Array.isArray(raw.ops)) return parseDrawing(raw);   // a drawing file: steps and colours, checked in _draw.js
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!/^[a-z0-9][a-z0-9_-]{0,31}$/i.test(id)) return { error: 'id 只能由字母、数字、下划线、连字符组成，最多 32 个字符，且以字母或数字开头' };
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name || name.length > 12) return { error: 'name 不能为空，最多 12 个字符' };
  const o = { name };
  for (const k of COLORS) if (raw[k] != null) { if (typeof raw[k] !== 'string' || !HEX.test(raw[k])) return { error: `${k} 必须是 #RRGGBB 形式的颜色` }; o[k] = raw[k].toLowerCase(); }
  for (const [k, list] of Object.entries(LISTS)) if (raw[k] != null) { if (!list.includes(raw[k])) return { error: `${k} 只能是 ${list.join(' / ')}` }; o[k] = raw[k]; }
  for (const k of FLAGS) if (raw[k] != null) { if (typeof raw[k] !== 'boolean') return { error: `${k} 只能是 true 或 false` }; o[k] = raw[k]; }
  if (raw.scale != null) { if (typeof raw.scale !== 'number' || !(raw.scale >= 0.6 && raw.scale <= 1.6)) return { error: 'scale 必须是 0.6 到 1.6 之间的数字' }; o.scale = raw.scale; }
  return { id, name, scale: o.scale ?? 1.1, options: o };
}

/** a parsed upload -> a character like the ones in cast/index.js, marked as uploaded. */
export function makeUpload(r) {
  const c = r.kind === 'drawing'
    ? makeDrawing(r)
    : flatCharacter({ id: r.id, name: r.name, scale: r.scale, piece: () => personPiece(r.options) });
  c.uploaded = true;
  return c;
}

export function loadUploads() {
  let list;
  try { list = JSON.parse(localStorage.getItem(UPLOAD_KEY) || '[]'); } catch (e) { return []; }
  if (!Array.isArray(list)) return [];
  const out = [], seen = new Set();
  for (const u of list) {                       // stored entries are checked again: a damaged one must not break the page
    if (!u || typeof u !== 'object' || seen.has(u.id)) continue;
    const r = u.kind === 'drawing'
      ? parseDrawing(u)
      : parseUpload(JSON.stringify({ ...(u.options || {}), id: u.id, name: u.name, scale: u.scale }));
    if (r.error) continue;
    seen.add(r.id); out.push(r);
  }
  return out;
}

export function saveUploads(list) {
  try { localStorage.setItem(UPLOAD_KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
}
