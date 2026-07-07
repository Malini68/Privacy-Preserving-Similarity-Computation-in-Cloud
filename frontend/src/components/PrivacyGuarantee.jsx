import { truncateCipherText } from "../utils/cryptoDisplay.js";

/**
 * Security visualization: guarantees + truncated ciphertext preview.
 */
export default function PrivacyGuarantee({ encryptedProfileSnippet, encryptedResultSnippet }) {
  const items = [
    "Data is encrypted before storage",
    "Computation is performed on encrypted data",
    "Raw user data is never exposed to the database",
  ];

  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-6 shadow-sm">
      <h2 className="font-display text-lg font-semibold text-emerald-900">Privacy Guarantee</h2>
      <ul className="mt-4 space-y-2 text-sm text-slate-700">
        {items.map((t) => (
          <li key={t} className="flex gap-2">
            <span className="text-emerald-600" aria-hidden>
              ✔
            </span>
            <span>{t}</span>
          </li>
        ))}
      </ul>

      {(encryptedProfileSnippet || encryptedResultSnippet) && (
        <div className="mt-6 space-y-3 rounded-xl border border-slate-100 bg-white p-4 text-xs">
          {encryptedProfileSnippet && (
            <div>
              <div className="font-medium text-slate-500">Encrypted profile (truncated)</div>
              <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-all font-mono text-slate-600">
                {truncateCipherText(encryptedProfileSnippet)}
              </pre>
            </div>
          )}
          {encryptedResultSnippet && (
            <div>
              <div className="font-medium text-slate-500">Encrypted similarity result (truncated)</div>
              <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-all font-mono text-slate-600">
                {truncateCipherText(encryptedResultSnippet)}
              </pre>
            </div>
          )}
        </div>
      )}

      <p className="mt-4 text-xs leading-relaxed text-slate-600">
        Decryption of the final distance can use{" "}
        <strong className="text-slate-800">two-party partial decryption (S1 + S2)</strong> in the
        crypto service.
      </p>
    </section>
  );
}
