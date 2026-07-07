/**
 * Convert Secure Squared Euclidean Distance to a [0,100] similarity score.
 * similarity = 1 / (1 + SSED)  →  percent = 100 * similarity
 */
export function ssedToSimilarityPercent(ssed) {
  const s = Number(ssed);
  if (!Number.isFinite(s) || s < 0) return 0;
  return (1 / (1 + s)) * 100;
}

/** @returns { "high" | "moderate" | "low" } */
export function similarityTier(percent) {
  const p = Number(percent);
  if (!Number.isFinite(p)) return "low";
  if (p >= 70) return "high";
  if (p >= 40) return "moderate";
  return "low";
}

export function tierLabel(tier) {
  if (tier === "high") return "Highly Similar";
  if (tier === "moderate") return "Moderate";
  return "Not Similar";
}
