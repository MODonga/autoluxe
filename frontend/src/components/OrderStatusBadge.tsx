const STYLE: Record<string, string> = {
  pending_payment: "bg-amber-500/15 text-amber-300", paid: "bg-emerald-500/15 text-emerald-300", completed: "bg-sky-500/15 text-sky-300",
  cancelled: "bg-zinc-500/20 text-zinc-300", expired: "bg-zinc-500/20 text-zinc-300", refunded: "bg-purple-500/15 text-purple-300",
};
export function OrderStatusBadge({ status }: { status: string }) {
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${STYLE[status] ?? ""}`}>{status.replace("_", " ")}</span>;
}
