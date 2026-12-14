// A mounted layer may own scene objects and event handlers. Its cleanup runs on every exit.
function createLayers(state) {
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
    preferences[key] = typeof saved[key] === 'boolean' ? saved[key] : !['links', 'packets'].includes(key);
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
      const active = definition.modes.includes(state.mode) && preferences[key];
      if (!active) {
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
  function render() {
    const list = $('layerList');
    list.replaceChildren();
    let group = '';
    for (const [key, d] of definitions) {
      if (!d.modes.includes(state.mode)) continue;
      if (group !== d.group) {
        group = d.group;
        const heading = document.createElement('div');
        heading.className = 'layer-heading';
        heading.textContent = group;
        list.append(heading);
      }
      const label = document.createElement('label');
      label.innerHTML = icon(d.icon) + d.title + '<input type="checkbox" role="switch">';
      const input = label.querySelector('input');
      input.checked = preferences[key];
      input.onchange = () => {
        preferences[key] = input.checked;
        save();
        sync();
      };
      list.append(label);
    }
    sync();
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
  const base = ['earth', 'weather'];
  const all = [...base, 'satellite', 'network'];
  for (const [key, title, symbol, group, modes] of [
    ['nodes', 'Country markers', 'waypoints', 'Network', ['network']],
    ['links', 'Schematic links', 'route', 'Network', ['network']],
    ['packets', 'Simulated flow', 'activity', 'Network', ['network']],
    ['objects', 'Satellite markers', 'satellite', 'Tracking', ['satellite']],
    ['coast', 'Coastlines', 'mountain', 'Surface', all],
    ['grid', 'Coordinate grid', 'grid-2x2', 'Surface', all],
    ['pin', 'Location marker', 'map-pin', 'Surface', base],
    ['weather', 'Weather effects', 'cloud-sun', 'Atmosphere', base],
    ['rings', 'Orbital trails', 'orbit', 'Scene effects', base],
    ['flow', 'Simulated flow', 'route', 'Scene effects', base],
    ['stars', 'Star field', 'sparkles', 'Scene effects', all],
  ])
    register(key, { title, icon: symbol, group, modes });
  preferences.quality = ['auto', '0', '1', '2'].includes(saved.quality) ? saved.quality : 'auto';
  preferences.motion = saved.motion === true;
  preferences.rotate = saved.rotate !== false;
  return {
    register,
    render,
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
  const panels = { left: $('layers'), right: $('inspector') };
  let drawer = null;
  function showPanel(side, visible, restore = true) {
    const panel = panels[side],
      opener = side === 'right' && compact.matches ? $('peek') : $(side + 'Open');
    panel.hidden = !visible;
    $(side + 'Open').hidden = visible;
    opener.setAttribute('aria-expanded', String(visible));
    if (compact.matches) {
      drawer = visible ? side : null;
      $('shade').hidden = !visible;
      for (const node of document.querySelectorAll('header,footer,.launch,#tools,#peek,#webgl'))
        node.inert = visible;
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
    } else {
      panel.removeAttribute('role');
      panel.removeAttribute('aria-modal');
    }
    if (restore) (visible ? panel.querySelector('button') : opener).focus();
  }
  function layout() {
    if (drawer) showPanel(drawer, false, false);
    drawer = null;
    $('shade').hidden = true;
    for (const node of document.querySelectorAll('header,footer,.launch,#tools,#peek,#webgl'))
      node.inert = false;
    for (const side in panels) showPanel(side, !compact.matches, false);
  }
  compact.onchange = layout;
  layout();
  for (const side in panels) {
    $(side + 'Open').onclick = () => showPanel(side, true);
    panels[side].querySelector('button').onclick = () => showPanel(side, false);
  }
  $('peek').setAttribute('aria-controls', 'inspector');
  $('peek').onclick = () => showPanel('right', true);
  $('shade').onclick = () => showPanel(drawer, false);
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
    if (drawer) showPanel(drawer, false);
    if (reset) globe?.reset();
    const place = state.selected;
    if (place) globe?.orient(place.lat, place.lon);
    else if (state.weather.place && state.mode === 'earth')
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
      else if (drawer) showPanel(drawer, false);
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
  let extension;
  async function openMode(mode) {
    const session = (extension = { mode });
    const panel = $('other');
    function status(label, source) {
      if (extension !== session) return;
      $('status').textContent = label;
      $('source').textContent = source;
      $('compactTemp').textContent = label;
      document.body.dataset.status = label.toLowerCase();
    }
    function failed(error) {
      if (extension !== session) return;
      console.warn('Layer unavailable', error);
      session.dispose?.();
      extension = null;
      state.selected = null;
      panel.textContent = 'Layer unavailable. Return to Earth or try again later.';
      status('UNAVAILABLE', 'Natural Earth');
    }
    panel.textContent = 'Loading layer…';
    status('LOADING', 'Local assets');
    try {
      const module = await import('./' + mode + '.mjs');
      if (extension !== session) return;
      const map = globe?.overlay();
      session.dispose = () => {
        map?.dispose();
        panel.replaceChildren();
      };
      const layer = await module.mount({
        status,
        active: () => extension === session,
        reload() {
          if (extension !== session) return;
          session.dispose();
          state.selected = null;
          openMode(mode);
        },
        panel,
        map,
        has: layers.has,
        reduced: () => state.reduced,
        selected: () => state.selected,
        select(item) {
          if (extension !== session) return;
          state.selected = item;
          $('compactPlace').textContent = item?.name || mode.toUpperCase();
          if (item) {
            globe?.orient(item.lat, item.lon);
            if (drawer) showPanel(drawer, false);
            else if (!compact.matches) showPanel('right', true, false);
          }
        },
      });
      session.update = (dt, t) => {
        try {
          layer.update(dt, t);
        } catch (error) {
          failed(error);
        }
      };

    } catch (error) {
      failed(error);
    }
  }
  state.updateMode = (dt, t) => extension?.update?.(dt, t);
  const links = [...document.querySelectorAll('nav a')];
  function route(load = true) {
    const active = links.find((a) => a.hash === location.hash) || links[0];
    for (const a of links)
      if (a === active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    const mode = active.hash.slice(1);
    if (state.mode === mode) return;
    $('inspector').scrollTop = 0;
    $('layers').scrollTop = 0;
    closeSearch();
    if (drawer) showPanel(drawer, false);
    if (state.mode) globe?.cancel();
    extension?.dispose?.();
    extension = null;
    state.mode = mode;
    if (!compact.matches && mode === 'weather') showPanel('right', true, false);
    const weather = mode === 'earth' || mode === 'weather';
    state.selected = weather ? state.weather.place : null;
    if (!weather && request) cancelSearch();
    $('location').hidden = !weather;
    $('other').hidden = weather;
    $('weatherExtra').hidden = mode !== 'weather';
    $('contextTitle').textContent = mode === 'earth' ? 'Location' : mode;
    $('layerTitle').textContent = mode + ' layers';
    $('inspector')
      .querySelector('h2 svg use')
      .setAttribute(
        'href',
        'assets/icons.svg#' +
          { earth: 'map-pin', weather: 'cloud-sun', satellite: 'satellite', network: 'waypoints' }[mode],
      );
    if (!weather) {
      $('compactPlace').textContent = active.textContent.trim();
    } else {
      $('compactPlace').textContent = $('locDisp').textContent;
      $('compactTemp').textContent = state.weather.summary || '';
    }
    layers.render();
    renderStatus();
    if (weather && !request && load) refresh();
    if (!weather) openMode(mode);
    if (mode === 'weather' && compact.matches) showPanel('right', true);
  }
  window.addEventListener('hashchange', route);
  document.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    const query = $('cityInput').value.trim();
    if (!query) return;
    closeSearch();
    if (compact.matches && $('openSearch').offsetWidth) $('openSearch').focus();
    if (!['earth', 'weather'].includes(state.mode)) {
      location.hash = 'earth';
      route(false);
    }
    search(query);
  };
  route();
}
