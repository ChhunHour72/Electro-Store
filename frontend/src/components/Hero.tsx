import { ChevronRight } from "lucide-react";
import type { Product } from "../api";
import { categoryStyle } from "../lib/categories";
import { cn } from "../lib/cn";
import { focusRing, Micro, Panel } from "./ui";

type Props = { products: Product[] | null; onShop: (category: string) => void };

export function Hero({ products, onShop }: Props) {
  const counts = new Map<string, number>();
  for (const p of products ?? []) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  const categories = [...counts.keys()].sort();
  const inStock = (products ?? []).filter((p) => p.stock > 0).length;

  return (
    <Panel ticks className="overflow-hidden">
      <div className="dot-grid flex flex-col gap-8 p-6 sm:p-10">
        <div className="flex max-w-2xl flex-col gap-4">
          <Micro className="text-accent">Electronics // Catalog terminal</Micro>
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
            Phones, laptops and audio gear you'll actually use
          </h1>
          <p className="max-w-xl text-pretty text-muted">
            Apple, Samsung, Sony, Anker and more, with live stock so you always know what's
            available.
          </p>
        </div>

        {categories.length > 0 && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => {
              const { label, icon: Icon, iconClass } = categoryStyle(category);
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onShop(category)}
                  className={cn(
                    "group flex flex-col gap-3 rounded-sm border border-line bg-surface/90 p-3 text-left",
                    "transition-colors duration-150 ease-out hover:border-line-strong",
                    focusRing,
                  )}
                >
                  <div className="flex items-center justify-between">
                    <Icon aria-hidden="true" strokeWidth={1.5} className={cn("size-5", iconClass)} />
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 text-muted transition-transform duration-150 group-hover:translate-x-0.5"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{label}</span>
                    <Micro className="tabular-nums">{counts.get(category)} SKUs</Micro>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <dl className="grid grid-cols-1 border-t border-line sm:grid-cols-3">
        <Readout label="Stock">
          {products === null ? "—" : `${inStock}/${products.length} SKUs live`}
        </Readout>
        <Readout label="Reserve">Held on order</Readout>
        <Readout label="History">Per customer</Readout>
      </dl>
    </Panel>
  );
}

function Readout({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-2 border-line px-6 py-3 not-last:border-b sm:px-10 sm:not-last:border-r sm:not-last:border-b-0">
      <dt className="micro shrink-0 text-accent">{label} //</dt>
      <dd className="micro text-fg tabular-nums">{children}</dd>
    </div>
  );
}
