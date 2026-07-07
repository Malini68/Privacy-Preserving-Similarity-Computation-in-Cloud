export default function Spinner({ className = "" }) {
  return (
    <span
      className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-sky-400/30 border-t-sky-400 ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}
