// cast/_template.js — copy this file to cast/<name>.js and edit it. (Files starting with "_" are never loaded.)
//
// Coordinates: x is centred on 0, y runs from 0 (feet) upwards; a figure is about 5.5 units tall.
// All filled parts must touch or overlap: one drawing = one cut.
//   ink(colour)          a layer of cut paper (it gets an edge and a shadow)
//   ink(colour, 'print') a flat printed detail (eyes, buttons, stripes)
import { drawnPiece, draw2 as D } from '../lib/paperkit-2d.js';
import { C } from '../pieces.js';
import { flatCharacter } from './_flat.js';

export default flatCharacter({
  id: 'snowman-friend',          // unique; never change it once figures with it have been saved
  name: '雪人朋友',               // shown in the workshop and in the bar above a selected figure
  scale: 1,                      // default size on the square (1 = as drawn)
  // home: { x: -6, z: -2, yaw: 0 },   // uncomment: it stands there on a first visit instead of waiting for the workshop
  piece: () => drawnPiece((g, ink) => {
    g.fillStyle = ink(C.ink); D.ell(g, 0, 0.13, 0.5, 0.14);                    // feet
    g.fillStyle = ink(C.white); D.ell(g, 0, 1.0, 0.95, 0.95);                  // body
    D.ell(g, 0, 2.4, 0.7, 0.7);                                               // head
    g.fillStyle = ink(C.red); D.poly(g, [[-0.5, 3.0], [0.5, 3.0], [0, 3.9]]);  // hat
    g.fillStyle = ink(C.ink, 'print'); D.ell(g, -0.22, 2.55, 0.06); D.ell(g, 0.22, 2.55, 0.06);   // eyes
    g.fillStyle = ink(C.gold, 'print'); D.poly(g, [[-0.1, 2.4], [0.1, 2.4], [0, 2.2]]);           // nose
  }, { w: 2.2, h: 4.2, res: 96, name: 'snowman friend' }),
});
