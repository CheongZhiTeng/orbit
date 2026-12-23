// Preserve visibility preferences saved by earlier versions.
function createLayers() {
  const mounted = new Map();
  const definitions = new Map();
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem('orbit-display') || '{}') || {};
  } catch {}
  const preferences = {};
  function save() {
    try {
      localStorage.setItem('orbit-display', JSON.stringify(preferences));
    } catch {}
  }
  function register(key, definition) {
    definitions.set(key, definition);
    preferences[key] = typeof saved[key] === 'boolean' ? saved[key] : true;
  }
  function remove(key) {
    const layer = mounted.get(key);
    mounted.delete(key);
    try {
      layer?.dispose?.();
    } catch (error) {
      console.warn(key, error);
    }
  }
  function sync() {
    for (const [key, definition] of definitions) {
      if (!preferences[key]) {
        remove(key);
        continue;
      }
      if (!mounted.has(key))
        try {
          mounted.set(key, definition.mount?.() || {});
        } catch (error) {
          console.warn(key, error);
        }
    }
  }
  function update(dt, t) {
    for (const [key, layer] of mounted) {
      try {
        layer.update?.(dt, t);
      } catch (error) {
        remove(key);
        console.warn(key, error);
      }
    }
  }
  for (const key of ['coast', 'grid', 'pin', 'weather', 'rings', 'flow', 'stars'])
    register(key, {});
  register('arcs', { mount: () => globe?.weatherArcs() });
  preferences.quality = ['auto', '0', '1', '2'].includes(saved.quality) ? saved.quality : 'auto';
  preferences.motion = saved.motion === true;
  preferences.rotate = saved.rotate !== false;
  return {
    sync,
    update,
    has: (key) => mounted.has(key),
    preferences,
    save,
    dispose: () => Array.from(mounted.keys()).forEach(remove),
  };
}
function icon(name) {
  return '<svg aria-hidden="true"><use href="assets/icons.svg#' + name + '"/></svg>';
}
function setupConsole() {
  const layers = state.layers,
    prefs = layers.preferences;
  const compact = matchMedia('(max-width:1040px),(max-height:590px)');
  const header = document.querySelector('header');
  const panel = $('inspector');
  const launch = $('rightOpen');
  const peek = $('peek');
  const shade = $('shade');
  function showPanel(visible, restore = true) {
    const opener = compact.matches ? peek : launch;
    panel.hidden = !visible;
    launch.hidden = visible;
    opener.setAttribute('aria-expanded', String(visible));
    shade.hidden = !compact.matches || !visible;
    for (const node of document.querySelectorAll('header,footer,.launch,#tools,#peek,#webgl'))
      node.inert = !shade.hidden;
    if (compact.matches) {
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
    } else {
      panel.removeAttribute('role');
      panel.removeAttribute('aria-modal');
    }
    if (restore) (visible ? panel.querySelector('button') : opener).focus();
  }
  function layout() {
    showPanel(!compact.matches, false);
  }
  compact.onchange = layout;
  layout();
  peek.setAttribute('aria-controls', 'inspector');
  peek.onclick = launch.onclick = () => showPanel(true);
  shade.onclick = panel.querySelector('button').onclick = () => showPanel(false);
  $('preferences').onclick = () => $('settings').showModal();
  $('done').onclick = () => $('settings').close();
  $('settings').onclick = (e) => {
    if (e.target !== $('settings')) return;
    const box = e.target.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      e.target.close();
  };
  $('volume').oninput = (e) => (bgMusic.volume = Number(e.target.value));
  $('quality').value = prefs.quality;
  $('quality').onchange = (e) => {
    prefs.quality = e.target.value;
    layers.save();
    state.level = preferredLevel();
  };
  function applyMotion() {
    state.reduced = motion.matches || prefs.motion;
    $('motion').checked = state.reduced;
    $('motion').disabled = motion.matches;
    document.body.classList.toggle('low-motion', state.reduced);
    $('rotate').disabled = state.reduced || !globe;
    $('rotate').setAttribute('aria-pressed', String(!state.reduced && prefs.rotate));
    if (state.reduced) {
      state.x = state.y = 0;
      state.busy = false;
      skip();
    }
  }
  motion.onchange = applyMotion;
  $('motion').onchange = (e) => {
    prefs.motion = e.target.checked;
    layers.save();
    applyMotion();
  };
  $('rotate').onclick = () => {
    prefs.rotate = !prefs.rotate;
    layers.save();
    applyMotion();
  };
  applyMotion();
  function closeSearch() {
    header.classList.remove('searching');
  }
  $('openSearch').onclick = () => {
    header.classList.add('searching');
    $('cityInput').select();
    $('cityInput').focus();
  };
  $('closeSearch').onclick = () => {
    closeSearch();
    $('openSearch').focus();
  };
  $('cityInput').addEventListener('focus', (e) => e.target.select());
  function clean() {
    const enabled = document.body.classList.toggle('clean');
    $('clean').setAttribute('aria-pressed', String(enabled));
    $('clean').innerHTML = icon(enabled ? 'shrink' : 'expand');
    $('clean').title = enabled ? 'Exit clean view' : 'Clean view';
    closeSearch();
  }
  $('clean').onclick = clean;
  $('plus').onclick = () => globe?.zoom(0.84);
  $('minus').onclick = () => globe?.zoom(1.19);
  function focus(reset) {
    if (!shade.hidden) showPanel(false);
    if (reset) globe?.reset();
    const place = state.selected;
    if (place) globe?.orient(place.lat, place.lon);
    else if (state.weather.place)
      globe?.locate(state.weather.place.lat, state.weather.place.lon);
  }
  $('reset').onclick = () => focus(true);
  $('focus').onclick = () => focus(false);
  for (const b of document.querySelectorAll('button[aria-label]'))
    b.title = b.getAttribute('aria-label');
  document.addEventListener('keydown', (e) => {
    if ($('settings').open) return;
    if (e.key === 'Escape') {
      if (!$('boot').hidden) skip();
      else if (!shade.hidden) showPanel(false);
      else if (header.classList.contains('searching')) $('closeSearch').click();
      else if (document.body.classList.contains('clean')) clean();
      else if (document.activeElement.closest('.panel'))
        document.activeElement.closest('.panel').querySelector('button').click();
      else {
        globe?.cancel();
        if (request) cancelSearch();
      }
    }
    if (e.target === $('webgl') && globe) globe.key(e);
  });
  document.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    const query = $('cityInput').value.trim();
    if (!query) return;
    closeSearch();
    if (compact.matches && $('openSearch').offsetWidth) $('openSearch').focus();
    search(query);
  };
  layers.sync();
  renderStatus();
  refresh();
}
