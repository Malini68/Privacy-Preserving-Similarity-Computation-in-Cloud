import Spinner from "./Spinner.jsx";

export default function SecureLoading({ label = "Computing securely..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-primary-200/60 bg-primary-50/50 px-8 py-10">
      <Spinner className="!h-10 !w-10 !border-primary-200 !border-t-primary-600" />
      <p className="text-center text-sm font-medium text-slate-700">
        <span aria-hidden>🔐</span> {label}
      </p>
    </div>
  );
}
