import * as THREE from 'three';

// Paint one feathered footprint. Additive paper lights use the scene depth
// buffer, so they can disappear behind a branch without lighting every mesh.
function glowMap() {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [t, a] of [[0,1],[0.12,0.82],[0.23,0.63],[0.53,0.13],[1,0]])
    r.addColorStop(t, 'rgba(255,255,255,' + a + ')');
  g.fillStyle = r; g.fillRect(0, 0, 96, 96);
  return new THREE.CanvasTexture(c);
}
const soft = glowMap();
function light(map, color, power) {
  const m = new THREE.SpriteMaterial({ map, color, blending: THREE.AdditiveBlending, depthWrite: false });
  m.color.multiplyScalar(power);
  return m;
}
function attach(parent, material, x, y, z, width) {
  const s = new THREE.Sprite(material);
  s.scale.set(width, width, 1);
  s.position.set(x, y, z);
  parent.add(s);
  return s;
}

export const lightModes = ['缤纷', '暖金', '冰晶', '关闭'];
const palettes = [
  ['#ffa945','#ff3546','#ffe495','#28dcc7','#ff87b5','#89bfff'],
  ['#ffb546','#ffe79a','#fff1cf'], ['#9eceff','#cefaff','#caa1ff'], [],
];
export function decorateTree(meshes, strings) {
  // One instanced draw per folding leaf, with a core and a feathered rim.
  const colors = Array.from({length:6}, () => new THREE.Color());
  const bulbs = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { colors: { value: colors }, time: { value: 0 }, strength: { value: 0 } },
    vertexShader: `
      uniform vec3 colors[6];
      uniform float time;
      varying vec2 p;
      varying vec3 tint;
      void main() {
        vec4 c = modelViewMatrix * instanceMatrix * vec4(0.,0.,0.,1.);
        p = position.xy * 2.;
        float i = float(gl_InstanceID);
        tint = colors[gl_InstanceID % 6] * (0.81 + 0.19*sin(2.*time + i*2.4));
        c.xy += position.xy * 1.05;
        c.z += 0.27;
        gl_Position = projectionMatrix * c;
      }`,
    fragmentShader: `
      uniform float strength;
      varying vec2 p;
      varying vec3 tint;
      void main() {
        float d = length(p);
        float core = 1. - smoothstep(0.07,0.19,d);
        vec3 rgb = tint * (2.6*core + 0.78*exp(-5.*d)) + vec3(0.64*core);
        gl_FragColor = vec4(rgb, strength*(1.-smoothstep(0.65,1.,d)));
      }`,
  });
  const quad = new THREE.PlaneGeometry(1,1);
  const strands = [];
  const halos = ['#ffad49','#ff635e','#ffe697','#7addff'].map(c => light(soft,c,1.4));
  meshes.forEach((mesh,k) => {
    // A cross has a whole sheet and two leaves. The leaves share the same
    // coordinates as the print, so the lights move with their own crease.
    const coords = strings.flat().filter(([x]) => Math.abs(x) > 0.42 &&
      (k%3 !== 1 || x > 0) && (k%3 !== 2 || x < 0));
    const strand = new THREE.InstancedMesh(quad, bulbs, coords.length);
    coords.forEach(([x,y],i) => strand.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x,y,0)));
    mesh.add(strand);
    strands.push(strand);
  });
  let lastMode = -1;
  return {
    hang(card,kind) {
      const k = /red|heart|apple|santa/.test(kind) ? 1 : /blue|navy|teal|flake|ice/.test(kind) ? 3 : kind === 'bell' ? 2 : 0;
      attach(card, halos[k], 0, 0.52, 0.13, 2.2);
    },
    update(t,night,mode) {
      const cols = palettes[mode];
      if (lastMode !== mode) {
        if (cols.length) colors.forEach((c,i) => c.set(cols[i%cols.length]));
        lastMode = mode;
      }
      for (const s of strands) s.visible = cols.length > 0 && night > 0.005;
      bulbs.uniforms.time.value = t;
      bulbs.uniforms.strength.value = night;
      for (const m of halos) { m.visible = night > 0.005; m.opacity = 0.64*night; }
    },
  };
}

export function starGlow(card, width) {
  const halo = light(soft, '#ffbd4a', 1.9);
  attach(card,halo,0,0,0.12,width);
  return halo;
}

// Reuse a small deck of paper prizes. Confetti is separate from the actual
// collectible cards, which remain accessible in the opened box.
export function makeCelebration(H, ornamentCard, tween) {
  const kinds = ['minigift','ball_red','bell','candy','bow_gold','ball_teal','stocking','ginger'];
  const deck = [];
  let cursor = 0;
  return ([x,y,z], big) => {
    H.popSound(big);
    const count = big ? 14 : 9;
    for (let i=0;i<count;i++) {
      const j = cursor++ % 28;
      const card = deck[j] ??= ornamentCard(kinds[j % kinds.length]);
      const token = card.userData.flight = cursor;
      card.castShadow = false;
      H.scene.add(card);
      const angle = i*2.4, dist = (1.4 + (j%4)*0.6)*(big ? 1.85 : 1.25);
      const height = (big ? 4.6 : 3.45) + (i%3)*0.65;
      const fly = u => {
        if (card.userData.flight !== token) return;
        card.position.set(x + Math.cos(angle)*dist*u, y + 4*height*u*(1-u), z + Math.sin(angle)*dist*u);
        card.rotation.set(-0.38+0.32*Math.sin(angle+u*8), Math.sin(angle+u*6)*0.88, angle + (i%2 ? -1 : 1)*u*5);
        card.scale.setScalar((big ? 0.92 : 0.73)*Math.min(1,0.02+u*9,(1-u)*4));
      };
      fly(0);
      tween(1.05+(i%4)*0.09,fly,()=>{ if (card.userData.flight === token) card.removeFromParent(); });
    }
  };
}
