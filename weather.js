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
