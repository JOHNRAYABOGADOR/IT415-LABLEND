export default function LoadingMessage({ children, className = "" }) {
  return (
    <p
      aria-busy="true"
      aria-live="polite"
      className={`flex items-center gap-2 text-sm text-slate-600 ${className}`}
      role="status"
    >
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-700 motion-reduce:animate-none"
      />
      <span>{children}</span>
    </p>
  );
}
