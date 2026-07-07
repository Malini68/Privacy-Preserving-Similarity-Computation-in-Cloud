/**
 * In-memory cache for decrypted SSED / similarity pairs (demo; use Redis in production).
 * Key: sorted user id pair "id1:id2"
 */

const DEFAULT_TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 500;

const store = new Map();

function pairKey(a, b) {
  return [String(a), String(b)].sort().join(":");
}

export function getCachedPair(userA, userB) {
  const k = pairKey(userA, userB);
  const row = store.get(k);
  if (!row) return null;
  if (Date.now() - row.ts > DEFAULT_TTL_MS) {
    store.delete(k);
    return null;
  }
  return row;
}

export function setCachedPair(userA, userB, payload) {
  const k = pairKey(userA, userB);
  if (store.size >= MAX_ENTRIES) {
    const first = store.keys().next().value;
    store.delete(first);
  }
  store.set(k, { ...payload, ts: Date.now() });
}

/** Invalidate any cache line touching this user (e.g. after profile edit). */
export function invalidateUser(userId) {
  const id = String(userId);
  for (const key of [...store.keys()]) {
    if (key.split(":").includes(id)) store.delete(key);
  }
}
