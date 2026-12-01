import type { Order } from "../api";
import { formatDate, formatPrice } from "../lib/format";
import { Card, ErrorText, SectionTitle } from "./ui";

type Props = { orders: Order[] | null; error: unknown };

export function Orders({ orders, error }: Props) {
  return (
    <section aria-labelledby="orders-title" className="flex flex-col gap-4">
      <SectionTitle>
        <span id="orders-title">Order history</span>
      </SectionTitle>
      {error !== null ? (
        <ErrorText error={error} />
      ) : orders === null ? (
        <p className="text-sm text-neutral-500">Loading orders…</p>
      ) : orders.length === 0 ? (
        <Card className="flex flex-col items-start gap-2 p-4">
          <p className="text-sm text-neutral-500">No orders yet.</p>
          <a href="#catalog" className="text-sm font-medium text-blue-600 hover:underline">
            Choose a product
          </a>
        </Card>
      ) : (
        <Card>
          <ul className="divide-y divide-neutral-100">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="flex items-center gap-2 sm:w-40">
                  <span className="text-sm font-medium tabular-nums">#{order.id}</span>
                  <span className="rounded-md bg-green-50 px-1.5 py-0.5 text-xs text-green-700">
                    {order.status}
                  </span>
                </div>
                <p className="min-w-0 flex-1 truncate text-sm text-neutral-600">
                  {order.items.map((i) => `${i.quantity} × ${i.product_name}`).join(", ")}
                </p>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="text-xs text-neutral-500 tabular-nums">
                    {formatDate(order.created_at)}
                  </span>
                  <span className="w-24 text-right text-sm font-semibold tabular-nums">
                    {formatPrice(order.total)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}
