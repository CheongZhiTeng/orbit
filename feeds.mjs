// Keep only parsed public data in memory. Coalesce mode changes and back off after errors.
const cache = new Map();
export async function read(url, ttl, parse) {
  const previous = cache.get(url);
  if (previous?.pending) return previous.pending;
  if (previous?.retry > Date.now()) return previous;
  const entry = { ...previous };
  cache.set(url, entry);
  entry.pending = (async () => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10000), credentials: 'omit' });
      if (!response.ok) throw Error('HTTP ' + response.status);
      entry.value = parse(await response.json());
      entry.time = Date.now();
      entry.retry = entry.time + ttl;
      entry.failed = false;
    } catch {
      entry.failed = true;
      entry.retry = Date.now() + ttl;
    }
    delete entry.pending;
    return entry;
  })();
  return entry.pending;
}
export const utc = ms => new Date(ms).toISOString().slice(0,19).replace('T',' ') + ' UTC';
