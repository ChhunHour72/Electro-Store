import type { Order } from "../api";
import { formatDate, formatPrice } from "../lib/format";
import { Badge, ErrorText, Micro, Panel, SectionTitle } from "./ui";

type Props = { orders: Order[] | null; error: unknown };

export function Orders({ orders, error }: Props) {
  return (
    <section aria-labelledby="orders-title" className="flex flex-col gap-4">
      <SectionTitle
        label={orders === null ? "Orders" : `${orders.length} ${orders.length === 1 ? "order" : "orders"}`}
      >
        <span id="orders-title">Order history</span>
      </SectionTitle>
      {error !== null ? (
        <ErrorText error={error} />
      ) : orders === null ? (
        <p className="text-sm text-muted">Loading orders…</p>
      ) : orders.length === 0 ? (
        <Panel className="flex flex-col items-start gap-2 p-5">
          <p className="text-sm text-muted">No orders yet.</p>
          <a href="#catalog" className="text-sm font-medium text-accent hover:underline">
            Choose a product
          </a>
        </Panel>
      ) : (
        <Panel className="overflow-hidden">
          <div className="hidden border-b border-line bg-raised/60 px-5 py-2.5 sm:flex sm:gap-4">
            <Micro className="w-40">Order</Micro>
            <Micro className="flex-1">Items</Micro>
            <Micro className="w-36">Placed</Micro>
            <Micro className="w-24 text-right">Total</Micro>
          </div>
          <ul className="divide-y divide-line">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="flex items-center gap-2 sm:w-40">
                  <span className="font-mono text-sm font-medium tabular-nums">#{order.id}</span>
                  <Badge tone="ok" className="capitalize">
                    {order.status}
                  </Badge>
                </div>
                <p className="min-w-0 flex-1 truncate text-sm text-muted">
                  {order.items.map((i) => `${i.quantity} × ${i.product_name}`).join(", ")}
                </p>
                <div className="flex items-center justify-between gap-4 sm:contents">
                  <span className="text-xs text-muted tabular-nums sm:w-36">
                    {formatDate(order.created_at)}
                  </span>
                  <span className="w-24 text-right font-mono text-sm font-semibold tabular-nums">
                    {formatPrice(order.total)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </section>
  );
}
