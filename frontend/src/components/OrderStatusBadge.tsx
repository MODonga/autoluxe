import { Badge } from "@/components/ui";

/**
 * The order's state, as a chip. The palette carries no status hues, so every
 * state reads the same way: an outlined chip with the word in it.
 */
export function OrderStatusBadge({ status }: { status: string }) {
  return <Badge variant="line">{status.replace("_", " ")}</Badge>;
}
