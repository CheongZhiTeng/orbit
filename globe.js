// All geographic objects share the same rotating coordinate frame.
function createGlobe(canvas, state) {
  const T = THREE,
    V = T.Vector3,
    tau = Math.PI * 2,
    rad = Math.PI / 180;
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.z = 9;
  const controls = new T.OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 6;
  controls.maxDistance = 14;
  controls.enableDamping = true;
  const world = new T.Group();
  scene.add(world);
  const color = new T.Color(state.color),
    heat = new T.Color(state.heat);
  const add = (obj, parent = world) => {
    parent.add(obj);
    return obj;
  };
  const geo = (arr) =>
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(arr, 3));
  const line = (arr, opacity, parent = world) =>
    add(
      new T.Line(geo(arr), new T.LineBasicMaterial({ transparent: true, opacity, depthWrite: false })),
      parent,
    );
  const points = (arr, size, opacity, parent = world) =>
    add(
      new T.Points(
        geo(arr),
        new T.PointsMaterial({
          size,
          opacity,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
      parent,
    );
  const at = (lat, lon) =>
    new V(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat));
  const map = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).flat();
  const rand = () => Math.random() - 0.5;
  const core = add(
    new T.Mesh(
      new T.SphereGeometry(1.91, 64, 48),
      new T.ShaderMaterial({
        uniforms: { tint: { value: color }, warm: { value: heat } },
        vertexShader:
          'varying vec3 n; varying vec3 eye; void main(){vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'uniform vec3 tint,warm; varying vec3 n,eye; void main(){float rim=1.-max(0.,dot(normalize(n),normalize(eye)));gl_FragColor=vec4(vec3(.008,.025,.05)+warm*.055+tint*(.12*rim+.84*pow(rim,3.)),1.);}',
      }),
    ),
  );
  const mesh = add(
    new T.Mesh(
      new T.IcosahedronGeometry(2, 10),
      new T.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0.24, depthWrite: false }),
    ),
  );
  const grid = [];
  for (let lat = -75; lat <= 75; lat += 15)
    grid.push(
      line(
        map(97, (i) => at(lat * rad, (tau * i) / 96).toArray()),
        lat === 0 ? 0.86 : 0.38,
      ),
    );
  for (let lon = 0; lon < 180; lon += 15)
    grid.push(
      line(
        map(97, (i) => at((tau * i) / 96, lon * rad).toArray()),
        0.38,
      ),
    );
  const surface = [mesh, ...grid].map((obj) => {
    const pos = obj.geometry.attributes.position;
    return { pos, base: pos.array.slice(), scale: obj === mesh ? 0.5 : 1 };
  });
  const lights = points(
    map(850, () =>
      at(rand() * 2.5, rand() * tau)
        .multiplyScalar(2.04)
        .toArray(),
    ),
    0.024,
    0.7,
  );
  lights.material.color.set(0xffda91);
  const flow = points(new Float32Array(8 * 28 * 3), 0.026, 0.86);
  const scan = add(
    new T.Mesh(
      new T.SphereGeometry(2.09, 14, 48, 0, 0.37),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.14,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  const beam = line(
    map(65, (i) =>
      at(Math.PI * (i / 64 - 0.5), -Math.PI / 2)
        .multiplyScalar(2.1)
        .toArray(),
    ),
    0.9,
    scan,
  );
  const stars = points(
    map(6000, () =>
      new V(rand(), rand(), rand())
        .normalize()
        .multiplyScalar(24 + Math.random() * 21)
        .toArray(),
    ),
    0.048,
    0.68,
    scene,
  );
  stars.material.color.set(0xb1cde3);
  const dust = [0, 1, 2].map((j) =>
    points(
      map(700, () => [rand() * 46, rand() * 30, -6 - j * 4 + rand() * 4]),
      0.022 + j * 0.016,
      0.65 - j * 0.11,
      camera,
    ),
  );
  scene.add(camera);
  const rings = [0, 1, 2].map((j) => {
    const group = add(new T.Group(), scene);
    group.rotation.set(0.35 + j * 0.16, 0.1, -0.48 + j * 0.47, 'ZXY');
    const radius = 2.48 + j * 0.32;
    function orbit(a, r = radius) {
      return [Math.cos(a) * r, 0, Math.sin(a) * r];
    }
    const track = line(
      map(161, (i) => orbit((i * tau) / 160)),
      0.25,
      group,
    );
    const dots = points(
      map(1000, () => {
        const p = orbit(Math.random() * tau, radius + rand() * 0.09);
        p[1] = rand() * 0.055;
        return p;
      }),
      0.019,
      0.85,
      group,
    );
    const satellite = add(new T.Group(), group);
    add(
      new T.Mesh(new T.BoxGeometry(0.085, 0.08, 0.1), new T.MeshBasicMaterial({ color: 0xffffff })),
      satellite,
    );
    for (const side of [-1, 1]) {
      const panel = add(
        new T.Mesh(new T.BoxGeometry(0.125, 0.016, 0.075), new T.MeshBasicMaterial()),
        satellite,
      );
      panel.position.x = side * 0.12;
      panel.material.color = color;
    }
    const tail = points(
      map(26, (i) => orbit(i * 0.008)),
      0.028,
      0.65,
      group,
    );
    return { group, dots, satellite, tail, track, orbit };
  });
  const pin = add(
    new T.Mesh(new T.SphereGeometry(0.046, 12, 10), new T.MeshBasicMaterial({ color: 0xffffff })),
  );
  const halos = [0, 1].map(() =>
    add(
      new T.Mesh(
        new T.RingGeometry(0.095, 0.11, 40),
        new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false }),
      ),
      pin,
    ),
  );
  for (const obj of [
    mesh,
    ...grid,
    scan,
    beam,
    ...dust,
    ...rings.flatMap((r) => [r.track, r.dots, r.tail]),
    ...halos,
  ])
    obj.material.color = color;
  flow.material.color = heat;
  const temp = new V(),
    target = new V(),
    start = new T.Quaternion(),
    end = new T.Quaternion();
  let focus = 0,
    hold = 0,
    drag = false,
    located = false,
    level = -1,
    phase = 0,
    centerY = 0;
  controls.addEventListener('start', () => {
    drag = true;
    focus = 0;
  });
  controls.addEventListener('end', () => {
    drag = false;
    hold = 6;
  });
  function locate(lat, lon) {
    located = true;
    target.copy(at(lat * rad, lon * rad));
    start.copy(world.quaternion);
    end.setFromUnitVectors(target, camera.position.clone().normalize());
    focus = 1;
    hold = 6;
  }
  function resize() {
    const w = innerWidth,
      h = Math.max(innerHeight, document.querySelector('main').offsetHeight);
    const top = document.getElementById('hud').getBoundingClientRect().bottom;
    const bottom = document.getElementById('readings').getBoundingClientRect().top;
    centerY = (top + bottom) / 2 + scrollY;
    const diameter = Math.min(
      w * 0.91,
      Math.max(132, (bottom - top) * (w < 769 ? 1.06 : 1.36)),
      h * 0.83,
    );
    camera.fov = (2 * Math.atan((3.35 * h) / (9 * diameter))) / rad;
    camera.aspect = w / h;
    camera.setViewOffset(w, h, 0, h / 2 - centerY, w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, [1, 1.5, 2][state.level]));
    renderer.setSize(w, h, false);
  }
  function quality() {
    level = state.level;
    stars.geometry.setDrawRange(0, [1000, 2500, 6000][level]);
    dust.forEach((p) => p.geometry.setDrawRange(0, [100, 266, 666][level]));
    rings.forEach((r, j) => {
      r.dots.geometry.setDrawRange(0, [150, 400, 1000][level]);
      r.tail.visible = r.satellite.visible = j <= level;
    });
    resize();
  }
  const assembly = points(
    map(1300, () =>
      at(Math.asin(rand() * 2), rand() * tau)
        .multiplyScalar(2)
        .toArray(),
    ),
    0.032,
    1,
  );
  assembly.material.color = color;
  function radius(x, y, z) {
    return (
      2 +
      Math.min(0.078, 0.025 + state.wind * 0.001) *
        Math.sin(4 * x + 3 * y + phase) *
        Math.sin(5 * z - 2 * y - phase * 0.7)
    );
  }
  function frame(dt, t) {
    if (level !== state.level) quality();
    const speed = state.reduced ? 0 : dt;
    phase += speed * (0.45 + Math.min(state.wind, 100) * 0.018);
    controls.update();
    if (focus > 0) {
      focus = Math.max(0, focus - (state.reduced ? 1 : dt / 1.35));
      world.quaternion.copy(start).slerp(end, 1 - focus * focus * (3 - 2 * focus));
    } else if (!drag) {
      hold -= dt;
      if (hold <= 0) world.rotateY(speed * 0.045);
    }
    color.set(state.color);
    heat.set(state.heat);
    stars.rotation.y = t * 0.009;
    stars.material.opacity = state.night ? 0.98 : 0.6;
    dust.forEach((d, i) => {
      d.position.x = state.x * (i + 1) * 0.18 + Math.sin(t * 0.09 + i) * 0.35;
      d.position.y = state.y * (i + 1) * 0.1;
    });
    lights.visible = state.night;
    const boost = state.busy ? 1 : state.boost;
    const intro = state.intro;
    assembly.visible = intro > 0 || state.busy;
    assembly.scale.setScalar(1 + intro * 1.8 - boost * 0.15);
    assembly.material.opacity = Math.max(intro, state.busy ? 0.68 : 0);
    core.scale.setScalar(1 - intro);
    mesh.material.opacity = (0.21 + 0.15 * boost) * (1 - intro);
    for (const { pos, base, scale } of surface) {
      for (let i = 0; i < base.length; i += 3) {
        const x = base[i] * scale,
          y = base[i + 1] * scale,
          z = base[i + 2] * scale;
        const r = radius(x, y, z) * (1 - intro);
        pos.setXYZ(i / 3, x * r, y * r, z * r);
      }
      pos.needsUpdate = true;
    }
    scan.rotation.y += ((speed * tau) / 10) * (1 + boost * 2);
    scan.material.opacity = 0.09 + boost * 0.19;
    const path = flow.geometry.attributes.position;
    for (let i = 0; i < path.count; i++) {
      const j = Math.floor(i / 28),
        a = t * (0.35 + state.wind * 0.003) + j * 1.8 - (i % 28) * 0.012;
      temp.set(Math.sin(a), 0.45 * Math.sin(a + j), Math.cos(a)).normalize();
      if (located) temp.lerp(target, boost * 0.87).normalize();
      path.setXYZ(i, temp.x * 2.085, temp.y * 2.085, temp.z * 2.085);
    }
    path.needsUpdate = true;
    flow.frustumCulled = false;
    rings.forEach(({ dots, satellite, tail, orbit }, j) => {
      dots.rotation.y += speed * (0.05 + 0.025 * j) * (1 + boost * 3);
      const a = t * (0.22 + j * 0.065) + 2 * j;
      satellite.position.fromArray(orbit(-a));
      satellite.rotation.y = tail.rotation.y = a;
    });
    pin.visible = located;
    pin.position.copy(target).multiplyScalar(radius(target.x, target.y, target.z) + 0.1);
    pin.quaternion.setFromUnitVectors(temp.set(0, 0, 1), target);
    halos.forEach((h, j) => {
      const u = (t * 0.7 + j * 0.5) % 1;
      h.scale.setScalar(0.7 + u * 2);
      h.material.opacity = 1 - u;
    });
    renderer.render(scene, camera);
    const screen = (v) => {
      v.project(camera);
      return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * canvas.clientHeight) / 2];
    };
    const p = pin.getWorldPosition(temp);
    const visible = located && p.dot(camera.position) > 4.4;
    const center = screen(new V());
    const edge = screen(new V(2, 0, 0).applyQuaternion(camera.quaternion));
    return { pin: visible ? screen(p) : null, center, r: Math.abs(edge[0] - center[0]) };
  }
  return { locate, frame, resize };
}
