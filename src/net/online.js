function defaultServerUrl() {
  const { protocol, hostname, port, origin } = window.location;
  if (port && port !== '8787') return `${protocol}//${hostname}:8787`;
  return origin;
}

function isLocalServerUrl(value) {
  try {
    const url = new URL(value);
    return ['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

const DEFAULT_SERVER = defaultServerUrl();
const STORAGE_KEY = 'coliseo.online.server';
const STORED_SERVER = localStorage.getItem(STORAGE_KEY);

let serverUrl = STORED_SERVER || DEFAULT_SERVER;
if (DEFAULT_SERVER === window.location.origin && isLocalServerUrl(STORED_SERVER)) {
  serverUrl = DEFAULT_SERVER;
}

export function getOnlineServerUrl() {
  return serverUrl;
}

export function setOnlineServerUrl(value) {
  const clean = String(value || '').trim().replace(/\/+$/, '');
  serverUrl = clean || DEFAULT_SERVER;
  localStorage.setItem(STORAGE_KEY, serverUrl);
}

async function request(path, options = {}) {
  const res = await fetch(`${serverUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({ ok: false, error: 'bad-response' }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export function createRoom({ name, trainerId }) {
  return request('/api/rooms', {
    method: 'POST',
    body: JSON.stringify({ name, trainerId }),
  });
}

export function joinRoom({ code, name, trainerId }) {
  return request(`/api/rooms/${encodeURIComponent(String(code).toUpperCase())}/join`, {
    method: 'POST',
    body: JSON.stringify({ name, trainerId }),
  });
}

export function previewRoom({ code }) {
  return request(`/api/rooms/${encodeURIComponent(String(code).toUpperCase())}/preview`);
}

export function startRoom({ code, token }) {
  return request(`/api/rooms/${encodeURIComponent(code)}/start`, {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export function getRoom({ code, token }) {
  return request(`/api/rooms/${encodeURIComponent(String(code).toUpperCase())}?token=${encodeURIComponent(token)}`);
}

export function chooseStarter({ code, token, packId }) {
  return request(`/api/rooms/${encodeURIComponent(code)}/starter`, {
    method: 'POST',
    body: JSON.stringify({ token, packId }),
  });
}

export function sendSnapshot({ code, token, snapshot }) {
  return request(`/api/rooms/${encodeURIComponent(code)}/snapshot`, {
    method: 'POST',
    body: JSON.stringify({ token, snapshot }),
  });
}

export function readyPlayer({ code, token, snapshot }) {
  return request(`/api/rooms/${encodeURIComponent(code)}/ready`, {
    method: 'POST',
    body: JSON.stringify({ token, snapshot }),
  });
}

export function battleSeen({ code, token }) {
  return request(`/api/rooms/${encodeURIComponent(code)}/battle-seen`, {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export function nextRound({ code, token }) {
  return request(`/api/rooms/${encodeURIComponent(code)}/next`, {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}
