export const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? '';

const AUTH_STORAGE_KEY = 'ourschool-auth';
const GUEST_ID_STORAGE_KEY = 'ourschool-guest-id';
let fallbackGuestId = '';

function createGuestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `guest-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function getOrCreateGuestId() {
  try {
    const existing = localStorage.getItem(GUEST_ID_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const created = fallbackGuestId || createGuestId();
    fallbackGuestId = created;
    localStorage.setItem(GUEST_ID_STORAGE_KEY, created);
    return created;
  } catch {
    if (!fallbackGuestId) {
      fallbackGuestId = createGuestId();
    }
    return fallbackGuestId;
  }
}

export function loadAuthSession() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.role === 'guest') {
      return { role: 'guest' };
    }
    if (
      parsed?.role === 'admin' &&
      typeof parsed?.token === 'string' &&
      parsed.token.length > 0
    ) {
      return {
        role: 'admin',
        username: String(parsed.username ?? ''),
        token: parsed.token,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAuthSession(session) {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getAuthHeaders(auth) {
  const headers = {};
  const guestId = getOrCreateGuestId();
  if (guestId) {
    headers['X-Guest-Id'] = guestId;
  }
  if (auth?.role === 'admin' && auth?.token) {
    headers.Authorization = `Bearer ${auth.token}`;
  }
  return headers;
}
