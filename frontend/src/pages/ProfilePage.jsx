import { useEffect, useState } from "react";
import { api } from "../api.js";
import InterestCheckboxes from "../components/InterestCheckboxes.jsx";

export default function ProfilePage() {
  const [selected, setSelected] = useState([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getProfile()
      .then((p) => {
        if (p.interestKeys?.length) setSelected([...p.interestKeys]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (selected.length === 0) {
      setErr("Select at least one interest.");
      return;
    }
    setSaving(true);
    try {
      await api.updateProfile({ interests: selected });
      setMsg("Profile saved. Values were converted to a binary vector and encrypted (Paillier) before storage.");
    } catch (e2) {
      setErr(e2.message || "Failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
        <h2 className="font-display text-xl font-bold text-slate-900">Your interests</h2>
        <p className="mt-2 text-sm text-slate-600">
          Choose what applies to you. On save, we map selections to a fixed binary vector (e.g.{" "}
          <span className="font-mono text-primary-700">Cricket + Coding</span> →{" "}
          <span className="font-mono text-slate-700">[1,0,1,0,0]</span>) and encrypt with Paillier.
        </p>

        {loading ? (
          <p className="mt-6 text-slate-500">Loading profile…</p>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-6">
            <InterestCheckboxes selected={selected} onChange={setSelected} disabled={saving} />
            {err && <p className="text-sm text-red-600">{err}</p>}
            {msg && <p className="text-sm text-emerald-700">{msg}</p>}
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 disabled:opacity-50"
              >
                {saving ? "Encrypting…" : "Save & encrypt profile"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
