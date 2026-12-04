const STYLE: Record<string, string> = {
  pending_payment: "bg-amber-100 text-amber-800", paid: "bg-emerald-100 text-emerald-800", completed: "bg-sky-100 text-sky-800",
  cancelled: "bg-zinc-200 text-zinc-700", expired: "bg-zinc-200 text-zinc-700", refunded: "bg-purple-100 text-purple-800",
};
export function OrderStatusBadge({ status }: { status: string }) {
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${STYLE[status] ?? ""}`}>{status.replace("_", " ")}</span>;
}
