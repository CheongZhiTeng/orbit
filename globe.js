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
      new T.SphereGeometry(1.99, 96, 72),
      new T.ShaderMaterial({
        uniforms: { tint: { value: color }, warm: { value: heat } },
        vertexShader:
          'varying vec3 n; varying vec3 eye; void main(){vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'uniform vec3 tint,warm; varying vec3 n,eye; void main(){float rim=1.-max(0.,dot(normalize(n),normalize(eye)));gl_FragColor=vec4(vec3(.009)+tint*(.018*rim+.47*pow(rim,6.)),1.);}',
      }),
    ),
  );
  // Packed lon/lat in hundredths of a degree. The final pairs form coastline segments.
  const bytes = Uint8Array.from(atob(atlasData), (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const xyz = new Float32Array((bytes.length / 4) * 3);
  for (let i = 0; i < bytes.length; i += 4) {
    at((view.getInt16(i + 2, true) * rad) / 100, (view.getInt16(i, true) * rad) / 100)
      .multiplyScalar(2)
      .toArray(xyz, (i / 4) * 3);
  }
  const coast = add(
    new T.LineSegments(
      geo(xyz.subarray(35000 * 3)),
      new T.LineBasicMaterial({ color, transparent: true, depthWrite: false }),
    ),
  );
  const uniforms = {
    clock: { value: 0 },
    size: { value: 1 },
    night: { value: 0 },
    reveal: { value: 1 },
  };
  const land = add(
    new T.Points(
      geo(xyz.subarray(0, 35000 * 3)),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms,
        vertexShader: `
      uniform float clock,size,night,reveal;
      varying float intensity;
      void main(){
        float seed=fract(sin(dot(position,vec3(23.3,41.8,15.1)))*1234.5);
        float city=night*step(.975,seed);
        float wave=pow(max(0.,cos(position.y*6.+position.x*4.-clock*1.4)),12.);
        vec4 p=modelViewMatrix*vec4(position,1.);
        float face=dot(normalize(normalMatrix*position),normalize(-p.xyz));
        intensity=smoothstep(-.01,.32,face)*(.67+.14*sin(clock*(.8+seed)+seed*61.)+.24*wave+.4*city)*smoothstep(seed*.58,seed*.58+.42,reveal);
        gl_Position=projectionMatrix*p;
        gl_PointSize=max(1.25,size*(.85+seed*.32+.82*city)*7./(-p.z));
      }`,
        fragmentShader: `
      varying float intensity;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.92,.025,intensity*(1.-smoothstep(.29,.5,r)));
      }`,
      }),
    ),
  );
  const grid = [];
  for (let lat = -75; lat <= 75; lat += 15)
    grid.push(
      line(
        map(97, (i) => at(lat * rad, (tau * i) / 96).toArray()),
        lat === 0 ? 0.32 : 0.13,
      ),
    );
  for (let lon = 0; lon < 180; lon += 15)
    grid.push(
      line(
        map(97, (i) => at((tau * i) / 96, lon * rad).toArray()),
        0.13,
      ),
    );
  for (const meridian of grid) meridian.scale.setScalar(2);
  const hubs = [
    [35.68, 139.69],
    [51.51, -0.13],
    [40.71, -74],
    [-33.87, 151.21],
    [-33.92, 18.42],
    [1.49, 103.74],
    [22.32, 114.17],
    [13.76, 100.5],
  ].map(([lat, lon]) => at(lat * rad, lon * rad));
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
    map(8000, () =>
      new V(rand(), rand(), rand())
        .normalize()
        .multiplyScalar(24 + Math.random() * 21)
        .toArray(),
    ),
    0.048,
    0.68,
    scene,
  );
  stars.material.color.set(0xffffff);
  stars.material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = uniforms.clock;
    shader.vertexShader =
      'uniform float clock; varying float sparkle;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n sparkle=.58+.4*sin(clock*(1.+fract(position.z))+position.x*8.);',
      );
    shader.fragmentShader =
      'varying float sparkle;\n' +
      shader.fragmentShader
        .replace('#include <output_fragment>', 'diffuseColor.a*=sparkle;\n#include <output_fragment>')
        .replace(
          'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
          'gl_FragColor = vec4( outgoingLight, diffuseColor.a*sparkle );',
        );
  };
  const dust = [0, 1, 2].map((j) =>
    points(
      map(1000, () => [rand() * 46, rand() * 30, -6 - j * 4 + rand() * 4]),
      0.022 + j * 0.016,
      0.38 - j * 0.08,
      camera,
    ),
  );
  scene.add(camera);
  const rings = [0, 1, 2].map((j) => {
    const group = add(new T.Group(), scene);
    group.rotation.set(0.21 + j * 0.085, 0.1, [-0.32, 0.46, 0.12][j], 'ZXY');
    const radius = 2.63 + j * 0.36;
    function orbit(a, r = radius) {
      return [Math.cos(a) * r, 0, Math.sin(a) * r];
    }
    const track = line(
      map(161, (i) => orbit((i * tau) / 160)),
      0.25,
      group,
    );
    const dots = points(
      map(2000, () => {
        const p = orbit(Math.random() * tau, radius + rand() * 0.038);
        p[1] = rand() * 0.028;
        return p;
      }),
      0.015,
      0.6,
      group,
    );
    const satellite = add(new T.Group(), group);
    satellite.scale.setScalar(0.66);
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
    spin = 0,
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
    // Align north with camera up even for locations close to the antimeridian.
    end.setFromEuler(new T.Euler(lat * rad, -lon * rad, 0, 'XYZ')).premultiply(camera.quaternion);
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
      w * (w <= 768 ? 0.85 : 0.81),
      Math.max(132, (bottom - top) * (w < 769 ? 1.05 : w < 1050 ? 1.55 : 2.22)),
      h * 1.17,
    );
    camera.fov = (2 * Math.atan((3.35 * h) / (9 * diameter))) / rad;
    camera.aspect = w / h;
    camera.setViewOffset(w, h, 0, h / 2 - centerY, w, h);
    renderer.setPixelRatio(Math.min(devicePixelRatio, [1, 1.5, 2][state.level]));
    renderer.setSize(w, h, false);
    uniforms.size.value = Math.max(1.55, diameter * 0.0027) * renderer.getPixelRatio();
  }
  function quality() {
    level = state.level;
    land.geometry.setDrawRange(0, [7000, 15000, 35000][level]);
    stars.geometry.setDrawRange(0, [1200, 3000, 8000][level]);
    dust.forEach((p) => p.geometry.setDrawRange(0, [133, 400, 1000][level]));
    rings.forEach((r, j) => {
      r.dots.geometry.setDrawRange(0, [300, 800, 2000][level]);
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
  locate(1.49, 103.74);
  world.quaternion.copy(end);
  located = false;
  function frame(dt, t) {
    if (level !== state.level) quality();
    const speed = state.reduced ? 0 : dt;
    uniforms.clock.value = t;
    uniforms.night.value = Number(state.night);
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
      d.position.x = state.x * (i + 1) * 0.18 + Math.sin(t * (0.09 + state.wind * 0.004) + i) * 0.35;
      d.position.y = state.y * (i + 1) * 0.1;
      d.rotation.z = t * 0.002 * (i + 1);
    });
    const boost = state.busy ? 1 : state.boost;
    const intro = state.intro;
    const elapsed = 3.5 * (1 - intro);
    const ramp = (start, duration) => T.MathUtils.clamp((elapsed - start) / duration, 0, 1);
    const build = ramp(1, 1);
    assembly.visible = (elapsed >= 1 && elapsed < 2.25) || state.busy;
    assembly.scale.setScalar(intro ? 1 + 2.6 * (1 - build) : 1.01 + Math.max(0, 1 - state.boost) * 0.14);
    assembly.material.opacity = intro ? 1 - ramp(1.8, 0.45) : 0.44;
    core.visible = build > 0;
    core.scale.setScalar(Math.max(0.001, build));
    for (const m of grid) {
      m.visible = build > 0;
      m.scale.setScalar(2 * build);
      m.material.opacity = build * (0.145 + 0.28 * boost);
    }
    uniforms.reveal.value = ramp(2, 0.6);
    coast.material.opacity = 0.55 * uniforms.reveal.value;
    scan.visible = beam.visible = elapsed >= 2.6;
    beam.material.opacity = 0.17 + 0.6 * boost;
    scan.rotation.y += ((speed * tau) / 10) * (1 + boost * 2);
    scan.material.opacity = 0.035 + boost * 0.16;
    const path = flow.geometry.attributes.position;
    flow.visible = located && elapsed > 3;
    for (let i = 0; i < path.count; i++) {
      const j = Math.floor(i / 28);
      const f = T.MathUtils.clamp(((t * 0.16 + j * 0.38) % 1.8) - (i % 28) * 0.009, 0, 1);
      const height = Math.sin(f * Math.PI);
      temp
        .copy(hubs[j])
        .lerp(target, f)
        .normalize()
        .multiplyScalar(1.94 + height * (0.38 + boost * 0.18));
      path.setXYZ(i, temp.x, temp.y, temp.z);
    }
    path.needsUpdate = true;
    flow.frustumCulled = false;
    spin += speed * (1 + boost * 3 + (drag ? 0.6 : 0));
    rings.forEach(({ group, dots, satellite, tail, orbit }, j) => {
      const entry = ramp(2.6 + j * 0.14, 0.22);
      group.visible = entry > 0;
      group.scale.setScalar(0.68 + 0.32 * entry);
      dots.material.opacity = 0.46 + 0.3 * boost + (drag ? 0.16 : 0);
      dots.rotation.y += speed * (0.05 + 0.025 * j) * (1 + boost * 3) * (j === 1 ? -1 : 1);
      const a = spin * (0.22 + j * 0.065) + 2 * j;
      satellite.position.fromArray(orbit(-a));
      satellite.rotation.y = tail.rotation.y = a;
    });
    pin.visible = located && elapsed > 3.1;
    pin.position.copy(target).multiplyScalar(2.025);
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
