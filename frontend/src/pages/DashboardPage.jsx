import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Handshake } from "lucide-react";
import { api } from "../api.js";
import PrivacyGuarantee from "../components/PrivacyGuarantee.jsx";
import SimilarityBarChart from "../components/SimilarityBarChart.jsx";
import Spinner from "../components/Spinner.jsx";

export default function DashboardPage() {
  const [me, setMe] = useState(null);
  const [profile, setProfile] = useState(null);
  const [topMatches, setTopMatches] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [m, p, top, sug] = await Promise.all([
          api.me(),
          api.getProfile().catch(() => null),
          api.getTopMatches(3).catch(() => ({ matches: [] })),
          api.getRecommendations(5).catch(() => ({ matches: [] })),
        ]);
        if (!cancelled) {
          setMe(m);
          setProfile(p);
          setTopMatches(top.matches || []);
          setSuggestions(sug.matches || []);
        }
      } catch {
        if (!cancelled) setMe(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleConnect(userId, similarityPercent) {
    if (similarityPercent <= 50) return;
    setConnecting(userId);
    try {
      await api.sendConnectRequest(userId, similarityPercent);
      toast.success("Connection request sent!");
    } catch (e) {
      toast.error(e.message || "Failed to send");
    } finally {
      setConnecting(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-20 text-slate-500">
        <Spinner className="!h-8 !w-8 !border-primary-200 !border-t-primary-600" />
        Loading…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-primary-100 bg-primary-50/90 px-4 py-3 text-center text-sm text-slate-700 shadow-sm">
        <span className="font-medium text-primary-800" aria-hidden>
          🔐
        </span>{" "}
        All user interests are encrypted and never revealed. Similarity is computed securely.
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
        <h2 className="font-display text-2xl font-bold text-slate-900">Welcome back</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          Profiles use <strong className="text-slate-800">Paillier ciphertexts</strong>. Similarity
          uses <strong className="text-slate-800">SSED</strong> on encrypted vectors only.
        </p>
        <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3">
            <dt className="text-slate-500">Account</dt>
            <dd className="font-medium text-slate-900">{me?.email ?? "—"}</dd>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3">
            <dt className="text-slate-500">Your interests</dt>
            <dd className="font-medium text-slate-900">
              {profile?.interestLabels?.trim()
                ? profile.interestLabels
                : me?.interestLabels?.length
                  ? me.interestLabels.join(", ")
                  : "Not set"}
            </dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/profile"
            className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700"
          >
            {me?.hasProfile ? "Edit profile" : "Set interests"}
          </Link>
          <Link
            to="/users"
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Discover people
          </Link>
        </div>
      </div>

      <PrivacyGuarantee encryptedProfileSnippet={profile?.encryptedSample} />

      {topMatches.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
          <h3 className="font-display text-lg font-bold text-slate-900">Top 3 similar users</h3>
          <p className="mt-1 text-sm text-slate-500">Ranked by encrypted similarity (server-side)</p>
          <ol className="mt-4 space-y-3">
            {topMatches.map((m, i) => (
              <li
                key={m.userId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3 transition hover:border-primary-200"
              >
                <div>
                  <span className="text-slate-400">{i + 1}.</span>{" "}
                  <span className="font-semibold text-slate-900">{m.displayName}</span>
                  <span className="ml-2 font-medium text-emerald-600">{m.similarityPercent?.toFixed(1)}%</span>
                </div>
                {m.similarityPercent > 50 ? (
                  <button
                    type="button"
                    disabled={connecting === m.userId}
                    onClick={() => handleConnect(m.userId, m.similarityPercent)}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 disabled:opacity-50"
                  >
                    <Handshake className="h-4 w-4" />
                    {connecting === m.userId ? "…" : "Connect"}
                  </button>
                ) : (
                  <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-400">
                    Not Eligible
                  </span>
                )}
              </li>
            ))}
          </ol>
          <div className="mt-6">
            <h4 className="mb-2 text-sm font-semibold text-slate-700">Chart</h4>
            <SimilarityBarChart data={topMatches} />
          </div>
        </div>
      )}

      {suggestions.length > 0 && (
        <div className="rounded-2xl border border-primary-200/60 bg-primary-50/40 p-6 shadow-sm">
          <h3 className="font-display text-lg font-bold text-primary-900">People you may like</h3>
          <ul className="mt-4 space-y-2">
            {suggestions.map((m) => (
              <li
                key={m.userId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/80 bg-white px-4 py-3 shadow-sm"
              >
                <span className="font-medium text-slate-900">{m.displayName}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-primary-700">{m.similarityPercent?.toFixed(1)}%</span>
                  {m.similarityPercent > 50 ? (
                    <button
                      type="button"
                      disabled={connecting === m.userId}
                      onClick={() => handleConnect(m.userId, m.similarityPercent)}
                      className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
                    >
                      Connect
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Not Eligible</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {me?.hasProfile === false && (
        <p className="text-center text-sm text-amber-700">
          Complete your profile to see Top matches and recommendations.
        </p>
      )}
    </div>
  );
}
