import { read, utc } from './feeds.mjs';

// Representative countries at approximate map centers. No individual probe locations.
const regions = [
  ['Malaysia', 4, 102, 'MY'],
  ['Japan', 36, 138, 'JP'],
  ['India', 22, 79, 'IN'],
  ['Australia', -25, 134, 'AU'],
  ['Türkiye', 39, 35, 'TR'],
  ['Germany', 51, 10, 'DE'],
  ['Kenya', 0, 38, 'KE'],
  ['United States', 39, -99, 'US'],
  ['Brazil', -10, -52, 'BR'],
];
const interval = 15 * 60000;
export function count(data) {
  if (!Number.isSafeInteger(data.count) || data.count < 0) throw Error('Missing count');
  return data.count;
}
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
 <div class="kind">RIPE Atlas · Coverage</div>
 <h3>Connected probes</h3>
 <p>Connected public measurement probes by country. Counts reflect monitoring coverage only.</p>
 <div class="legend"><span>Count available</span><span>Schematic link</span><span>Simulated flow</span></div>
 <label for="region">Country</label>
 <select id="region"><option value="">All countries</option></select>
 <p id="reading"></p><div id="links"></div>
 <p>Nine selected countries · Updated every 15 min<br>Optional links and flow are illustrative.</p>`;
  const nodes = regions.map(([name, lat, lon, code]) => ({ name, lat, lon, code }));
  const select = panel.querySelector('select');
  const links = panel.querySelector('#links');
  for (const [i, node] of nodes.entries()) select.add(new Option(node.name, i));
  const edges = pairs.map(([a, b]) => ({ a: nodes[a], b: nodes[b] }));
  const reading = panel.querySelector('#reading');
  let next = 0, revision = 0;
  function display() {
    const selected = ui.selected();
    const rows = selected ? [selected] : nodes;
    revision++;
    reading.style.whiteSpace = 'pre-line';
    reading.textContent = rows.map(node => {
      const r = node.result;
      const value = !r ? '…' : r.value == null ? 'Unavailable' :
        r.value.toLocaleString('en') + (r.failed ? ' · Stale' : '');
      return node.name + ' · ' + value + (selected && r?.time ? '\nRetrieved ' + utc(r.time) : '');
    }).join('\n');
    const valid = rows.filter(n => n.result?.value != null);
    const status = rows.some(n => !n.result) ? 'LOADING' : !valid.length ? 'UNAVAILABLE'
      : valid.some(n => n.result.failed) ? 'STALE' : valid.length < rows.length ? 'PARTIAL' : 'AVAILABLE';
    ui.status(status, 'RIPE Atlas');
    links.hidden = !ui.has('links');
  }
  async function refresh() {
    next = Infinity;
    for (const node of nodes) {
      if (!ui.active() || document.hidden) break;
      const url = 'https://atlas.ripe.net/api/v2/probes/?status=1&is_public=true&page_size=1&country_code=' + node.code;
      node.result = await read(url, interval, count);
      if (!ui.active()) return;
      display();
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    next = document.hidden ? 0 : Date.now() + interval;
  }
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
    display();
  }
  select.onchange = () => choose(select.value === '' ? null : nodes[Number(select.value)]);
  choose(null);
  function poll() {
    if (Date.now() >= next && !document.hidden) refresh();
    if (links.hidden === ui.has('links')) display();
  }
  if (!map) return { update: poll };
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
  let visible = [];
  map.pick(() => (ui.has('nodes') ? visible : []), choose);
  let last;
  return {
    update(dt, t) {
      poll();
      markers.visible = ui.has('nodes');
      if (last !== revision) {
        last = revision;
        visible = nodes.filter(node => node.result?.value != null);
        map.plot(markers, visible, ui.selected());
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
