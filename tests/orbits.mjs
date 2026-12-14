import assert from 'node:assert/strict';
import * as sgp from '../assets/lib/satellite.mjs';
import { position, parseTLE } from '../satellite.mjs';

// Vallado et al., Revisiting Spacetrack Report #3, verification case 00005 at epoch.
const reference = sgp.twoline2satrec(
  '1 00005U 58002B   00179.78495062  .00000023  00000-0  28098-4 0  4753',
  '2 00005  34.2682 348.7242 1859667 331.7664  19.3264 10.82419157413667',
);
const { x, y, z } = sgp.sgp4(reference, 0).position;
assert.ok(Math.hypot(x - 7022.46529266, y + 1400.08296755, z - 0.03995155) < 0.001);
const epoch = (reference.jdsatepoch - 2440587.5) * 86400;
for (const item of [{record: reference}]) {
  for (let t = 0; t < 7200; t += 120) {
    const geo = position(item.record, epoch + t);
    assert.ok(Math.abs(geo.lat) <= 90 && Math.abs(geo.lon) <= 180 && geo.km > 0);
    const fixed = sgp.geodeticToEcf({
      latitude: sgp.degreesToRadians(geo.lat),
      longitude: sgp.degreesToRadians(geo.lon),
      height: geo.km,
    });
    const inertial = sgp.ecfToEci(fixed, sgp.gstime(new Date((epoch + t) * 1000)));
    const check = sgp.sgp4(item.record, t / 60).position;
    assert.ok(Math.hypot(check.x - inertial.x, check.y - inertial.y, check.z - inertial.z) < 0.012);
  }
  assert.throws(() => position(item.record, NaN));
}

import { count } from '../network.mjs';
assert.equal(count({ count: 0 }), 0);
assert.throws(() => count({ count: null }));
assert.throws(() => parseTLE({line1:'1 25544U', line2:'2 25544 '},25544));

import { read } from '../feeds.mjs';
const fetchBefore = globalThis.fetch;
let calls = 0;
try {
  globalThis.fetch = async () => {
    calls++;
    if (calls > 1) throw Error('offline');
    return {ok: true, json: async () => ({count: 17})};
  };
  const [first, concurrent] = await Promise.all([read('test', 0, count), read('test', 0, count)]);
  assert.equal(first.value, 17);
  assert.equal(concurrent.value, 17);
  assert.equal(calls, 1);
  const stale = await read('test', 60000, count);
  assert.ok(stale.failed && stale.value === 17 && stale.time === first.time);
  await read('test', 60000, count);
  assert.equal(calls, 2);
} finally {
  globalThis.fetch = fetchBefore;
}
