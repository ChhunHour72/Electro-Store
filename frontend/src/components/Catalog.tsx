import { useState } from "react";
import type { Cart, Product } from "../api";
import { cn } from "../lib/cn";
import { formatPrice } from "../lib/format";
import { Button, Card, Input, SectionTitle } from "./ui";

type Props = {
  products: Product[] | null;
  cart: Cart;
  onAdd: (product: Product) => void;
};

export function Catalog({ products, cart, onAdd }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const categories = [...new Set(products?.map((p) => p.category))].sort();
  const visible = (products ?? []).filter(
    (p) =>
      (category === null || p.category === category) &&
      p.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <section id="catalog" aria-labelledby="catalog-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SectionTitle>
          <span id="catalog-title">Products</span>
        </SectionTitle>
        <Input
          type="search"
          aria-label="Search products"
          placeholder="Search products"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="sm:w-64"
        />
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
        {[null, ...categories].map((value) => (
          <Button
            key={value ?? "all"}
            size="sm"
            variant={category === value ? "primary" : "secondary"}
            aria-pressed={category === value}
            onClick={() => setCategory(value)}
          >
            {value === null ? "All" : label(value)}
          </Button>
        ))}
      </div>

      {products === null ? (
        <ProductGrid>
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonCard key={i} />
          ))}
        </ProductGrid>
      ) : visible.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <p className="text-sm text-neutral-600">No products match your search.</p>
          <Button
            variant="secondary"
            onClick={() => {
              setQuery("");
              setCategory(null);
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
  const left = product.stock - inCart;
  return (
    <li>
      <Card className="flex h-full flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
          <span>{label(product.category)}</span>
          <span>{product.brand}</span>
        </div>
        <h3 className="line-clamp-2 text-sm font-medium text-pretty">{product.name}</h3>
        <div className="mt-auto flex items-end justify-between gap-2">
          <div>
            <p className="text-base font-semibold tabular-nums">{formatPrice(product.price)}</p>
            <p
              className={cn(
                "text-xs tabular-nums",
                product.stock === 0
                  ? "text-red-700"
                  : product.stock <= 3
                    ? "text-amber-700"
                    : "text-neutral-500",
              )}
            >
              {product.stock === 0 ? "Out of stock" : `${product.stock} in stock`}
            </p>
          </div>
          <Button size="sm" variant="secondary" disabled={left <= 0} onClick={onAdd}>
            {inCart > 0 ? `Add another (${inCart})` : "Add to cart"}
          </Button>
        </div>
      </Card>
    </li>
  );
}

function SkeletonCard() {
  return (
    <li aria-hidden="true">
      <Card className="flex h-36 flex-col gap-3 p-4">
        <div className="h-3 w-20 rounded bg-neutral-100" />
        <div className="h-4 w-3/4 rounded bg-neutral-100" />
        <div className="mt-auto h-5 w-16 rounded bg-neutral-100" />
      </Card>
    </li>
  );
}

const label = (category: string) =>
  category.charAt(0).toUpperCase() + category.slice(1).replace("-", " ");
