import { INTEREST_OPTIONS } from "../constants/interests.js";

export default function InterestCheckboxes({ selected, onChange, disabled }) {
  function toggle(key) {
    if (disabled) return;
    const set = new Set(selected);
    if (set.has(key)) set.delete(key);
    else set.add(key);
    onChange([...set]);
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {INTEREST_OPTIONS.map(({ key, label }) => (
        <label
          key={key}
          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${
            selected.includes(key)
              ? "border-primary-400 bg-primary-50 ring-1 ring-primary-200"
              : "border-slate-200 bg-white hover:border-slate-300"
          } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
        >
          <input
            type="checkbox"
            checked={selected.includes(key)}
            onChange={() => toggle(key)}
            disabled={disabled}
            className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
          />
          <span className="text-sm font-medium text-slate-800">{label}</span>
        </label>
      ))}
    </div>
  );
}
