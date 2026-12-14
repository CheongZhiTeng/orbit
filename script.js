// Start background music independently of weather and WebGL initialization.
const bgMusic = document.getElementById('bg-music');
bgMusic.volume = 0.6;

function startMusic() {
  bgMusic
    .play()
    .then(() => {
      document.removeEventListener('click', startMusic);
      document.removeEventListener('keydown', startMusic);
    })
    .catch((error) => {
      if (error.name !== 'NotAllowedError') console.warn('Music playback failed', error);
    });
}

document.addEventListener('click', startMusic);
document.addEventListener('keydown', startMusic);
startMusic();

const $ = (id) => document.getElementById(id);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const state = {
  wind: 0,
  precip: 0,
  direction: 0,
  kind: 'idle',
  night: false,
  level: innerWidth <= 768 ? 1 : 2,
  reduced: motion.matches,
  color: '#55edff',
  heat: '#96ffe2',
  x: 0,
  y: 0,
  t: 0,
  intro: 0,
  boost: 0,
  busy: false,
};
const themes = {
  sun: ['CLEAR', '#ffd166'],
  partly: ['PARTLY CLOUDY', '#00f0ff'],
  cloud: ['OVERCAST', '#8ca6c0'],
  fog: ['FOG', '#b8c5d6'],
  rain: ['RAIN', '#3388ff'],
  snow: ['SNOW', '#bdefff'],
  storm: ['THUNDERSTORM', '#a855f7'],
  idle: ['UNKNOWN', '#55edff'],
};
function classify(code) {
  if (code === 0) return 'sun';
  if ([1, 2].includes(code)) return 'partly';
  if (code === 3) return 'cloud';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  return 'idle';
}
let globe,
  effects,
  clock,
  request,
  lastQuery = '',
  lastRefresh = 0;
let transition,
  roll,
  bootTime = performance.now();
function skip() {
  $('boot').hidden = true;
  state.intro = 0;
}
try {
  if (!motion.matches && !sessionStorage.getItem('orbit-v10')) {
    $('boot').hidden = false;
    state.intro = 1;
    sessionStorage.setItem('orbit-v10', '1');
  }
} catch {}
$('boot').onclick = skip;
setTimeout(skip, 2500);
function fallback() {
  globe = null;
  document.body.classList.add('fallback');
  $('webgl').hidden = $('fx').hidden = $('tag').hidden = true;
  $('engine').textContent = '[ -- ] STATIC MODE';
  $('particles').textContent = '[ -- ] PARTICLE SYSTEM';
}
try {
  globe = createGlobe($('webgl'), state);
  effects = createEffects(state);
  $('engine').textContent = '[ OK ] RENDERING ENGINE';
  $('particles').textContent = '[ OK ] PARTICLE SYSTEM';
} catch (e) {
  console.warn('Static mode', e);
  fallback();
}
$('webgl').addEventListener('webglcontextlost', fallback);
function resize() {
  if (innerWidth <= 768) state.level = Math.min(1, state.level);
  globe?.resize();
  effects?.resize();
}
window.addEventListener('resize', resize);
const layoutObserver = new ResizeObserver(resize);
for (const id of ['hud', 'readings', 'stage']) layoutObserver.observe($(id));
motion.onchange = () => {
  state.reduced = motion.matches;
  if (state.reduced) {
    state.x = state.y = 0;
    state.busy = false;
    skip();
  }
};
function mix(a, b, f) {
  const n = parseInt(a.slice(1), 16),
    m = parseInt(b.slice(1), 16);
  return (
    '#' +
    [16, 8, 0]
      .map((s) =>
        Math.round(((n >> s) & 255) * (1 - f) + ((m >> s) & 255) * f)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
function animateHUD(now) {
  if (!state.reduced && !$('boot').hidden) state.intro = Math.max(0, 1 - (now - bootTime) / 2000) ** 2;
  if (transition) {
    const f = state.reduced ? 1 : Math.min(1, Math.max(0, (now - transition.start) / 1500));
    for (const key of ['color', 'heat']) {
      state[key] = mix(transition.from[key], transition.to[key], f);
      document.documentElement.style.setProperty(key === 'color' ? '--accent' : '--heat', state[key]);
    }
    if (f === 1) transition = null;
  }
  if (roll) {
    const f = state.reduced ? 1 : Math.min(1, Math.max(0, (now - roll.start) / 500));
    for (const [id, value, from] of roll.rows) {
      $(id).textContent =
        value == null
          ? '--'
          : Math.round(value + (from - value) * (1 - f) ** 3) + (id === 'tempDisp' ? '°' : '');
    }
    if (f === 1) roll = null;
  }
}
let previous = 0,
  slow = 0,
  raf;
function frame(now) {
  if (document.hidden) return;
  const elapsed = previous ? (now - previous) / 1000 : 0,
    dt = Math.min(0.06, elapsed);
  previous = now;
  slow = elapsed > 1 / 30 ? slow + elapsed : 0;
  if (slow >= 3 && state.level > 0) {
    state.level--;
    slow = 0;
  }
  state.boost = state.reduced ? 0 : Math.max(0, state.boost - dt * 0.55);
  const speed = state.reduced ? 0 : dt;
  state.t += speed;
  animateHUD(now);
  if (globe) {
    try {
      effects.frame(state.t, speed, globe.frame(dt, state.t));
    } catch (e) {
      console.warn('Rendering interrupted', e);
      fallback();
    }
  }
  raf = requestAnimationFrame(frame);
}
raf = requestAnimationFrame(frame);
function tick() {
  if (clock && !document.hidden) $('local').textContent = clock.format(new Date());
}
function update(place, current, timezone, aqi, manual) {
  const { lat, lon, name, country } = place;
  const kind = classify(current.weather_code),
    night = current.is_day === 0;
  const changed = state.kind !== kind || state.night !== night;
  const [condition, accent] = themes[kind];
  const temp = current.temperature_2m;
  state.kind = kind;
  state.night = night;
  state.wind = current.wind_speed_10m ?? 0;
  state.direction = current.wind_direction_10m ?? 0;
  state.precip = current.precipitation ?? 0;
  if (manual || changed) state.boost = state.reduced ? 0 : 1;
  transition = {
    start: performance.now(),
    from: { color: state.color, heat: state.heat },
    to: {
      color: night ? (kind === 'sun' ? '#6366f1' : mix(accent, '#6366f1', 0.58)) : accent,
      heat: temp < 10 ? '#6be5ff' : temp < 25 ? '#5effbc' : '#ff855a',
    },
  };
  const values = {
    tempDisp: temp,
    windDisp: state.wind,
    humDisp: current.relative_humidity_2m,
    pressDisp: current.surface_pressure,
    aqiDisp: aqi,
  };
  roll = {
    start: performance.now(),
    rows: Object.entries(values).map(([id, v]) => [id, v, parseFloat($(id).textContent) || 0]),
  };
  $('condDisp').textContent = condition;
  $('locDisp').textContent = [name, country].filter(Boolean).join(', ');
  $('tag').textContent = name;
  $('coords').textContent =
    'LAT ' +
    Math.abs(lat).toFixed(2) +
    '° ' +
    (lat < 0 ? 'S' : 'N') +
    '\nLON ' +
    Math.abs(lon).toFixed(2) +
    '° ' +
    (lon < 0 ? 'W' : 'E');
  clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone || 'UTC',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  tick();
  $('sync').textContent = $('local').textContent.slice(0, 5);
  if (manual || changed) {
    if (manual) globe?.locate(lat, lon);
    $('summary').classList.remove('glitch');
    if (!state.reduced) {
      void $('summary').offsetWidth;
      $('summary').classList.add('glitch');
    }
  }
}
async function json(url, signal, timeout = 9000) {
  const task = new AbortController();
  const stop = () => task.abort();
  if (signal.aborted) stop();
  signal.addEventListener('abort', stop, { once: true });
  const timer = setTimeout(stop, timeout);
  try {
    const response = await fetch(url, { signal: task.signal });
    if (!response.ok) throw Error('HTTP ' + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
  }
}
async function locate(query, signal) {
  const coords = query.match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
  if (coords) {
    const lat = Number(coords[1]),
      lon = Number(coords[2]);
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) throw RangeError();
    const rev = await json(
      'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' +
        lat +
        '&longitude=' +
        lon +
        '&localityLanguage=en',
      signal,
      3500,
    ).catch(() => ({}));
    return {
      lat,
      lon,
      name: rev.city || rev.locality || rev.principalSubdivision || 'GPS POINT',
      country: rev.countryName,
    };
  }
  const geo = await json(
    'https://geocoding-api.open-meteo.com/v1/search?name=' +
      encodeURIComponent(query) +
      '&count=1&language=en&format=json' +
      (query.toLowerCase() === 'johor' ? '&countryCode=MY' : ''),
    signal,
  );
  const hit = geo.results?.[0];
  if (!hit) throw RangeError();
  return { lat: hit.latitude, lon: hit.longitude, name: hit.name, country: hit.country };
}
async function search(query, manual = true) {
  if (!query) return;
  request?.abort();
  const controller = (request = new AbortController()),
    signal = controller.signal;
  state.busy = manual && !state.reduced;
  document.body.classList.add('busy');
  $('status').textContent = 'SYNCING';
  $('status').className = '';
  $('message').textContent = 'Weather uplink';
  if (manual) {
    effects?.pulse();
    if (!state.reduced) state.boost = 1;
  }
  try {
    const place = await locate(query, signal);
    if (signal.aborted) return;
    $('signal').textContent = '[ OK ] LOCATION SIGNAL';
    const params = '?latitude=' + place.lat + '&longitude=' + place.lon;
    const [data, air] = await Promise.all([
      json(
        'https://api.open-meteo.com/v1/forecast' +
          params +
          '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,precipitation,is_day&timezone=auto',
        signal,
      ),
      json(
        'https://air-quality-api.open-meteo.com/v1/air-quality' + params + '&current=us_aqi',
        signal,
        4000,
      ).catch(() => null),
    ]);
    if (signal.aborted) return;
    if (!Number.isFinite(data.current?.temperature_2m)) throw Error('Missing weather');
    update(place, data.current, data.timezone, air?.current?.us_aqi, manual || !lastQuery);
    lastQuery = query;
    $('status').textContent = 'SYSTEM ONLINE';
    $('uplink').textContent = '[ OK ] WEATHER UPLINK';
    $('message').textContent = air?.current?.us_aqi == null ? 'AQI unavailable' : 'Weather uplink';
  } catch (e) {
    if (signal.aborted) return;
    $('status').textContent = e instanceof RangeError ? 'NOT FOUND' : 'OFFLINE';
    $('status').className = 'error';
    $('message').textContent = lastQuery
      ? 'Last known data'
      : e instanceof RangeError
        ? 'Check location'
        : 'Signal loss';
    $('uplink').textContent = '[ -- ] WEATHER UPLINK';
    if (!$('signal').textContent.includes('OK')) $('signal').textContent = '[ -- ] LOCATION SIGNAL';
  } finally {
    if (!signal.aborted) {
      state.busy = false;
      document.body.classList.remove('busy');
      lastRefresh = Date.now();
    }
  }
}
document.querySelector('form').onsubmit = (e) => {
  e.preventDefault();
  search($('cityInput').value.trim());
};
function refresh() {
  if (
    !document.hidden &&
    !document.body.classList.contains('busy') &&
    Date.now() - lastRefresh >= 600000
  )
    search(lastQuery || 'Johor', false);
}
document.addEventListener('visibilitychange', () => {
  cancelAnimationFrame(raf);
  if (!document.hidden) {
    previous = 0;
    raf = requestAnimationFrame(frame);
    tick();
    refresh();
  }
});
setInterval(() => {
  tick();
  refresh();
}, 1000);
search($('cityInput').value);
