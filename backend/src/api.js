const TOKEN_KEY = "css_privacy_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(t) {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const headers = { ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && typeof options.body === "object" && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || res.statusText || "Request failed");
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  register: (body) => request("/register", { method: "POST", body }),
  login: (body) => request("/login", { method: "POST", body }),
  me: () => request("/api/me"),
  getProfile: () => request("/api/profile"),
  /** @param {{ interests: string[] } | { vector: number[] }} body */
  createProfile: (body) => request("/api/create-profile", { method: "POST", body }),
  updateProfile: (body) => request("/api/profile", { method: "PUT", body }),
  getUsers: () => request("/api/get-users"),
  /**
   * @param {string} otherUserId
   * @param {{ includeMetrics?: boolean }} [opts]
   */
  computeSimilarity: (otherUserId, opts = {}) =>
    request("/api/compute-similarity", {
      method: "POST",
      body: { otherUserId, includeMetrics: opts.includeMetrics !== false },
    }),
  decryptResult: (encrypted) => request("/api/decrypt-result", { method: "POST", body: { encrypted } }),
  decryptSplit: (encrypted) =>
    request("/api/decrypt-result-split", { method: "POST", body: { encrypted } }),
  getTopMatches: (limit = 3) => request(`/api/top-matches?limit=${limit}`),
  getRecommendations: (limit = 5) => request(`/api/recommendations?limit=${limit}`),

  getPendingRequestCount: () => request("/api/connect/pending-count"),
  /** similarityPercent required by backend for eligibility (> 50) */
  sendConnectRequest: (targetUserId, similarityPercent) =>
    request("/api/connect/request", {
      method: "POST",
      body: { targetUserId, similarityPercent },
    }),
  getIncomingRequests: () => request("/api/connect/incoming"),
  respondToRequest: (requestId, action) =>
    request(`/api/connect/respond/${requestId}`, { method: "POST", body: { action } }),
  getConnections: () => request("/api/connect/list"),
};
