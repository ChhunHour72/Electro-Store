import { ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import type { FormEvent } from "react";
import type { Product } from "../api";
import { categoryStyle } from "../lib/categories";
import { cn } from "../lib/cn";
import { formatPrice } from "../lib/format";
import { Badge, Button, focusRing } from "./ui";

const SAMPLE_QUERIES = [
  "Sony WH-1000XM5",
  "MacBook Air M3",
  "65W GaN Charger",
  "Samsung Galaxy S24",
];

type Props = {
  products: Product[] | null;
  query: string;
  onQueryChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  onShop: (category: string) => void;
  onBrowseAll: () => void;
};

export function Hero({
  products,
  query,
  onQueryChange,
  onSearchSubmit,
  onShop,
  onBrowseAll,
}: Props) {
  const statsByCategory = new Map<
    string,
    { count: number; minPrice: number; maxPrice: number }
  >();
  for (const p of products ?? []) {
    const price = Number(p.price);
    const prev = statsByCategory.get(p.category);
    if (!prev) {
      statsByCategory.set(p.category, { count: 1, minPrice: price, maxPrice: price });
    } else {
      prev.count += 1;
      prev.minPrice = Math.min(prev.minPrice, price);
      prev.maxPrice = Math.max(prev.maxPrice, price);
    }
  }
  const categories = [...statsByCategory.keys()].sort();
  const inStock = (products ?? []).filter((p) => p.stock > 0).length;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSearchSubmit(query);
  }

  return (
    <div className="flex flex-col">
      {/* EDITORIAL MINIMALIST HERO (full-bleed studio backdrop) */}
      <section
        aria-labelledby="hero-title"
        className="relative overflow-hidden border-b border-[#E5E7EB]/80 bg-[#F6F6F4]"
      >
        <img
          src="/hero-bg.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-white/10 to-white sm:from-white/15 sm:via-transparent sm:to-white/95"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 flex items-center justify-center gap-2">
              <Badge tone="ok" dot className="bg-white/90 shadow-xs backdrop-blur-xs">
                {products === null
                  ? "Checking live inventory"
                  : `${inStock} of ${products.length} verified devices in stock`}
              </Badge>
            </div>

            <h1
              id="hero-title"
              className="font-display text-4xl font-semibold tracking-tight text-balance text-[#111315] sm:text-5xl lg:text-6xl"
            >
              Find the right electronics, effortlessly.
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-pretty text-[#6B7280] sm:text-lg">
              Apple, Samsung, Sony, Anker and more — curated studio hardware with real-time stock
              reservation and instant checkout.
            </p>
          </div>

          {/* FLOATING PILL COMMAND SEARCH BAR */}
          <div className="mx-auto mt-10 w-full max-w-3xl space-y-4">
            <form onSubmit={handleSubmit}>
              <div className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white p-2 shadow-[0_8px_30px_rgba(17,19,21,0.06)] transition-all duration-150 focus-within:border-[#111315]/35 focus-within:shadow-[0_10px_36px_rgba(17,19,21,0.09)]">
                <div className="relative flex flex-1 items-center">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none ml-3.5 size-4 shrink-0 text-[#9CA3AF]"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder='Search hardware ("Sony WH-1000XM5", "MacBook", "GaN charger")…'
                    aria-label="Search electronics catalog"
                    className="h-11 w-full bg-transparent pr-8 pl-3 text-sm text-[#111315] placeholder:text-[#9CA3AF] focus:outline-none sm:text-[15px]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => onQueryChange("")}
                      aria-label="Clear search"
                      className="absolute right-2 inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-[#9CA3AF] hover:bg-[#F3F4F6] hover:text-[#111315]"
                    >
                      <X className="size-3.5" strokeWidth={1.75} />
                    </button>
                  )}
                </div>

                <Button type="submit" variant="primary" className="h-11 shrink-0 px-5">
                  <span>Search</span>
                  <ArrowRight aria-hidden="true" className="size-3.5" strokeWidth={2} />
                </Button>
              </div>
            </form>

            {/* Quick sample search pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {SAMPLE_QUERIES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    onQueryChange(sample);
                    onSearchSubmit(sample);
                  }}
                  className={cn(
                    "cursor-pointer rounded-full border border-[#E5E7EB] bg-[#FAFAFB]/95 px-3 py-1 text-xs text-[#4B5563] transition-colors hover:border-[#9CA3AF] hover:bg-white hover:text-[#111315]",
                    focusRing,
                  )}
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SHOP BY CATEGORY — CLEAN STUDIO TILES */}
      {categories.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111315] sm:text-3xl">
                Shop by category
              </h2>
              <p className="mt-1 text-sm text-[#6B7280]">
                Explore curated hardware lines with live inventory counts.
              </p>
            </div>
            <button
              type="button"
              onClick={onBrowseAll}
              className={cn(
                "hidden cursor-pointer items-center gap-1.5 rounded-full text-sm font-medium text-[#111315] hover:underline sm:inline-flex",
                focusRing,
              )}
            >
              View full catalog
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => {
              const { label, subtitle, icon: Icon } = categoryStyle(category);
              const stat = statsByCategory.get(category)!;
              const priceRange =
                stat.minPrice === stat.maxPrice
                  ? formatPrice(stat.minPrice)
                  : `${formatPrice(stat.minPrice)} – ${formatPrice(stat.maxPrice)}`;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onShop(category)}
                  className={cn(
                    "group flex cursor-pointer flex-col justify-between rounded-2xl bg-[#F5F5F7] p-5 text-left transition-colors duration-200 hover:bg-[#ECEEF1]",
                    focusRing,
                  )}
                >
                  <div className="flex items-start justify-between">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-white shadow-xs">
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.65}
                        className="size-5 text-[#111315]"
                      />
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-4 text-[#9CA3AF] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#111315]"
                      strokeWidth={1.75}
                    />
                  </div>

                  <div className="mt-8">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-[#111315]">
                        {label}
                      </h3>
                      <span className="font-mono text-xs text-[#6B7280] tabular-nums">
                        {stat.count}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#6B7280]" title={subtitle}>
                      {priceRange}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
