import { Check, Plus, Search } from "lucide-react";
import type { Cart, Product } from "../api";
import { categoryStyle } from "../lib/categories";
import { cn } from "../lib/cn";
import { formatPrice } from "../lib/format";
import { SafeProductImage } from "./SafeProductImage";
import { Badge, Button, focusRing, Input, Micro, Panel } from "./ui";

type Props = {
  products: Product[] | null;
  cart: Cart;
  category: string | null;
  query: string;
  onQueryChange: (value: string) => void;
  onCategoryChange: (category: string | null) => void;
  onAdd: (product: Product) => void;
};

export function Catalog({
  products,
  cart,
  category,
  query,
  onQueryChange,
  onCategoryChange,
  onAdd,
}: Props) {
  const categories = [...new Set(products?.map((p) => p.category))].sort();
  const visible = (products ?? []).filter(
    (p) =>
      (category === null || p.category === category) &&
      `${p.name} ${p.brand} ${p.category} ${p.sku}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );

  return (
    <section
      aria-labelledby="catalog-title"
      id="catalog"
      className="flex scroll-mt-24 flex-col gap-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <Micro>Hardware catalog</Micro>
          <h2
            id="catalog-title"
            className="font-display text-2xl font-semibold tracking-tight text-balance text-[#111315] sm:text-3xl"
          >
            {category === null ? "Featured hardware" : categoryStyle(category).label}
            {products !== null && (
              <span className="ml-2.5 font-sans text-sm font-normal tracking-normal text-[#6B7280] tabular-nums">
                ({visible.length} {visible.length === 1 ? "item" : "items"})
              </span>
            )}
          </h2>
        </div>
        <div className="relative sm:w-72">
          <Search
            aria-hidden="true"
            strokeWidth={1.75}
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#9CA3AF]"
          />
          <Input
            type="search"
            aria-label="Filter catalog products"
            placeholder="Filter by name, brand or SKU"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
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
                "h-8.5 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition-colors duration-150 ease-out",
                active
                  ? "border-[#111315] bg-[#111315] text-white"
                  : "border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#9CA3AF] hover:text-[#111315]",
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
          <span className="flex size-12 items-center justify-center rounded-full bg-[#F5F5F7]">
            <Search aria-hidden="true" strokeWidth={1.5} className="size-5 text-[#6B7280]" />
          </span>
          <p className="text-sm text-[#6B7280]">No products match your search.</p>
          <Button
            variant="secondary"
            onClick={() => {
              onQueryChange("");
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
    <ul className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">{children}</ul>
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
  const { label } = categoryStyle(product.category);
  const soldOut = product.stock === 0;
  const canAdd = product.stock - inCart > 0;

  return (
    <li className="group flex flex-col">
      {/* Studio Image Pedestal */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F5F5F7] transition-colors duration-200 group-hover:bg-[#EFEFF2]">
        <SafeProductImage
          src={product.url_image}
          alt={product.name}
          category={product.category}
          className="h-full w-full bg-transparent"
          imgClassName="group-hover:scale-[1.04]"
        />
        {soldOut ? (
          <Badge className="absolute top-3 left-3 bg-white/90 shadow-xs backdrop-blur-xs">
            Sold out
          </Badge>
        ) : product.stock <= 3 ? (
          <Badge
            tone="warn"
            className="absolute top-3 left-3 bg-[#FFF7ED]/95 shadow-xs backdrop-blur-xs"
          >
            Only {product.stock} left
          </Badge>
        ) : null}
      </div>

      {/* Minimal Metadata */}
      <div className="mt-3.5 flex flex-1 flex-col px-0.5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span className="truncate font-medium">{product.brand}</span>
          <span className="shrink-0 text-[#9CA3AF]">{label}</span>
        </div>
        <h3 className="mt-1 line-clamp-2 min-h-10 font-sans text-[15px] leading-snug font-medium tracking-normal text-pretty text-[#111315] transition-colors group-hover:text-[#374151]">
          {product.name}
        </h3>
        <div className="mt-auto flex items-baseline justify-between gap-2 pt-2.5">
          <p className="font-mono text-sm font-semibold text-[#111315] tabular-nums">
            {formatPrice(product.price)}
          </p>
          <span className="text-xs text-[#6B7280] tabular-nums">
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
      <div className="skeleton-shimmer aspect-[4/3] rounded-2xl" />
      <div className="mt-3.5 flex flex-col gap-2 px-0.5">
        <div className="skeleton-shimmer h-3 w-20 rounded-md" />
        <div className="skeleton-shimmer h-4 w-3/4 rounded-md" />
        <div className="skeleton-shimmer mt-3 h-10 rounded-full" />
      </div>
    </li>
  );
}
