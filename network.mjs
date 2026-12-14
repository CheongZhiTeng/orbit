// Original teaching diagram. Anchors are rounded regional centroids.
// Edges are illustrative pairings, with no physical route or traffic data.
const regions = [
  ['Southeast Asia', 6, 108],
  ['East Asia', 35, 120],
  ['South Asia', 23, 78],
  ['Oceania', -25, 140],
  ['West Asia', 32, 48],
  ['Europe', 50, 10],
  ['Africa', 5, 20],
  ['North America', 42, -100],
  ['South America', -15, -55],
];
const pairs = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 3],
  [1, 7],
  [2, 4],
  [2, 6],
  [4, 5],
  [4, 6],
  [5, 6],
  [5, 7],
  [6, 8],
  [7, 8],
  [3, 7],
];
export function mount(ui) {
  const { map, panel } = ui;
  panel.innerHTML = `
 <div class="kind">Schematic · Demo</div>
 <h3>Regional connectivity</h3>
 <p>Explore illustrative links between regions. Lines show example pairings only.</p>
 <div class="legend"><span>Region</span><span>Example link</span><span>Simulated flow</span></div>
 <label for="region">Region</label>
 <select id="region"><option value="">All regions</option></select>
 <div id="links"></div>
 <p>ORBIT diagram · Dec 2026<br>Global examples · No measurements</p>`;
  const nodes = regions.map(([name, lat, lon]) => ({ name, lat, lon }));
  const select = panel.querySelector('select');
  const links = panel.querySelector('#links');
  for (const [i, node] of nodes.entries()) select.add(new Option(node.name, i));
  const edges = pairs.map(([a, b]) => ({ a: nodes[a], b: nodes[b] }));
  function choose(node) {
    select.value = node ? String(nodes.indexOf(node)) : '';
    links.replaceChildren();
    for (const edge of edges) {
      const active = node === edge.a || node === edge.b;
      if (edge.line) {
        edge.line.material.color.set(active ? 0xffeb00 : 0xb2c5d6);
        edge.line.material.opacity = active ? 1 : node ? 0.44 : 0.72;
      }
      if (active) {
        const neighbor = node === edge.a ? edge.b : edge.a;
        const button = document.createElement('button');
        button.textContent = '↔  ' + neighbor.name;
        button.onclick = () => choose(neighbor);
        links.append(button);
      }
    }
    ui.select(node);
  }
  select.onchange = () => choose(select.value === '' ? null : nodes[Number(select.value)]);
  if (!map) return { update() {} };
  const markers = map.points(nodes.length, 14);
  const packets = map.points(edges.length, 6);
  for (const node of nodes) node.vector = map.vector(node);
  const flows = edges.map((edge) => {
    const vertices = Array.from({ length: 65 }, (_, i) => {
      const u = i / 64;
      return edge.a.vector
        .clone()
        .lerp(edge.b.vector, u)
        .normalize()
        .multiplyScalar(2.025 + 0.35 * Math.sin(Math.PI * u));
    });
    edge.line = map.line(vertices, 0xb2c5d6);
    edge.vertices = vertices;
    return { vector: vertices[0].clone() };
  });
  map.pick(() => (ui.has('nodes') ? nodes : []), choose);
  choose(null);
  let last;
  return {
    update(dt, t) {
      markers.visible = ui.has('nodes');
      if (last !== ui.selected()) {
        last = ui.selected();
        map.plot(markers, nodes, last);
      }
      packets.visible = ui.has('packets') && ui.has('links');
      edges.forEach((edge, i) => {
        edge.line.visible = ui.has('links');
        if (!packets.visible) return;
        const pos = ((t * 0.18 + i * 0.37) % 1) * 64;
        const k = Math.floor(pos);
        flows[i].vector.copy(edge.vertices[k]).lerp(edge.vertices[k + 1], pos - k);
      });
      if (packets.visible) map.plot(packets, flows, null);
    },
  };
}
