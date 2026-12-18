// cast/_flat.js — helper for the simplest kind of character: ONE printed card that stands up on a hinge.
// Files whose name starts with "_" are helpers, not characters: build.mjs leaves them out of cast/index.js.
export function flatCharacter({ id, name, scale = 1, home = null, piece, res = 2.5 }) {
  const c = {
    id, name, scale, home,
    icon: piece,                                   // () => [pts, paint]: the workshop tile and preview
    build(H, { x, z, yaw, scale }) {               // the paper model on the square
      const [pts, paint] = piece();
      const h = H.popup(pts, paint, { x, z, yaw, level: true, res, scale });
      return { h, card: h.pivot.children[0] };     // h: the hinge handle, card: what is picked, scaled and removed
    },
  };
  Object.defineProperty(c, 'flat', { value: true });   // one flat card: the workshop can export it as a drawing file (cast/_draw.js)
  return c;
}
