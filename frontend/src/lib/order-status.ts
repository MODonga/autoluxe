/**
 * The Badge variant for an order state: one still in flight is outlined, a settled one is filled,
 * a dead one is muted, so the chip reads at a glance and not only by its wording.
 *
 * The chip itself is the ui Badge primitive; this is only the mapping, kept in one place so
 * /orders, the order page and the admin tables cannot drift apart.
 */
export function orderStatusVariant(status: string): "outlined" | "filled" | "muted" {
  if (status === "pending_payment") return "outlined";
  if (status === "cancelled" || status === "expired") return "muted";
  return "filled";
}

export const orderStatusLabel = (status: string) => status.replace("_", " ");
