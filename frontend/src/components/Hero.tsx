import { ArrowRight } from "lucide-react";
import type { Product } from "../api";
import { categoryStyle } from "../lib/categories";
import { cn } from "../lib/cn";
import { Badge, focusRing } from "./ui";

type Props = { products: Product[] | null; onShop: (category: string) => void };

export function Hero({ products, onShop }: Props) {
  const counts = new Map<string, number>();
  for (const p of products ?? []) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  const categories = [...counts.keys()].sort();
  const inStock = (products ?? []).filter((p) => p.stock > 0).length;

  return (
    <section aria-labelledby="hero-title" className="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-5 rounded-3xl bg-raised px-6 py-12 sm:px-12 sm:py-16">
        <Badge tone="ok" dot className="bg-surface">
          {products === null
            ? "Checking stock"
            : `${inStock} of ${products.length} products in stock`}
        </Badge>
        <h1
          id="hero-title"
          className="max-w-3xl text-4xl font-semibold text-balance sm:text-5xl lg:text-6xl"
        >
          Phones, laptops and audio gear you'll actually use.
        </h1>
        <p className="max-w-xl text-base text-pretty text-muted sm:text-lg">
          Apple, Samsung, Sony, Anker and more, with live stock so you always know what's
          available.
        </p>
      </div>

      {categories.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => {
            const { label, icon: Icon } = categoryStyle(category);
            return (
              <button
                key={category}
                type="button"
                onClick={() => onShop(category)}
                className={cn(
                  "group flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left",
                  "transition-colors duration-150 ease-out hover:border-line-strong hover:bg-raised",
                  focusRing,
                )}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-raised group-hover:bg-surface">
                  <Icon aria-hidden="true" strokeWidth={1.5} className="size-5 text-fg/80" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm leading-tight font-medium">{label}</span>
                  <span className="text-xs text-muted tabular-nums">
                    {counts.get(category)} products
                  </span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="hidden size-4 shrink-0 text-muted group-hover:text-fg sm:block"
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
