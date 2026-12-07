const statusStyles = {
  available: "border-green-200 bg-green-50 text-green-800",
  approved: "border-blue-200 bg-blue-50 text-blue-800",
  borrowed: "border-amber-200 bg-amber-50 text-amber-800",
  cancelled: "border-slate-200 bg-slate-100 text-slate-700",
  maintenance: "border-slate-200 bg-slate-100 text-slate-700",
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  rejected: "border-red-200 bg-red-50 text-red-800",
  returned: "border-green-200 bg-green-50 text-green-800",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
        statusStyles[status] || "border-slate-200 bg-slate-100 text-slate-700"
      }`}
    >
      {status}
    </span>
  );
}
