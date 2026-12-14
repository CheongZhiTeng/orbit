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
  mode: null,
  selected: null,
  weather: {
    status: 'loading',
    source: 'Open-Meteo',
    coverage: 'Selected point',
    fetchedAt: null,
    epoch: null,
    place: null,
  },
  wind: 0,
  precip: 0,
  direction: 0,
  kind: 'idle',
  night: false,
  level: innerWidth <= 768 ? 1 : 2,
  reduced: motion.matches,
  color: '#ffeb00',
  heat: '#fff782',
  x: 0,
  y: 0,
  t: 0,
  intro: 0,
  boost: 0,
  busy: false,
};
state.layers = createLayers(state);
function preferredLevel() {
  const setting = state.layers.preferences.quality;
  return setting === 'auto' ? (innerWidth <= 768 ? 1 : 2) : Number(setting);
}
state.level = preferredLevel();
const themes = {
  sun: 'CLEAR',
  partly: 'PARTLY CLOUDY',
  cloud: 'OVERCAST',
  fog: 'FOG',
  rain: 'RAIN',
  snow: 'SNOW',
  storm: 'THUNDERSTORM',
  idle: 'UNKNOWN',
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
let roll,
  bootTime = performance.now();
function skip() {
  document.querySelector('main').inert = false;
  $('boot').hidden = true;
  state.intro = 0;
}
try {
  if (!motion.matches && !sessionStorage.getItem('orbit-v12')) {
    $('boot').hidden = false;
    document.querySelector('main').inert = true;
    state.intro = 1;
    sessionStorage.setItem('orbit-v12', '1');
  }
} catch {}
$('boot').onclick = skip;
setTimeout(skip, 3500);
function fallback() {
  globe = null;
  document.body.classList.add('fallback');
  $('webgl').hidden = $('fx').hidden = $('tag').hidden = true;
  $('static').hidden = false;
  for (const btn of document.querySelectorAll('#tools button:not(#clean), #focus')) btn.disabled = true;
  $('engine').textContent = '[ -- ] STATIC MODE';
  $('particles').textContent = '[ -- ] PARTICLE SYSTEM';
}
try {
  globe = createGlobe($('webgl'), state);
  try {
    effects = createEffects(state);
  } catch (error) {
    console.warn('Overlay unavailable', error);
  }
  $('engine').textContent = '[ OK ] RENDERING ENGINE';
  $('particles').textContent = '[ OK ] PARTICLE SYSTEM';
} catch (e) {
  console.warn('Static mode', e);
  fallback();
}
$('webgl').addEventListener('webglcontextlost', fallback);
function resize() {
  state.level = Math.min(preferredLevel(), state.level);
  globe?.resize();
  effects?.resize();
}
window.addEventListener('resize', resize);
const layoutObserver = new ResizeObserver(resize);
for (const id of ['stage']) layoutObserver.observe($(id));
function animateHUD(now) {
  if (!$('boot').hidden) state.intro = Math.max(0, 1 - (now - bootTime) / 3500);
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
  if (slow >= 3 && state.level > 0 && state.layers.preferences.quality === 'auto') {
    state.level--;
    slow = 0;
  }
  state.boost = state.reduced ? 0 : Math.max(0, state.boost - dt * 0.55);
  const speed = state.reduced ? 0 : dt;
  state.t += speed;
  animateHUD(now);
  state.layers.update(speed, state.t);
  state.updateMode?.(speed, state.t);
  if (globe) {
    try {
      const view = globe.frame(dt, state.t);
      if (effects)
        try {
          effects.frame(state.t, speed, view);
        } catch (error) {
          console.warn('Overlay unavailable', error);
          effects = null;
          $('fx').hidden = $('tag').hidden = true;
        }
    } catch (e) {
      console.warn('Rendering interrupted', e);
      fallback();
    }
  }
  raf = requestAnimationFrame(frame);
}
raf = requestAnimationFrame(frame);
function tick() {
  if (!document.hidden) $('utc').textContent = new Date().toISOString().slice(11, 19);
  if (clock && !document.hidden) $('local').textContent = clock.format(new Date());
}
function update(place, current, timezone, aqi, manual) {
  const { lat, lon, name, country } = place;
  const kind = classify(current.weather_code),
    night = current.is_day === 0;
  const changed = state.kind !== kind || state.night !== night;
  const temp = current.temperature_2m;
  state.kind = kind;
  state.night = night;
  state.wind = current.wind_speed_10m ?? 0;
  state.direction = current.wind_direction_10m ?? 0;
  const hasPrecipitation = Number.isFinite(current.precipitation);
  state.precip = hasPrecipitation ? current.precipitation : 0;
  if (manual || changed) state.boost = state.reduced ? 0 : 1;
  // A model weather code can indicate rain even when its precipitation field is zero.
  let condition = themes[kind];
  if (kind === 'rain') condition = state.precip > 0 ? 'MODEL RAIN' : 'RAIN UNCONFIRMED';
  const values = {
    tempDisp: temp,
    windDisp: current.wind_speed_10m,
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
  $('compactPlace').textContent = name;
  state.weather.summary = Math.round(temp) + '°C · ' + condition;
  $('compactTemp').textContent = state.weather.summary;
  const symbols = {
    sun: night ? 'moon' : 'sun',
    partly: 'cloud-sun',
    cloud: 'cloud',
    fog: 'cloud-fog',
    rain: state.precip ? 'cloud-rain' : 'cloud',
    snow: 'cloud-snow',
    storm: 'cloud-lightning',
    idle: 'circle-help',
  };
  $('condition')
    .querySelector('use')
    .setAttribute('href', 'assets/icons.svg#' + symbols[kind]);
  $('direction').textContent = Number.isFinite(current.wind_direction_10m)
    ? 'Wind from ' + current.wind_direction_10m + '°'
    : 'Direction unavailable';
  $('coords').textContent =
    '' +
    Math.abs(lat).toFixed(2) +
    '° ' +
    (lat < 0 ? 'S' : 'N') +
    '   /   ' +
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
  const modelTime = current.time?.split('T')[1]?.slice(0, 5) || '--:--';
  const amount = hasPrecipitation ? current.precipitation + ' mm' : '-- mm';
  $('precip').textContent = amount;
  $('sync').textContent = modelTime + ' · ' + amount;
  $('sync').title =
    'Open-Meteo model time (local): ' +
    (current.time || 'unavailable') +
    '. Precipitation for the model interval.';
  if (manual || changed) {
    if (manual) {
      globe?.locate(lat, lon);
      effects?.pulse();
    }
    $('summary').classList.remove('glitch');
    if (!state.reduced) {
      void $('summary').offsetWidth;
      $('summary').classList.add('glitch');
    }
  }
}
async function search(query, manual = true) {
  if (!query) return;
  request?.abort();
  const info = state.weather;
  info.status = 'loading';
  info.missing = false;
  const controller = (request = new AbortController()),
    signal = controller.signal;
  state.busy = manual && !state.reduced;
  document.body.classList.add('busy');
  renderStatus();
  if (manual) {
    effects?.pulse();
    if (!state.reduced) state.boost = 1;
  }
  try {
    const place = await locate(query, signal);
    if (signal.aborted) return;
    if (
      !Number.isFinite(place.lat) ||
      Math.abs(place.lat) > 90 ||
      !Number.isFinite(place.lon) ||
      Math.abs(place.lon) > 180 ||
      typeof place.name !== 'string' ||
      !place.name
    )
      throw Error('Invalid coordinates');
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
    const aqi = Number.isFinite(air?.current?.us_aqi) ? air.current.us_aqi : null;
    if (data.timezone) {
      try {
        new Intl.DateTimeFormat('en-GB', { timeZone: data.timezone });
      } catch {
        throw Error('Invalid model time zone');
      }
    }
    for (const field of [
      'surface_pressure',
      'wind_speed_10m',
      'relative_humidity_2m',
      'wind_direction_10m',
      'precipitation',
    ]) {
      if (!Number.isFinite(data.current[field])) data.current[field] = null;
    }
    if (
      typeof data.current.time !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(data.current.time)
    )
      data.current.time = null;
    state.selected = { type: 'location', ...place };
    Object.assign(info, {
      status: 'available',
      place: state.selected,
      epoch: data.current.time,
      fetchedAt: Date.now(),
      aqiEpoch: air?.current?.time,
      aqi,
    });
    update(place, data.current, data.timezone, aqi, manual || !lastQuery);
    lastQuery = query;
    $('uplink').textContent = '[ OK ] WEATHER UPLINK';
  } catch (e) {
    if (signal.aborted) return;
    info.status = info.place ? 'stale' : 'unavailable';
    info.missing = e instanceof RangeError;
    $('uplink').textContent = '[ -- ] WEATHER UPLINK';
    if (!$('signal').textContent.includes('OK')) $('signal').textContent = '[ -- ] LOCATION SIGNAL';
  } finally {
    if (!signal.aborted) {
      state.busy = false;
      document.body.classList.remove('busy');
      lastRefresh = Date.now();
      request = null;
      renderStatus();
    }
  }
}
function cancelSearch() {
  request?.abort();
  request = null;
  state.busy = false;
  document.body.classList.remove('busy');
  state.weather.status = state.weather.place ? 'stale' : 'unavailable';
  renderStatus();
}
function renderStatus() {
  const info = state.weather;
  const weather = ['earth', 'weather'].includes(state.mode);
  $('epoch').hidden = !weather || !info.place;
  $('source').textContent = weather ? info.source : 'Natural Earth';
  $('focus').disabled = !globe || !info.place;
  const error = ['stale', 'unavailable'].includes(info.status);
  const labels = {
    loading: 'SYNCING',
    available: 'AVAILABLE',
    stale: info.missing ? 'NOT FOUND' : 'STALE',
    unavailable: info.missing ? 'NOT FOUND' : 'UNAVAILABLE',
  };
  $('status').textContent = weather ? labels[info.status] : 'UNAVAILABLE';
  $('status').className = weather && error ? 'error' : '';
  document.body.dataset.status = weather ? info.status : 'unavailable';
  let message = '';
  if (error)
    message =
      (info.missing ? 'Location not found. ' : 'Weather unavailable. ') +
      (info.place ? 'Showing last known data.' : 'Try another city or coordinates.');
  else if (info.status === 'loading') message = 'Loading weather…';
  else if (info.aqi === null) message = 'AQI unavailable';
  $('message').hidden = !message;
  $('message').textContent = message;
  if (weather && info.place && error) {
    $('compactTemp').textContent = 'Last known';
    if (info.epoch) $('message').textContent = message + ' Model date ' + info.epoch.slice(0, 10) + '.';
  }
  if (!info.place && weather) {
    $('locDisp').textContent = $('compactPlace').textContent = $('cityInput').value;
    $('coords').textContent = error ? 'Location unavailable' : 'Locating…';
    $('compactTemp').textContent = error ? 'Unavailable' : 'Loading…';
  }
}
function refresh() {
  if (
    ['earth', 'weather'].includes(state.mode) &&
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
tick();
setupConsole();
