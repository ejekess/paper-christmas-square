// Run with Node 22+ from the repository root: node scripts/check-quality.mjs
import assert from 'node:assert/strict';
import { createLiveQuality } from '../lib/live-quality.js';

const q = createLiveQuality(900);
function run(ms, frames, moving = false) {
  for (let i = 0; i < frames; i++) q.sample(ms, moving);
  return q.scale();
}

assert.equal(run(50, 30), 1, 'startup');
assert.equal(run(16, 150, true), 1, 'smooth orbit');
assert.equal(run(400, 1), 1, 'single stall');
assert.equal(run(16, 150), 1);
assert.equal(run(50, 120), 0.8, 'sustained 20 fps, 720p floor');
assert.equal(run(50, 2, true), 0.8, 'ignore short movements');
assert.ok(run(50, 20, true) < 0.8, 'allow temporary motion scaling');
assert.equal(run(50, 25), 0.8, 'restore detail after orbit');
assert.equal(run(16, 100), 0.8, 'no rapid switching');
assert.equal(run(16, 900), 1, 'recover original quality');
assert.equal(run(5000, 1), 1, 'ignore time spent in background');

const retina = createLiveQuality(2160);
for (let i = 0; i < 300; i++) retina.sample(100, false);
assert.ok(retina.scale() * 2160 >= 720 && retina.scale() < 0.5);
