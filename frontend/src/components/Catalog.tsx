import { Check, Search, ShoppingCart } from "lucide-react";
import { useState } from "react";
import type { Cart, Product } from "../api";
import { categoryStyle } from "../lib/categories";
import { cn } from "../lib/cn";
import { formatPrice } from "../lib/format";
import { Button, Card, Input } from "./ui";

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
    <section id="catalog" aria-labelledby="catalog-title" className="flex scroll-mt-20 flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="catalog-title" className="text-xl font-semibold text-balance">
            {category === null ? "All products" : categoryStyle(category).label}
          </h2>
          {products !== null && (
            <p className="text-sm text-neutral-500 tabular-nums">
              {visible.length} {visible.length === 1 ? "item" : "items"}
            </p>
          )}
        </div>
        <div className="relative sm:w-72">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
          />
          <Input
            type="search"
            aria-label="Search products"
            placeholder="Search by name or brand"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        {[null, ...categories].map((value) => {
          const style = value === null ? null : categoryStyle(value);
          const Icon = style?.icon;
          const active = category === value;
          return (
            <Button
              key={value ?? "all"}
              size="sm"
              variant={active ? "primary" : "secondary"}
              aria-pressed={active}
              onClick={() => onCategoryChange(value)}
              className="h-8 rounded-full px-3"
            >
              {Icon && <Icon aria-hidden="true" className="size-3.5" />}
              {style?.label ?? "All"}
            </Button>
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
        <Card className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <Search aria-hidden="true" className="size-8 text-neutral-300" />
          <p className="text-sm text-neutral-600">No products match your search.</p>
          <Button
            variant="secondary"
            onClick={() => {
              setQuery("");
              onCategoryChange(null);
            }}
          >
            Clear filters
          </Button>
        </Card>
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
  return <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</ul>;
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
      <Card className="flex h-full flex-col overflow-hidden hover:shadow-md">
        <div className={cn("relative flex h-40 items-center justify-center", style.tile)}>
          <Icon aria-hidden="true" strokeWidth={1.25} className={cn("size-16", style.iconClass)} />
          {soldOut ? (
            <Badge className="bg-neutral-900 text-white">Sold out</Badge>
          ) : product.stock <= 3 ? (
            <Badge className="bg-amber-100 text-amber-800">Only {product.stock} left</Badge>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col gap-1 p-4">
          <p className="text-xs text-neutral-500">
            {product.brand} · {style.label}
          </p>
          <h3 className="line-clamp-2 min-h-10 text-sm font-medium text-pretty">{product.name}</h3>
          <div className="mt-auto flex items-baseline justify-between gap-2 pt-3">
            <p className="text-lg font-semibold tabular-nums">{formatPrice(product.price)}</p>
            {!soldOut && (
              <p className="text-xs text-neutral-500 tabular-nums">{product.stock} in stock</p>
            )}
          </div>
          <Button
            variant={inCart > 0 ? "secondary" : "primary"}
            disabled={!canAdd}
            onClick={onAdd}
            className="mt-3 w-full"
          >
            {inCart > 0 ? (
              <>
                <Check aria-hidden="true" className="size-4 text-green-600" />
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
      </Card>
    </li>
  );
}

function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "absolute top-3 left-3 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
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
      <Card className="overflow-hidden">
        <div className="h-40 bg-neutral-100" />
        <div className="flex flex-col gap-2 p-4">
          <div className="h-3 w-24 rounded bg-neutral-100" />
          <div className="h-4 w-3/4 rounded bg-neutral-100" />
          <div className="mt-4 h-9 rounded-lg bg-neutral-100" />
        </div>
      </Card>
    </li>
  );
}
