import type { Order } from "../api";
import { formatDate, formatPrice } from "../lib/format";
import { ErrorText, Micro, Panel, SectionTitle } from "./ui";

type Props = { orders: Order[] | null; error: unknown };

export function Orders({ orders, error }: Props) {
  return (
    <section aria-labelledby="orders-title" className="flex flex-col gap-4">
      <SectionTitle label={`Orders // ${orders?.length ?? "—"} on record`}>
        <span id="orders-title">Order history</span>
      </SectionTitle>
      {error !== null ? (
        <ErrorText error={error} />
      ) : orders === null ? (
        <Micro>Loading orders…</Micro>
      ) : orders.length === 0 ? (
        <Panel className="flex flex-col items-start gap-2 p-4">
          <p className="text-sm text-muted">No orders yet.</p>
          <a href="#catalog" className="text-sm font-medium text-accent hover:underline">
            Choose a product
          </a>
        </Panel>
      ) : (
        <Panel>
          <div className="hidden border-b border-line px-4 py-2 sm:flex sm:gap-4">
            <Micro className="w-40">Order</Micro>
            <Micro className="flex-1">Items</Micro>
            <Micro className="w-36">Placed</Micro>
            <Micro className="w-24 text-right">Total</Micro>
          </div>
          <ul className="divide-y divide-line">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="flex items-center gap-2 sm:w-40">
                  <span className="font-mono text-sm tabular-nums">#{order.id}</span>
                  <span className="micro rounded-xs border border-ok/40 px-1.5 text-ok">
                    {order.status}
                  </span>
                </div>
                <p className="min-w-0 flex-1 truncate text-sm text-muted">
                  {order.items.map((i) => `${i.quantity} × ${i.product_name}`).join(", ")}
                </p>
                <div className="flex items-center justify-between gap-4 sm:contents">
                  <span className="font-mono text-xs text-muted tabular-nums sm:w-36">
                    {formatDate(order.created_at)}
                  </span>
                  <span className="w-24 text-right font-mono text-sm font-semibold text-accent tabular-nums">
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
