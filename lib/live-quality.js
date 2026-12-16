// A solid extruded card has several prints, but only one silhouette. Keep its
// original geometry (including holes) and transform for a single depth draw.
// Layer 1 is visible only to the key light, never to the viewer or raycaster.
export function batchCardShadows({ THREE, scene }, key) {
  const cards = [];
  scene.traverse(o => {
    if (o.isMesh && o.castShadow && o.userData.card && o.geometry.type === 'ExtrudeGeometry'
      && !o.customDepthMaterial && Array.isArray(o.material)
      && o.material.every(m => m.visible && !m.transparent && !m.alphaTest && !m.displacementMap
        && m.side === THREE.FrontSide && m.shadowSide == null)) cards.push(o);
  });
  key.shadow.camera.layers.enable(1); // keep layer 0 for cutouts and newly added objects
  const solid = new THREE.MeshBasicMaterial();
  for (const card of cards) {
    const depth = new THREE.Mesh(card.geometry, solid);
    depth.layers.set(1);
    depth.matrixAutoUpdate = false;
    depth.castShadow = true;
    card.castShadow = false;
    card.add(depth);
  }
}

// Only the live drawing buffer changes. The CSS frame, lens, prints and
// shadow map stay fixed. Ignore startup, background tabs and isolated stalls.
export function createLiveQuality(shortSide) {
  const minimum = Math.min(0.8, 720 / shortSide);
  const movingMinimum = Math.min(0.8, 600 / shortSide);
  const lastLevel = Math.min(6, Math.ceil(Math.log(minimum) / Math.log(0.84)));
  let level = 0, motion = false, fast = 0, spare = true;
  let elapsed, frames, warmup, movingFor, stillFor;
  function reset() {
    elapsed = frames = fast = movingFor = stillFor = 0;
    warmup = 1500;
    motion = false;
  }
  reset();
  return {
    reset,
    sample(ms, moving) {
      if (ms <= 0 || ms > 1000) { reset(); return; }
      if (warmup > 0) { warmup -= ms; return; }
      movingFor = moving ? movingFor + ms : 0;
      stillFor = moving ? 0 : stillFor + ms;
      // A short tap or scroll shouldn't reallocate GPU buffers.
      if (movingFor >= 300 && !spare) motion = true;
      if (stillFor >= 1000) motion = false;

      elapsed += Math.min(ms, 200);
      frames++;
      if (elapsed < 1500) return;
      const fps = frames * 1000 / elapsed;
      elapsed = frames = 0;
      spare = fps >= 40;
      fast = fps >= 50 && !motion ? fast + 1 : 0;
      // Lower slowly, then require six seconds of headroom before going up.
      if (fps < 28 && level < lastLevel) {
        level = Math.min(lastLevel, level + (fps < 17 ? 2 : 1));
        warmup = 600;
      } else if (fast >= 4 && level > 0) {
        level--;
        fast = 0;
        warmup = 600;
      }
    },
    scale() {
      const base = Math.max(minimum, 0.84 ** level);
      return motion ? Math.max(movingMinimum, base * 0.84) : base;
    },
  };
}
