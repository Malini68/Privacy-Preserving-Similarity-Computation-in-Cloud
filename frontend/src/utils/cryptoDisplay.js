/** Truncate long ciphertext JSON for safe UI display. */
export function truncateCipherText(obj, head = 48, tail = 24) {
  try {
    const s = typeof obj === "string" ? obj : JSON.stringify(obj);
    if (s.length <= head + tail + 3) return s;
    return `${s.slice(0, head)}…${s.slice(-tail)}`;
  } catch {
    return String(obj).slice(0, 80) + "…";
  }
}
