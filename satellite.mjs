import { read, utc } from './feeds.mjs';
import * as sgp from './assets/lib/satellite.mjs';
const catalog = [
  [25544, 'ISS', 'Research station'],
  [20580, 'Hubble', 'Telescope'],
  [25994, 'Terra', 'Earth observation'],
  [27424, 'Aqua', 'Earth observation'],
];
const hour = 3600000;
export function parseTLE(data, id) {
  const { line1, line2 } = data;
  if (!line1?.startsWith('1 ' + id + ' ') && !line1?.startsWith('1 ' + id + 'U'))
    throw Error('Wrong satellite');
  if (!line2?.startsWith('2 ' + id + ' ')) throw Error('Invalid TLE');
  for (const line of [line1, line2]) {
    const sum = [...line.slice(0,68)].reduce((n,c) => n + (c === '-' ? 1 : Number(c) || 0), 0);
    if (String(sum % 10) !== line[68]) throw Error('Checksum');
  }
  const record = sgp.twoline2satrec(line1, line2);
  const epoch = Math.round((record.jdsatepoch - 2440587.5) * 86400000);
  const period = 120 * Math.PI / record.no;
  if (!Number.isFinite(epoch) || !(period > 4500 && period < 7500)) throw Error('Invalid orbit');
  return { record, epoch, period };
}
export function position(record, seconds) {
  const date = new Date(seconds * 1000);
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

async function load([id, name, category]) {
  const result = await read('https://tle.ivanstanojevic.me/api/tle/' + id, 6 * hour, data => parseTLE(data,id));
  if (!result.value) return null;
  const age = Date.now() - result.value.epoch;
  if (age > 7 * 24 * hour || age < -hour) return null;
  try {
    return { name, category, ...result.value, fetched: result.time, stale: result.failed || age > 48 * hour,
      ...position(result.value.record, Date.now()/1000) };
  } catch { return null; }
}
export async function mount(ui) {
  ui.status('LOADING', 'TLE API');
  const list = (await Promise.all(catalog.map(load))).filter(Boolean);
  if (!ui.active()) return;
  const refreshAt = Date.now() + 6 * hour;
  if (!list.length) {
    ui.status('UNAVAILABLE', 'TLE API');
    ui.panel.textContent = 'No recent orbital elements available. Try again later.';
    return { update() { if (Date.now() >= refreshAt) ui.reload(); } };
  }
  const source = 'TLE API · SGP4';
  const label = list.some(item => item.stale) ? 'STALE' : 'ESTIMATED';
  ui.status(label, source);
  const map = ui.map;
  const panel = ui.panel;
  panel.innerHTML = `
 <div class="kind">SGP4 · Propagated</div>
 <h3>Civilian satellites</h3>
 <p>TLE API via CelesTrak · ${list.length}/4 available<br>Position at <time id="sampleTime"></time></p>
 <input id="satFilter" placeholder="Find satellite" aria-label="Find satellite" type="search">
 <select id="category" aria-label="Satellite category"><option value="">All categories</option></select>
 <div id="catalog"></div>
 <div id="profile" hidden><div class="kind">Estimated altitude</div><strong id="altitude"></strong>
 <p id="details"></p><label>Show orbit<input type="checkbox" id="showPath"></label>
 <button id="clear">Clear selection</button></div>

 <button id="pause">Pause tracking</button>`;
  const el = (id) => panel.querySelector('#' + id);
  for (const type of new Set(list.map((item) => item.category)))
    el('category').add(new Option(type, type));
  let seconds = Date.now()/1000,
    step = -1,
    paused = false,
    filtered = list,
    path;
  const markers = map?.points(list.length, 11);
  function select(item) {
    ui.select(item);
    if (item) el('details').textContent = (item.stale ? 'Stale · ' : '') + 'Epoch ' + utc(item.epoch) + ' · Retrieved ' + utc(item.fetched);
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
    ui.status(paused || pause.disabled ? 'PAUSED' : label, source);
    pause.textContent = pause.disabled
      ? 'Paused · Reduced motion'
      : paused ? 'Resume tracking' : 'Pause tracking';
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
      if (Date.now() >= refreshAt && !document.hidden) {
        if (ui.active()) ui.reload();
        return;
      }
      if (!paused && !pause.disabled) seconds = Date.now()/1000;
      // Sample one second apart. Interpolate projected 3D vectors, including across ±180°.
      const second = Math.floor(seconds);
      const selected = ui.selected();
      if (second !== step) {
        step = second;
        el('sampleTime').textContent = utc(step * 1000);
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
