// Decorative paths from the original regional diagram. No measured weather data.
function createWeatherArcs(world, renderer, at) {
  const T = THREE;
  const root = new T.Group();
  const rad = Math.PI / 180;
  const nodes = [
    [6, 108], [35, 120], [23, 78], [-25, 140], [32, 48],
    [50, 10], [5, 20], [42, -100], [-15, -55],
  ].map(([lat, lon]) => at(lat * rad, lon * rad).multiplyScalar(2.025));
  const pairs = [
    [0, 1], [0, 2], [0, 3], [1, 3], [1, 7], [2, 4], [2, 6],
    [4, 5], [4, 6], [5, 6], [5, 7], [6, 8], [7, 8], [3, 7],
  ];
  const paths = pairs.map(([a, b]) => {
    const vertices = Array.from({ length: 65 }, (_, i) => {
      const u = i / 64;
      return nodes[a].clone().lerp(nodes[b], u).normalize()
        .multiplyScalar(2.025 + 0.35 * Math.sin(Math.PI * u));
    });
    const geometry = new T.BufferGeometry().setFromPoints(vertices);
    const material = new T.LineBasicMaterial({
      color: 0xb2c5d6, transparent: true, opacity: 0.72, depthWrite: false,
    });
    root.add(new T.Line(geometry, material));
    return vertices;
  });

  function dots(positions, size) {
    const geometry = new T.BufferGeometry().setFromPoints(positions);
    const material = new T.ShaderMaterial({
      uniforms: { diameter: { value: size } },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float diameter;
        void main(){
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_PointSize=diameter;
        }`,
      fragmentShader: `void main(){
        float r=length(gl_PointCoord-.5);
        if(r>.49) discard;
        gl_FragColor=vec4(.87,.93,.98,r<.28||r>.38?1.:.25);
      }`,
    });
    const object = new T.Points(geometry, material);
    object.frustumCulled = false;
    root.add(object);
    return object;
  }
  const markers = dots(nodes, 12);
  const pulses = dots(paths.map(path => path[0]), 6);
  const position = pulses.geometry.attributes.position;
  const point = new T.Vector3();
  let previous;
  world.add(root);
  return {
    update(dt, time) {
      const ratio = renderer.getPixelRatio();
      markers.material.uniforms.diameter.value = 12 * ratio;
      pulses.material.uniforms.diameter.value = 6 * ratio;
      if (previous === time) return;
      previous = time;
      paths.forEach((path, i) => {
        const step = ((time * 0.18 + i * 0.37) % 1) * 64;
        const k = Math.floor(step);
        point.copy(path[k]).lerp(path[k + 1], step - k);
        position.setXYZ(i, point.x, point.y, point.z);
      });
      position.needsUpdate = true;
    },
    dispose() {
      world.remove(root);
      for (const child of root.children) {
        child.geometry.dispose();
        child.material.dispose();
      }
    },
  };
}
