/* Tape Diary · album metadata lookup for static pages, including file://.
 * Call on submit. Pass an AbortSignal when the dialog may close or change.
 * The returned URL points to the source record. Cover URLs can return 404.
 */
(() => {
  'use strict';

  const cache = new Map();
  const noMatches = Symbol('no matches');
  const groupId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  const text = value => typeof value === 'string' ? value.trim() : '';
  const yearOf = date => String(date ?? '').match(/^\d{4}/)?.[0] || '';

  function wait(ms, signal) {
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const cancel = () => {
        clearTimeout(timer);
        reject(signal.reason);
      };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', cancel);
        resolve();
      }, ms);
      signal.addEventListener('abort', cancel, { once: true });
    });
  }

  // Enforce per-provider spacing, even after a cancelled request.
  function reader(interval) {
    let next = 0;
    return async (url, signal) => {
      while (performance.now() < next) await wait(next - performance.now(), signal);
      signal.throwIfAborted();
      next = performance.now() + interval;
      const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'origin' });
      if (response.status === 429 || response.status === 503) {
        next = performance.now() + Math.max(5, Number(response.headers.get('Retry-After')) || 0) * 1000;
      }
      if (!response.ok) throw new Error(url.hostname + ' HTTP ' + response.status);
      return response.json();
    };
  }

  const readBrainz = reader(1100);
  const readAudioDB = reader(2100);

  async function musicBrainz(query, signal) {
    // https://musicbrainz.org/doc/MusicBrainz_API/Search/ReleaseGroupSearch
    // Browser controls User-Agent. Include the app identifier in the query.
    const url = new URL('https://musicbrainz.org/ws/2/release-group');
    const phrase = '"' + query.replace(/["\\]/g, '\\$&') + '"';
    url.searchParams.set('query', 'artist:' + phrase + ' OR releasegroup:' + phrase + ' OR alias:' + phrase);
    url.searchParams.set('fmt', 'json');
    url.searchParams.set('limit', '16');
    url.searchParams.set('client', 'TapeDiary-0.1');
    const groups = (await readBrainz(url, signal))['release-groups'];
    if (!Array.isArray(groups)) throw new Error('Unexpected MusicBrainz response');
    // Prefer exact titles and studio albums when several editions match.
    const rank = item => (text(item.title).toLowerCase() === query.toLowerCase() ? 4 : 0)
      + (item['primary-type'] === 'Album' ? 2 : 0)
      + (!item['secondary-types']?.length ? 1 : 0);
    return groups
      .filter(item => groupId.test(item?.id) && text(item.title) && Array.isArray(item['artist-credit']))
      .sort((a, b) => rank(b) - rank(a))
      .map(item => ({
        artist: item['artist-credit'].map(c => (text(c.name) || text(c.artist?.name)) + (c.joinphrase || '')).join('').trim(),
        title: text(item.title),
        year: yearOf(item['first-release-date']),
        cover: 'https://coverartarchive.org/release-group/' + item.id + '/front-500',
        url: 'https://musicbrainz.org/release-group/' + item.id,
        source: 'MusicBrainz'
      }))
      .filter(item => item.artist).slice(0, 8);
  }

  async function audioDB(query, signal) {
    // TheAudioDB's public development endpoint accepts an artist name.
    // https://www.theaudiodb.com/free_music_api
    const url = new URL('https://www.theaudiodb.com/api/v1/json/123/searchalbum.php');
    url.searchParams.set('s', query);
    const { album } = await readAudioDB(url, signal);
    if (!Array.isArray(album)) return [];
    return album.filter(item => /^\d+$/.test(item?.idAlbum) && text(item.strAlbum) && text(item.strArtist))
      .map(item => ({
        artist: text(item.strArtist),
        title: text(item.strAlbum),
        year: yearOf(item.intYearReleased),
        cover: /^https:\/\/(?:[a-z0-9-]+\.)*theaudiodb\.com\/images\//i.test(item.strAlbumThumb)
          ? item.strAlbumThumb : '',
        url: 'https://www.theaudiodb.com/album/' + item.idAlbum,
        source: 'TheAudioDB'
      })).slice(0, 8);
  }

  async function search(input, signal) {
    signal?.throwIfAborted();
    const query = text(input).normalize('NFKC').replace(/\s+/g, ' ').slice(0, 150);
    if (!query) return [];
    const key = query.toLowerCase();
    if (cache.has(key)) return cache.get(key).map(item => ({ ...item }));

    const controller = new AbortController();
    const cancel = () => controller.abort(signal.reason);
    signal?.addEventListener('abort', cancel, { once: true });
    const timeout = setTimeout(() => controller.abort(new Error('专辑搜索超时，请稍后再试。')), 21000);
    const current = controller.signal;
    async function results(provider, delay = 0) {
      if (delay) await wait(delay, current);
      const items = await provider(query, current);
      if (!items.length) throw noMatches;
      return items;
    }
    try {
      const items = await Promise.any([results(musicBrainz), results(audioDB, 2600)]);
      current.throwIfAborted();
      if (cache.size >= 30) cache.delete(cache.keys().next().value);
      cache.set(key, items);
      return items.map(item => ({ ...item }));
    } catch (error) {
      current.throwIfAborted();
      if (error.errors?.[0] === noMatches) return [];
      throw new Error('暂时连不上专辑库，可以先手动填写。');
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', cancel);
      controller.abort();
    }
  }

  window.TapeAlbums = Object.freeze({ search });
})();

