import { Badge } from "@/components/ui";

/**
 * The order state as a chip, shared by /orders, the order page and the admin
 * tables. A settled order is solid ink, a dead one is muted, one still in flight
 * is outlined, so the chip reads at a glance and not only by its wording.
 */
const VARIANT: Record<string, "outlined" | "filled" | "muted"> = {
  pending_payment: "outlined",
  paid: "filled",
  completed: "filled",
  refunded: "filled",
  cancelled: "muted",
  expired: "muted",
};

export function OrderStatusBadge({ status }: { status: string }) {
  return <Badge variant={VARIANT[status] ?? "outlined"}>{status.replace("_", " ")}</Badge>;
}
