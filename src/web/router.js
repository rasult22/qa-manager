import { useState, useEffect, useMemo } from 'preact/hooks';

function parseHash(hash) {
  const h = hash || '#/';
  const qIdx = h.indexOf('?');
  const path = qIdx === -1 ? h : h.substring(0, qIdx);
  const params = {};
  if (qIdx !== -1) {
    const search = h.substring(qIdx + 1);
    for (const part of search.split('&')) {
      const [k, v] = part.split('=');
      if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '');
    }
  }
  return { path, params };
}

export function useRouter() {
  const [hash, setHash] = useState(window.location.hash || '#/');
  useEffect(() => {
    const fn = () => setHash(window.location.hash || '#/');
    window.addEventListener('hashchange', fn);
    return () => window.removeEventListener('hashchange', fn);
  }, []);
  const parsed = useMemo(() => parseHash(hash), [hash]);
  return { route: parsed.path, params: parsed.params, raw: hash };
}

export function navigate(path, params) {
  if (params && Object.keys(params).length > 0) {
    const qs = Object.entries(params)
      .filter(([, v]) => v !== '' && v !== undefined && v !== null)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    window.location.hash = qs ? `${path}?${qs}` : path;
  } else {
    window.location.hash = path;
  }
}

export function goBack() {
  window.history.back();
}
