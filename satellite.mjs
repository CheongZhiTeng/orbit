// Original classroom examples. The phases and planes are invented, not tracking data.
import * as sgp from './assets/lib/satellite.mjs';
export const epoch = '2026-01-01T00:00:00Z';
const origin = Date.parse(epoch);
const examples = [
  ['ISS', 'Research station', 51.64, 15.49, 160, 12],
  ['Hubble', 'Telescope', 28.47, 15.16, 128, 70],
  ['Terra', 'Earth observation', 98.2, 14.57, 224, 42],
  ['Aqua', 'Earth observation', 98.2, 14.57, 65, 123],
];
export function position(record, seconds) {
  const date = new Date(origin + seconds * 1000);
  const vector = sgp.propagate(record, date).position;
  if (!vector) throw Error('Propagation failed');
  const geo = sgp.eciToGeodetic(vector, sgp.gstime(date));
  const point = {
    lat: sgp.degreesLat(geo.latitude),
    lon: sgp.degreesLong(geo.longitude),
    km: geo.height,
  };
  if (!Object.values(point).every(Number.isFinite) || point.km < 0)
    throw Error('Invalid orbital position');
  return point;
}
export function samples() {
  return examples.map(([name, category, inclination, motion, node, phase], i) => {
    const record = sgp.json2satrec({
      NORAD_CAT_ID: i + 1,
      EPOCH: epoch,
      MEAN_MOTION: motion,
      MEAN_MOTION_DOT: 0,
      MEAN_MOTION_DDOT: 0,
      BSTAR: 0,
      INCLINATION: inclination,
      RA_OF_ASC_NODE: node,
      ECCENTRICITY: 0.0005,
      ARG_OF_PERICENTER: 0,
      MEAN_ANOMALY: phase,
    });
    return { name, category, record, period: 86400 / motion, ...position(record, 0) };
  });
}
export function mount(ui) {
  const list = samples();
  const map = ui.map;
  const panel = ui.panel;
  panel.innerHTML = `
 <div class="kind">SGP4 · Simulation</div>
 <h3>Civilian satellites</h3>
 <p>Synthetic elements · 01 Jan 2026<br>Epoch 00:00 UTC · <time id="sampleTime"></time></p>
 <input id="satFilter" placeholder="Find satellite" aria-label="Find satellite" type="search">
 <select id="category" aria-label="Satellite category"><option value="">All categories</option></select>
 <div id="catalog"></div>
 <div id="profile" hidden><div class="kind">Estimated altitude</div><strong id="altitude"></strong>
 <label>Show orbit<input type="checkbox" id="showPath"></label>
 <button id="clear">Clear selection</button></div>

 <button id="pause">Pause simulation</button>`;
  const el = (id) => panel.querySelector('#' + id);
  for (const type of new Set(list.map((item) => item.category)))
    el('category').add(new Option(type, type));
  let seconds = 0,
    step = -1,
    paused = false,
    filtered = list,
    path;
  const markers = map?.points(list.length, 11);
  function select(item) {
    ui.select(item);
    el('profile').hidden = !item;
    el('showPath').checked = false;
    step = -1;
    for (const button of el('catalog').querySelectorAll('button'))
      button.setAttribute('aria-pressed', String(item?.name === button.textContent));
  }
  function filter() {
    const text = el('satFilter').value.trim().toLowerCase();
    filtered = list.filter(
      (item) =>
        (!el('category').value || el('category').value === item.category) &&
        item.name.toLowerCase().includes(text),
    );
    const catalog = el('catalog');
    catalog.replaceChildren();
    if (!filtered.length) catalog.textContent = 'No matching satellites';
    for (const item of filtered) {
      const button = document.createElement('button');
      button.textContent = item.name;
      button.dataset.category = item.category;
      button.onclick = () => select(item);
      catalog.append(button);
    }
    select(null);
  }
  el('category').onchange = el('satFilter').oninput = filter;
  el('clear').onclick = () => select(null);
  const pause = el('pause');
  function showPauseState() {
    pause.disabled = ui.reduced();
    pause.textContent = pause.disabled
      ? 'Paused · Reduced motion'
      : paused ? 'Resume simulation' : 'Pause simulation';
  }
  showPauseState();
  pause.onclick = () => {
    paused = !paused;
    showPauseState();
  };
  el('showPath').onchange = () => {
    step = -1;
  };
  filter();
  const enabled = () => ui.has('objects');
  map?.pick(() => (enabled() ? filtered : []), select);
  return {
    update(dt) {
      if (pause.disabled !== ui.reduced()) showPauseState();
      if (!paused && !pause.disabled) seconds = (seconds + dt) % 86400;
      // Sample one second apart. Interpolate projected 3D vectors, including across ±180°.
      const second = Math.floor(seconds);
      const selected = ui.selected();
      if (second !== step) {
        step = second;
        el('sampleTime').textContent = new Date(origin + step * 1000).toISOString().slice(11, 19);
        for (const item of filtered) {
          Object.assign(item, position(item.record, step));
          item.next = position(item.record, step + 1);
        }
        if (selected)
          el('altitude').textContent = Math.round(selected.km) + ' km · ' + selected.category;
        if (map && selected && el('showPath').checked) {
          const track = Array.from({ length: 121 }, (_, i) =>
            map.vector(position(selected.record, step + (selected.period * i) / 120)),
          );
          if (!path) path = map.line(track, 0xffeb00);
          else path.geometry.attributes.position.copyVector3sArray(track);
          path.geometry.attributes.position.needsUpdate = true;
        }
      }
      if (!map) return;
      markers.visible = enabled();
      if (path) path.visible = enabled() && !!selected && el('showPath').checked;
      map.plot(markers, filtered, selected, seconds - second);
    },
  };
}
