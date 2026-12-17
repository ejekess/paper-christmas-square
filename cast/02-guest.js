// cast/02-guest.js — 抱熊女孩: one 5.6-unit die cut, on the same 0.08 stock as the workshop figures.
// Warm kraft for the two bears, indigo for the knit. Keep the mitt-sized
// paws, cream buttons and sweater band readable from the 47° overview.
import { drawnPiece, draw2 as D } from '../lib/paperkit-2d.js';
import { flatCharacter } from './_flat.js';

const piece = () =>
  drawnPiece((g, ink) => {
    const skin = '#ffcfb2', wool = '#fff8ee', blue = '#60799a', navy = '#29334e';
    const hair = '#322534', curl = '#533644', fur = '#af6235', tan = '#d79253';
    const fill = (c, detail) => { g.fillStyle = ink(c, detail ? 'print' : 'layer'); };
    const oval = (x,y,w,h=w,a=0) => D.ell(g,x,y,w,h,a);
    const rect = (x,y,w,h,r=0.03) => D.rect(g,x,y,w,h,r);
    const path = d => g.fill(new Path2D(d));
    const pair = fn => { for (const s of [-1,1]) fn(s); };
    const button = (x,y,r) => {
      fill('#ffdb9e'); oval(x,y,r);
      fill('#794025',true); pair(s => oval(x+s*r*0.34,y+s*0.014,r*0.16));
    };
    const diamond = (x,y,r) => D.poly(g,[[x-r,y],[x,y+r],[x+r,y],[x,y-r]]);
    pair(s => {
      const x=s*0.29;
      fill(navy); rect(x-0.17,0.22,0.34,1.33,0.1);
      fill('#d6ae87'); rect(x-0.21+s*0.04,0,0.45,0.37,0.105);
      fill(blue); rect(x-0.205,0.29,0.41,0.61,0.08);
      fill('#94acc4'); rect(x-0.22,0.8,0.44,0.16);
      fill(wool,true); diamond(x,0.61,0.12);
      fill(blue,true); diamond(x,0.61,0.045);
    });
    fill(navy); D.poly(g,[[-0.52,1.88],[0.52,1.88],[0.72,1.16],[-0.71,1.16]]);
    fill(hair);
    path('M-1 4 Q-1.13 4.91 0 4.99 Q1.09 4.99 1.05 3.83 C1 3.2 1.54 3.06 1.05 2.57 Q1.26 2.15 0.65 2.09 L-0.96 2.24 Q-1.34 2.49 -1.06 2.89 C-1.39 3.32 -1.03 3.51 -1 4');
    fill(wool); rect(-0.67,1.61,1.34,1.61,0.33);
    pair(s=>oval(s*0.68,2.56,0.27,0.61,s*0.23));
    fill(blue); rect(-0.88,2.55,1.76,0.4,0.12);
    fill(navy,true); rect(-0.88,2.61,1.76,0.057);
    fill(wool,true);
    for(let i=-3;i<=3;i++) diamond(i*0.235,2.8,0.1);
    fill(skin); path('M-0.34 3.29 L0 2.92 L0.34 3.29 Z');
    fill('#e9a345'); oval(0,2.96,0.064);

    // Tilt the face and the two-button bear headband together.
    g.save(); g.translate(-0.035,4.03); g.rotate(0.105);
    fill(fur); oval(0,0.72,1.03,0.59); pair(s=>oval(s*0.82,1,0.31,0.33));
    fill(tan); pair(s=>oval(s*0.83,1.04,0.16,0.18));
    pair(s=>button(s*0.225,1.105,0.106));
    fill(hair); oval(0,0.04,1.06,0.98);
    fill(skin); oval(0,-0.05,0.84,0.84);
    pair(s => {
      g.save();g.scale(s,1);
      fill(hair);
      path('M-0.06 0.83 Q0.87 1.18 1.03 0.28 C1.23 -0.24 0.82 -0.34 1.1 -0.82 Q1.33 -1.29 0.62 -1.6 C1.04 -1.09 0.41 -0.97 0.69 -0.43 Q0.84 -0.01 0.4 0.27 Q0.09 0.43 -0.06 0.83');
      fill(curl,true);
      path('M0.12 0.84 Q1 0.75 0.9 0.05 C0.71 -0.57 1.25 -0.75 0.84 -1.23 C1.08 -0.8 0.57 -0.57 0.78 0.02 Q0.86 0.52 0.12 0.84');
      fill('#f59888',true); oval(0.5,-0.37,0.156,0.068);
      fill(hair,true); oval(0.348,0.119,0.161,0.029,0.13);
      path('M0.19 -0.15 Q0.31 0.01 0.49 -0.08 L0.58 -0.034 Q0.5 -0.21 0.2 -0.2');
      oval(0.35,-0.155,0.117,0.148);
      fill('#91514a',true); oval(0.35,-0.23,0.074,0.041);
      fill('#ffffff',true); oval(0.316,-0.109,0.041);
      g.restore();
    });
    fill('#b94249',true); path('M-0.146 -0.55 Q-0.04 -0.49 0 -0.52 Q0.06 -0.49 0.14 -0.55 Q0 -0.68 -0.146 -0.55');
    g.restore();

    // Matching soft bear, held across the chest.
    g.save(); g.translate(0.22,2.18); g.rotate(-0.15);
    fill('#874525'); pair(s=>oval(s*0.24,-0.8,0.19,0.27,s*0.34));
    fill(fur); oval(0,-0.45,0.44,0.46);
    pair(s=>{oval(s*0.42,-0.4,0.161,0.31,s*0.62);oval(s*0.44,0.23,0.19);});
    fill(tan); oval(0,0,0.54,0.43);
    pair(s=>button(s*0.226,0.046,0.112));
    fill('#50282a'); oval(0,-0.047,0.084,0.073);
    fill('#f48d98'); oval(0,-0.2,0.055,0.072);
    g.restore();
    fill(wool); oval(-0.477,1.994,0.215,0.599,0.86); oval(0.789,2.006,0.18,0.45,-0.43);
    fill(skin); oval(-0.016,1.681,0.201,0.125,-0.28); oval(0.59,1.68,0.132,0.16,-0.24);
  }, { w: 3.2, h: 5.8, res: 96, name: 'winter guest' });

export default flatCharacter({ id: 'guest', name: '抱熊女孩', scale: 1.1, home: { x: -2.9, z: -3.65, yaw: 0.09 }, piece });
