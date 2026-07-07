import { useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { Handshake } from "lucide-react";
import { api } from "../api.js";
import UserCard from "../components/UserCard.jsx";
import SimilarityCard from "../components/SimilarityCard.jsx";
import SecureLoading from "../components/SecureLoading.jsx";
import PrivacyGuarantee from "../components/PrivacyGuarantee.jsx";
import SimilarityBarChart from "../components/SimilarityBarChart.jsx";
import {
  similarityTier,
  ssedToSimilarityPercent,
} from "../utils/similarity.js";

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [encryptedSSED, setEncryptedSSED] = useState(null);
  const [ssed, setSsed] = useState(null);
  const [similarityPercent, setSimilarityPercent] = useState(null);
  const [tier, setTier] = useState(null);
  const [plaintext, setPlaintext] = useState("");
  const [splitPlain, setSplitPlain] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [profileSample, setProfileSample] = useState(null);
  const [connectBusy, setConnectBusy] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    api
      .getProfile()
      .then((p) => setProfileSample(p.encryptedSample))
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .getUsers()
      .then((d) => setUsers(d.users || []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, []);

  const runSimilarity = useCallback(async (otherUserId) => {
    setErr("");
    setPlaintext("");
    setSplitPlain("");
    setEncryptedSSED(null);
    setSsed(null);
    setSimilarityPercent(null);
    setTier(null);
    setBusy(true);
    try {
      const out = await api.computeSimilarity(otherUserId, { includeMetrics: true });
      setEncryptedSSED(out.encryptedSSED);
      if (out.ssed != null && out.similarityPercent != null) {
        setSsed(out.ssed);
        setSimilarityPercent(out.similarityPercent);
        setTier(out.similarityTier || similarityTier(out.similarityPercent));
      }
    } catch (e) {
      setErr(e.message || "Computation failed");
    } finally {
      setBusy(false);
    }
  }, []);

  async function handleCompare(userId) {
    setSelected(userId);
    const u = users.find((x) => x.id === userId);
    if (!u?.hasProfile) {
      toast.error("This user has no encrypted profile yet.");
      return;
    }
    await runSimilarity(userId);
  }

  async function decryptFull() {
    if (!encryptedSSED) return;
    setBusy(true);
    setErr("");
    try {
      const d = await api.decryptResult(encryptedSSED);
      const s = Number(d.plaintext);
      setPlaintext(String(d.plaintext));
      setSimilarityPercent(d.similarityPercent ?? ssedToSimilarityPercent(s));
      setTier(d.similarityTier ?? similarityTier(d.similarityPercent ?? ssedToSimilarityPercent(s)));
      setSsed(s);
    } catch (e) {
      setErr(e.message || "Decrypt failed");
    } finally {
      setBusy(false);
    }
  }

  async function decryptSplit() {
    if (!encryptedSSED) return;
    setBusy(true);
    setErr("");
    try {
      const d = await api.decryptSplit(encryptedSSED);
      setSplitPlain(String(d.plaintext));
      const s = Number(d.plaintext);
      setSimilarityPercent(d.similarityPercent ?? ssedToSimilarityPercent(s));
      setTier(d.similarityTier ?? similarityTier(ssedToSimilarityPercent(s)));
      setSsed(s);
    } catch (e) {
      setErr(e.message || "Split decrypt failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleConnect() {
    if (!selected || similarityPercent == null) return;
    if (similarityPercent <= 50) return;
    setConnectBusy(true);
    try {
      await api.sendConnectRequest(selected, similarityPercent);
      toast.success("Connection request sent!");
    } catch (e) {
      toast.error(e.message || "Could not send request");
    } finally {
      setConnectBusy(false);
    }
  }

  const chartData =
    similarityPercent != null && selected
      ? [
          {
            displayName: users.find((u) => u.id === selected)?.displayName || "User",
            email: users.find((u) => u.id === selected)?.email,
            similarityPercent,
          },
        ]
      : [];

  const eligible = similarityPercent != null && similarityPercent > 50;

  return (
    <div className="space-y-8">
      <PrivacyGuarantee
        encryptedProfileSnippet={profileSample}
        encryptedResultSnippet={encryptedSSED}
      />

      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
        <h2 className="font-display text-xl font-bold text-slate-900">Discover people</h2>
        <p className="mt-2 text-sm text-slate-600">
          Select a user and tap <strong>Compare</strong> to compute similarity on encrypted profiles.
          Interests are never shown here.
        </p>

        {loading ? (
          <p className="mt-8 flex items-center justify-center gap-2 text-slate-500">
            <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600" />
            Loading…
          </p>
        ) : users.length === 0 ? (
          <p className="mt-8 text-center text-slate-500">No other users yet.</p>
        ) : (
          <div className="mt-6 grid gap-4">
            {users.map((u) => (
              <UserCard
                key={u.id}
                user={u}
                selected={selected === u.id}
                onSelect={setSelected}
                onCompare={handleCompare}
                compareDisabled={busy}
                compareLoading={busy && selected === u.id}
              />
            ))}
          </div>
        )}
        {err && <p className="mt-4 text-sm text-red-600">{err}</p>}
      </section>

      {busy && selected && <SecureLoading />}

      {!busy && encryptedSSED && (similarityPercent != null || ssed != null) && (
        <div className="space-y-6">
          <SimilarityCard
            key={`${selected}-${similarityPercent}`}
            similarityPercent={similarityPercent}
            tier={tier}
            showSsed
            ssed={ssed}
          />

          {chartData.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
              <h3 className="font-display font-semibold text-slate-900">Similarity chart</h3>
              <SimilarityBarChart data={chartData} />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {eligible ? (
              <button
                type="button"
                disabled={connectBusy}
                onClick={handleConnect}
                className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:opacity-50"
              >
                <Handshake className="h-5 w-5" />
                {connectBusy ? "Sending…" : "Connect"}
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-6 py-3 text-sm font-semibold text-slate-400"
              >
                Not Eligible
              </button>
            )}
            <p className="text-xs text-slate-500">Connect requires similarity &gt; 50%</p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
            <button
              type="button"
              onClick={() => setShowAdvanced((s) => !s)}
              className="text-sm font-medium text-primary-600 hover:underline"
            >
              {showAdvanced ? "Hide" : "Show"} advanced (ciphertext & decryption demo)
            </button>
            {showAdvanced && (
              <div className="mt-4 space-y-4">
                <pre className="max-h-36 overflow-auto rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
                  {JSON.stringify(encryptedSSED, null, 2)}
                </pre>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={decryptFull}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Decrypt (trusted crypto)
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={decryptSplit}
                    className="rounded-lg border border-primary-200 bg-primary-50 px-3 py-2 text-sm text-primary-800 hover:bg-primary-100"
                  >
                    Decrypt via S1 + S2
                  </button>
                </div>
                {plaintext !== "" && (
                  <p className="text-xs text-slate-600">
                    Plaintext: <span className="font-mono text-emerald-700">{plaintext}</span>
                  </p>
                )}
                {splitPlain !== "" && (
                  <p className="text-xs text-slate-600">
                    Split plaintext: <span className="font-mono text-primary-700">{splitPlain}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
