// cast/_person.js — a paper person for flatCharacter(): head, hair, top, bottom, shoes, with a few switches.
// Files starting with "_" are helpers, never characters. Coordinates: x centred on 0, y from 0 (feet) up, about 5.5 tall.
//   ink(colour)          a layer of cut paper (drawn back to front)
//   ink(colour, 'print') a flat printed detail
import { drawnPiece, draw2 as D } from '../lib/paperkit-2d.js';
import { C, mix, roundPoly } from '../pieces.js';

/**
 * personPiece({ ... }) -> [pts, paint], one die cut like the workshop figures.
 *   skin, hair            colours
 *   hairStyle             'tied' (pulled back, low bun) | 'long' | 'bob' | 'bun' (top knot)
 *   fringe                'middle' (centre part) | 'side' | 'bangs'
 *   top, topStyle         'tee' (short sleeves) | 'shirt' (collar, buttons, long sleeves) | 'sweater' (long sleeves, band)
 *   trim                  colour of collar, cuffs, buttons and band (default: a lighter top)
 *   straps                colour of a pinafore worn over the top (use the bottom's colour), or null
 *   bottom, bottomStyle   'skirt' | 'trousers';   legs: colour of the legs under a skirt (default: skin)
 *   shoes
 *   glasses, necklace, ring, flowers   thin dark frames, gold chain, gold ring, white flowers on the pinafore
 *   pose                  'down' (arms at the sides) | 'chin' (right hand under the chin)
 */
export function personPiece({
  skin = '#ffcfb2', hair = '#2b2230', hairStyle = 'tied', fringe = 'middle',
  top = C.white, topStyle = 'tee', trim = null, straps = null,
  bottom = '#29334e', bottomStyle = 'skirt', legs = null, shoes = '#794025',
  glasses = false, necklace = false, ring = false, flowers = false, pose = 'down',
  name = 'person',
} = {}) {
  const band = trim || mix(top, '#ffffff', 0.24);
  return drawnPiece((g, ink) => {
    const fill = (c, detail) => { g.fillStyle = ink(c, detail ? 'print' : 'layer'); };
    const oval = (x, y, rx, ry = rx, a = 0) => D.ell(g, x, y, rx, ry, a);
    const rect = (x, y, w, h, r = 0.03) => D.rect(g, x, y, w, h, r);
    const poly = (pts, d = 0.06) => D.poly(g, roundPoly(pts, d));
    const path = (d) => g.fill(new Path2D(d));
    const pair = (fn) => { for (const s of [-1, 1]) fn(s); };
    const line = (c, w, d) => { g.strokeStyle = ink(c, 'print'); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
    const HY = 4.0;                       // head centre
    const short = topStyle === 'tee';    // short sleeves

    // hair behind the body
    fill(hair);
    if (hairStyle === 'long') poly([[-1.05, 4.2], [1.05, 4.2], [1.14, 1.95], [-1.14, 1.95]], 0.3);
    else if (hairStyle === 'bob') poly([[-1.06, 4.2], [1.06, 4.2], [1.12, 3.1], [-1.12, 3.1]], 0.3);
    else if (hairStyle === 'tied') oval(0.52, 3.34, 0.27, 0.24);
    else if (hairStyle === 'bun') oval(0, HY + 1.1, 0.36, 0.3);
    path('M-0.97 3.98 C-1.14 4.62 -0.72 5.12 0 5.12 C0.72 5.12 1.14 4.62 0.97 3.98 Z');   // the cap: above the ears only

    // legs and shoes
    pair((s) => {
      const x = s * 0.3;
      if (bottomStyle === 'trousers') { fill(bottom); rect(x - 0.28, 0.26, 0.56, 1.8, 0.08); }
      else { fill(legs || skin); rect(x - 0.17, 0.2, 0.34, 1.35, 0.1); }
      fill(shoes); rect(x - 0.23 + s * 0.05, 0, 0.46, 0.36, 0.12);
    });
    fill(bottom);
    if (bottomStyle === 'trousers') rect(-0.6, 1.55, 1.2, 0.55, 0.12);
    else poly([[-0.56, 1.98], [0.56, 1.98], [0.82, 1.08], [-0.82, 1.08]], 0.08);
    if (flowers) {
      for (const [x, y] of [[-0.42, 1.36], [0.08, 1.62], [0.44, 1.3], [-0.12, 1.24], [0.36, 1.74], [-0.46, 1.78], [0.1, 2.1], [-0.24, 2.34]]) {
        fill(C.white, true); for (let k = 0; k < 5; k++) oval(x + Math.cos(k * 1.257) * 0.07, y + Math.sin(k * 1.257) * 0.07, 0.045);
        fill(C.gold, true); oval(x, y, 0.03);
      }
    }

    // torso
    fill(top); rect(-0.66, 1.8, 1.32, 1.44, 0.3);
    if (straps) {                         // pinafore bodice and shoulder straps
      fill(straps); rect(-0.5, 1.74, 1.0, 0.98, 0.1);
      pair((s) => rect(s * 0.4 - 0.06, 2.6, 0.12, 0.62, 0.04));
    }
    if (topStyle === 'sweater') { fill(band); rect(-0.66, 1.8, 1.32, 0.22, 0.08); }

    // neck and neckline
    fill(skin);
    if (topStyle === 'shirt') poly([[-0.3, 3.26], [0.3, 3.26], [0, 2.76]], 0.03);
    else oval(0, 3.14, 0.3, 0.17);
    rect(-0.19, 3.0, 0.38, 0.45, 0.08);
    if (necklace) line(C.gold, 0.045, 'M-0.17 3.08 Q0 2.86 0.17 3.08');
    if (topStyle === 'shirt') {
      fill(band);
      pair((s) => poly([[s * 0.02, 2.86], [s * 0.33, 3.27], [s * 0.52, 3.02], [s * 0.27, 2.68]], 0.04));
      fill(band, true); for (const y of [2.5, 2.2, 1.9]) oval(0, y, 0.045);
    }

    // arms at the sides (the raised one is drawn with the hand)
    pair((s) => {
      if (pose === 'chin' && s > 0) return;
      if (short) { fill(skin); oval(s * 0.78, 2.36, 0.19, 0.56, s * 0.2); fill(top); oval(s * 0.72, 2.74, 0.25, 0.4, s * 0.2); }
      else { fill(top); oval(s * 0.76, 2.42, 0.24, 0.6, s * 0.2); fill(band); oval(s * 0.865, 1.9, 0.2, 0.09, s * 0.2); }
      fill(skin); oval(s * 0.89, 1.76, 0.16, 0.17);
    });

    // head: ears, face, then the hairline in front
    fill(skin); pair((s) => oval(s * 0.9, HY - 0.04, 0.13, 0.18));
    oval(0, HY - 0.04, 0.87, 0.86);
    fill(hair);
    if (fringe === 'middle') pair((s) => { g.save(); g.scale(s, 1); path('M0.03 5.12 Q0.82 5.16 1.06 4.52 Q1.12 4.26 1.0 4.06 Q0.96 4.42 0.62 4.64 Q0.3 4.84 0.03 4.9 Z'); g.restore(); });
    else if (fringe === 'side') path('M-0.76 4.7 Q-0.2 5.2 0.62 5.02 Q1.1 4.74 1.0 4.06 Q0.93 4.42 0.42 4.62 Q-0.12 4.74 -0.76 4.7 Z');
    else path('M-0.93 4.4 Q0 4.24 0.93 4.4 Q1.06 4.9 0.62 5.08 Q0 5.22 -0.62 5.08 Q-1.06 4.9 -0.93 4.4 Z');
    line(mix(hair, '#ffffff', 0.22), 0.05, fringe === 'side' ? 'M-0.5 4.86 Q0.2 5.02 0.8 4.6' : 'M-0.56 4.82 Q-0.28 4.96 0 4.98 M0.56 4.82 Q0.28 4.96 0 4.98');

    // face
    line(hair, 0.05, 'M-0.6 4.38 Q-0.42 4.46 -0.24 4.38 M0.24 4.38 Q0.42 4.46 0.6 4.38');   // brows
    fill('#3a2630', true); pair((s) => oval(s * 0.42, HY + 0.1, 0.105, 0.14));
    fill('#ffffff', true); pair((s) => oval(s * 0.42 - 0.035, HY + 0.16, 0.035, 0.045));
    fill('#f59888', true); pair((s) => oval(s * 0.62, HY - 0.26, 0.14, 0.065));
    fill('#c24a52', true); path('M-0.27 3.66 Q0 3.6 0.27 3.66 Q0.2 3.36 0 3.36 Q-0.2 3.36 -0.27 3.66 Z');
    fill('#ffffff', true); rect(-0.19, 3.5, 0.38, 0.1, 0.04);
    if (glasses) {
      line('#2b2230', 0.05, 'M-0.15 4.14 Q0 4.2 0.15 4.14 M-0.92 4.1 L-0.71 4.14 M0.92 4.1 L0.71 4.14');
      g.strokeStyle = ink('#2b2230', 'print'); g.lineWidth = 0.05; g.lineJoin = 'round';
      pair((s) => { g.beginPath(); g.roundRect(s * 0.43 - 0.28, HY - 0.1, 0.56, 0.42, 0.16); g.stroke(); });
    }

    // the raised arm: elbow at the side, hand under the chin
    if (pose === 'chin') {
      if (short) { fill(skin); oval(0.8, 2.5, 0.19, 0.5, 0.2); oval(0.58, 2.52, 0.17, 0.58, 0.59); fill(top); oval(0.72, 2.78, 0.25, 0.38, 0.2); }
      else { fill(top); oval(0.8, 2.5, 0.22, 0.5, 0.2); oval(0.58, 2.52, 0.19, 0.58, 0.59); fill(band); oval(0.31, 2.92, 0.2, 0.085, 0.59); }
      fill(skin); oval(0.22, 3.04, 0.22, 0.15, -0.2);
      if (ring) line(C.gold, 0.045, 'M0.19 2.99 L0.31 2.96');
    }
  }, { w: 3.2, h: 5.6, res: 96, name });
}
