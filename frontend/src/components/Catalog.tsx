import { Check, Search, ShoppingCart } from "lucide-react";
import { useState } from "react";
import type { Cart, Product } from "../api";
import { categoryStyle } from "../lib/categories";
import { cn } from "../lib/cn";
import { formatPrice } from "../lib/format";
import { Button, focusRing, Input, Micro, Panel } from "./ui";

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
    <section aria-labelledby="catalog-title" id="catalog" className="flex scroll-mt-20 flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <Micro>Catalog // {category === null ? "All" : categoryStyle(category).label}</Micro>
          <h2 id="catalog-title" className="text-xl font-semibold text-balance">
            {category === null ? "All products" : categoryStyle(category).label}
            {products !== null && (
              <span className="ml-2 font-mono text-sm font-normal text-muted tabular-nums">
                [{visible.length}]
              </span>
            )}
          </h2>
        </div>
        <div className="relative sm:w-72">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          />
          <Input
            type="search"
            aria-label="Search products"
            placeholder="Search name or brand"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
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
                "micro h-7 rounded-sm border px-2.5 transition-colors duration-150 ease-out",
                active
                  ? "border-accent bg-accent/10 text-accent"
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
          <Search aria-hidden="true" strokeWidth={1.5} className="size-8 text-muted" />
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
  return <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</ul>;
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
  const style = categoryStyle(product.category);
  const Icon = style.icon;
  const soldOut = product.stock === 0;
  const canAdd = product.stock - inCart > 0;

  return (
    <li>
      <Panel className="flex h-full flex-col transition-colors duration-150 ease-out hover:border-line-strong">
        <div className="dot-grid relative flex h-40 items-center justify-center border-b border-line bg-raised/40">
          <Icon aria-hidden="true" strokeWidth={1} className={cn("size-16", style.iconClass)} />
          <Micro className="absolute top-3 left-3">Cat // {style.label}</Micro>
          {soldOut ? (
            <Tag className="border-line-strong text-muted">Sold out</Tag>
          ) : product.stock <= 3 ? (
            <Tag className="border-warn/60 text-warn">Low stock // {product.stock}</Tag>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col gap-1 p-4">
          <Micro>{product.brand}</Micro>
          <h3 className="line-clamp-2 min-h-10 text-sm font-medium text-pretty">{product.name}</h3>
          <div className="mt-auto flex items-baseline justify-between gap-2 pt-3">
            <p className="font-mono text-lg font-semibold text-accent tabular-nums">
              {formatPrice(product.price)}
            </p>
            <Micro className="tabular-nums">
              {soldOut ? "Stk 0" : `Stk ${product.stock}`}
            </Micro>
          </div>
          <Button
            variant={inCart > 0 ? "secondary" : "primary"}
            disabled={!canAdd}
            onClick={onAdd}
            className="mt-3 w-full"
          >
            {inCart > 0 ? (
              <>
                <Check aria-hidden="true" className="size-4 text-ok" />
                In cart ({inCart}) · add another
              </>
            ) : (
              <>
                <ShoppingCart aria-hidden="true" className="size-4" />
                {soldOut ? "Sold out" : "Add to cart"}
              </>
            )}
          </Button>
        </div>
      </Panel>
    </li>
  );
}

function Tag({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "micro absolute bottom-2.5 left-3 rounded-xs border bg-canvas/80 px-1.5 py-0.5 tabular-nums",
        className,
      )}
    >
      {children}
    </span>
  );
}

function SkeletonCard() {
  return (
    <li aria-hidden="true">
      <Panel className="motion-safe:animate-pulse">
        <div className="h-40 border-b border-line bg-raised/60" />
        <div className="flex flex-col gap-2 p-4">
          <div className="h-3 w-24 rounded-xs bg-raised" />
          <div className="h-4 w-3/4 rounded-xs bg-raised" />
          <div className="mt-4 h-9 rounded-sm bg-raised" />
        </div>
      </Panel>
    </li>
  );
}
