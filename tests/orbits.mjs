import assert from 'node:assert/strict';
import * as sgp from '../assets/lib/satellite.mjs';
import { samples, position, epoch } from '../satellite.mjs';

// Vallado et al., Revisiting Spacetrack Report #3, verification case 00005 at epoch.
const reference = sgp.twoline2satrec(
  '1 00005U 58002B   00179.78495062  .00000023  00000-0  28098-4 0  4753',
  '2 00005  34.2682 348.7242 1859667 331.7664  19.3264 10.82419157413667',
);
const { x, y, z } = sgp.sgp4(reference, 0).position;
assert.ok(Math.hypot(x - 7022.46529266, y + 1400.08296755, z - 0.03995155) < 0.001);
for (const item of samples()) {
  for (let t = 0; t < 7200; t += 120) {
    const geo = position(item.record, t);
    assert.ok(Math.abs(geo.lat) <= 90 && Math.abs(geo.lon) <= 180 && geo.km > 300 && geo.km < 850);
    const fixed = sgp.geodeticToEcf({
      latitude: sgp.degreesToRadians(geo.lat),
      longitude: sgp.degreesToRadians(geo.lon),
      height: geo.km,
    });
    const inertial = sgp.ecfToEci(fixed, sgp.gstime(new Date(Date.parse(epoch) + t * 1000)));
    const check = sgp.sgp4(item.record, t / 60).position;
    assert.ok(Math.hypot(check.x - inertial.x, check.y - inertial.y, check.z - inertial.z) < 0.002);
  }
  assert.throws(() => position(item.record, NaN));
}
