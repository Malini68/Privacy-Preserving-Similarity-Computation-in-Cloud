/**
 * Canonical order of interest dimensions — must match frontend.
 * Binary vector index: 0 = Cricket … 4 = Dance.
 */
export const INTEREST_ORDER = ["cricket", "music", "coding", "movies", "dance"];

export const INTEREST_LABELS = {
  cricket: "Cricket",
  music: "Music",
  coding: "Coding",
  movies: "Movies",
  dance: "Dance",
};

/** @param {string[]} keys */
export function keysToLabelString(keys) {
  if (!keys?.length) return "";
  return keys.map((k) => INTEREST_LABELS[k] || k).join(", ");
}

/** @param {string[]} keys */
export function interestsToVector(keys) {
  const set = new Set(keys.map((k) => String(k).toLowerCase().trim()));
  return INTEREST_ORDER.map((k) => (set.has(k) ? 1 : 0));
}

/** @param {number[]} vector */
export function vectorToLabels(vector) {
  if (!Array.isArray(vector) || vector.length !== INTEREST_ORDER.length) return [];
  const out = [];
  for (let i = 0; i < vector.length; i++) {
    if (Number(vector[i]) === 1) {
      const key = INTEREST_ORDER[i];
      out.push(INTEREST_LABELS[key] || key);
    }
  }
  return out;
}

/**
 * @param {string[]} keys
 * @returns {{ valid: boolean, error?: string, vector?: number[] }}
 */
export function validateInterestKeys(keys) {
  if (!Array.isArray(keys) || keys.length === 0) {
    return { valid: false, error: "Select at least one interest" };
  }
  const allowed = new Set(INTEREST_ORDER);
  const normalized = [...new Set(keys.map((k) => String(k).toLowerCase().trim()))];
  for (const k of normalized) {
    if (!allowed.has(k)) {
      return { valid: false, error: `Unknown interest: ${k}` };
    }
  }
  return { valid: true, vector: interestsToVector(normalized) };
}
