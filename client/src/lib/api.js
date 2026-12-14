import { useEffect, useState } from 'react';

export async function api(path, { method = 'GET', body, keepalive } = {}) {
  const res = await fetch('/api' + path, {
    method,
    keepalive,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong'), { status: res.status });
  return data;
}

/** Fetch JSON on mount. Returns [data, error]. */
export function useApi(path) {
  const [state, setState] = useState([null, null]);
  useEffect(() => {
    if (!path) return;
    let live = true;
    api(path).then((d) => live && setState([d, null])).catch((e) => live && setState([null, e]));
    return () => { live = false; };
  }, [path]);
  return state;
}

export const rupees = (n) => (n == null ? '' : '₹' + Number(n).toLocaleString('en-IN'));

export function clientId() {
  try {
    let id = localStorage.getItem('jv_client');
    if (!id) {
      id = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now());
      localStorage.setItem('jv_client', id);
    }
    return id;
  } catch {
    return 'anon-' + Math.random().toString(36).slice(2);
  }
}

const pad = (n) => String(n).padStart(2, '0');
export function fmtTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 && h < 24 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${pad(m)} ${ap}`;
}
export function fmtHour(h) {
  const ap = h % 24 >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12} ${ap}`;
}
export function fmtDate(iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', opts);
}
export const initials = (name) => name.split(/\s+/).filter((w) => !/^(acharya|pt\.?|dr\.?)$/i.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
