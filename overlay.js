// Disposable mode geometry in the Earth's existing coordinate frame.
function overlay(world, camera, renderer, at) {
  const T = THREE;
  const root = new T.Group();
  world.add(root);
  const events = new AbortController();
  function vector(item) {
    return at((item.lat * Math.PI) / 180, (item.lon * Math.PI) / 180).multiplyScalar(
      2.025 + (2 * (item.km || 0)) / 6371,
    );
  }
  function line(vertices, color) {
    const geometry = new T.BufferGeometry().setFromPoints(vertices);
    const material = new T.LineBasicMaterial({ color, transparent: true, opacity: 0.86 });
    const object = new T.Line(geometry, material);
    root.add(object);
    return object;
  }
  function points(count, size) {
    const data = new T.BufferGeometry();
    for (const field of ['position', 'color'])
      data.setAttribute(field, new T.BufferAttribute(new Float32Array(count * 3), 3));
    const object = new T.Points(
      data,
      new T.ShaderMaterial({
        uniforms: { diameter: { value: size } },
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        vertexShader: `uniform float diameter; varying vec3 tint;
     void main(){tint=color; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=diameter;}`,
        fragmentShader: `varying vec3 tint;void main(){
       float r=length(gl_PointCoord-.5);
       if(r>.49)discard;
       gl_FragColor=vec4(tint,r<.28||r>.38?1.:.25);
     }`,
      }),
    );
    object.userData.size = size;
    object.frustumCulled = false;
    root.add(object);
    return object;
  }
  const yellow = new T.Color(0xffeb00),
    white = new T.Color(0xdeeefa);
  function plot(object, items, selected, f = 0) {
    const { position, color } = object.geometry.attributes;
    object.geometry.setDrawRange(0, items.length);
    object.material.uniforms.diameter.value = object.userData.size * renderer.getPixelRatio();
    items.forEach((item, i) => {
      const pos = item.vector || vector(item);
      if (item.next) pos.lerp(vector(item.next), f);
      position.setXYZ(i, pos.x, pos.y, pos.z);
      const tint = selected === item ? yellow : white;
      color.setXYZ(i, tint.r, tint.g, tint.b);
    });
    position.needsUpdate = color.needsUpdate = true;
  }
  function pick(items, select) {
    const canvas = renderer.domElement;
    let down;
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        down = e.isPrimary ? e : null;
      },
      { signal: events.signal },
    );
    canvas.addEventListener(
      'pointerup',
      (e) => {
        if (!down || Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 6) return;
        let nearest,
          distance = 18;
        for (const item of items()) {
          const pos = vector(item).applyMatrix4(world.matrixWorld);
          const ray = new T.Line3(camera.position, pos);
          if (ray.closestPointToPoint(new T.Vector3(), true, new T.Vector3()).length() < 1.99) continue;
          pos.project(camera);
          const d = Math.hypot(
            ((pos.x + 1) * canvas.clientWidth) / 2 - e.clientX,
            ((1 - pos.y) * canvas.clientHeight) / 2 - e.clientY,
          );
          if (d < distance) {
            distance = d;
            nearest = item;
          }
        }
        if (nearest) select(nearest);
      },
      { signal: events.signal },
    );
  }
  return {
    vector,
    points,
    line,
    plot,
    pick,
    dispose() {
      events.abort();
      world.remove(root);
      root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
    },
  };
}
