import { Check, Plus, Search } from "lucide-react";
import { useState } from "react";
import type { Cart, Product } from "../api";
import { categoryStyle } from "../lib/categories";
import { cn } from "../lib/cn";
import { formatPrice } from "../lib/format";
import { Badge, Button, focusRing, Input, Micro, Panel } from "./ui";

type Props = {
  products: Product[] | null;
  cart: Cart;
  category: string | null;
  onCategoryChange: (category: string | null) => void;
  onAdd: (product: Product) => void;
};

export function Catalog({ products, cart, category, onCategoryChange, onAdd }: Props) {
  const [query, setQuery] = useState("");

  const categories = [...new Set(products?.map((p) => p.category))].sort();
  const visible = (products ?? []).filter(
    (p) =>
      (category === null || p.category === category) &&
      `${p.name} ${p.brand}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <section aria-labelledby="catalog-title" id="catalog" className="flex scroll-mt-20 flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <Micro>Catalog</Micro>
          <h2 id="catalog-title" className="text-2xl font-semibold text-balance">
            {category === null ? "All products" : categoryStyle(category).label}
            {products !== null && (
              <span className="ml-2 font-sans text-sm font-normal tracking-normal text-muted tabular-nums">
                {visible.length} {visible.length === 1 ? "item" : "items"}
              </span>
            )}
          </h2>
        </div>
        <div className="relative sm:w-72">
          <Search
            aria-hidden="true"
            strokeWidth={1.75}
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
          />
          <Input
            type="search"
            aria-label="Search products"
            placeholder="Search name or brand"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        {[null, ...categories].map((value) => {
          const active = category === value;
          return (
            <button
              key={value ?? "all"}
              type="button"
              aria-pressed={active}
              onClick={() => onCategoryChange(value)}
              className={cn(
                "h-8 rounded-full border px-3.5 text-sm font-medium transition-colors duration-150 ease-out",
                active
                  ? "border-fg bg-fg text-white"
                  : "border-line text-muted hover:border-line-strong hover:text-fg",
                focusRing,
              )}
            >
              {value === null ? "All" : categoryStyle(value).label}
            </button>
          );
        })}
      </div>

      {products === null ? (
        <ProductGrid>
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonCard key={i} />
          ))}
        </ProductGrid>
      ) : visible.length === 0 ? (
        <Panel className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-raised">
            <Search aria-hidden="true" strokeWidth={1.5} className="size-5 text-muted" />
          </span>
          <p className="text-sm text-muted">No products match your search.</p>
          <Button
            variant="secondary"
            onClick={() => {
              setQuery("");
              onCategoryChange(null);
            }}
          >
            Clear filters
          </Button>
        </Panel>
      ) : (
        <ProductGrid>
          {visible.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              inCart={cart[product.id] ?? 0}
              onAdd={() => onAdd(product)}
            />
          ))}
        </ProductGrid>
      )}
    </section>
  );
}

function ProductGrid({ children }: { children: React.ReactNode }) {
  return (
    <ul className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">{children}</ul>
  );
}

function ProductCard({
  product,
  inCart,
  onAdd,
}: {
  product: Product;
  inCart: number;
  onAdd: () => void;
}) {
  const { label, icon: Icon } = categoryStyle(product.category);
  const soldOut = product.stock === 0;
  const canAdd = product.stock - inCart > 0;

  return (
    <li className="group flex flex-col">
      <div className="relative flex aspect-[4/3] items-center justify-center rounded-2xl bg-raised transition-colors duration-150 ease-out group-hover:bg-[#efeff2]">
        <Icon aria-hidden="true" strokeWidth={1} className="size-20 text-fg/70" />
        {soldOut ? (
          <Badge className="absolute top-3 left-3 bg-surface">Sold out</Badge>
        ) : product.stock <= 3 ? (
          <Badge tone="warn" className="absolute top-3 left-3">
            Only {product.stock} left
          </Badge>
        ) : null}
      </div>

      <div className="mt-3.5 flex flex-1 flex-col px-0.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="truncate font-medium text-muted">{product.brand}</span>
          <span className="shrink-0 text-muted/70">{label}</span>
        </div>
        <h3 className="mt-1 line-clamp-2 min-h-10 font-sans text-[15px] leading-snug font-medium tracking-normal text-pretty">
          {product.name}
        </h3>
        <div className="mt-auto flex items-baseline justify-between gap-2 pt-2.5">
          <p className="font-mono text-base font-semibold tabular-nums">
            {formatPrice(product.price)}
          </p>
          <span className="text-xs text-muted tabular-nums">
            {soldOut ? "Out of stock" : `${product.stock} in stock`}
          </span>
        </div>
        <Button variant="secondary" disabled={!canAdd} onClick={onAdd} className="mt-3 w-full">
          {inCart > 0 ? (
            <>
              <Check aria-hidden="true" strokeWidth={2} className="size-4 text-ok" />
              In cart ({inCart}) · add another
            </>
          ) : (
            <>
              <Plus aria-hidden="true" strokeWidth={1.75} className="size-4" />
              {soldOut ? "Sold out" : "Add to cart"}
            </>
          )}
        </Button>
      </div>
    </li>
  );
}

function SkeletonCard() {
  return (
    <li aria-hidden="true" className="flex flex-col">
      <div className="aspect-[4/3] rounded-2xl bg-raised" />
      <div className="mt-3.5 flex flex-col gap-2 px-0.5">
        <div className="h-3 w-20 rounded-md bg-raised" />
        <div className="h-4 w-3/4 rounded-md bg-raised" />
        <div className="mt-3 h-10 rounded-full bg-raised" />
      </div>
    </li>
  );
}
