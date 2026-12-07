const statusStyles = {
  available: "bg-green-100 text-green-800",
  approved: "bg-blue-100 text-blue-800",
  borrowed: "bg-amber-100 text-amber-800",
  cancelled: "bg-slate-200 text-slate-700",
  maintenance: "bg-slate-200 text-slate-700",
  pending: "bg-amber-100 text-amber-800",
  rejected: "bg-red-100 text-red-800",
  returned: "bg-green-100 text-green-800",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        statusStyles[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {status}
    </span>
  );
}
