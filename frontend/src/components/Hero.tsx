import { Boxes, History, PackageCheck } from "lucide-react";
import { categoryStyle } from "../lib/categories";

type Props = { categories: string[]; onShop: (category: string) => void };

export function Hero({ categories, onShop }: Props) {
  return (
    <section className="overflow-hidden rounded-2xl bg-neutral-900 text-white">
      <div className="flex flex-col gap-8 p-6 sm:p-10">
        <div className="flex max-w-xl flex-col gap-3">
          <p className="text-sm font-medium text-blue-400">Electronics store</p>
          <h1 className="text-3xl font-semibold text-balance sm:text-4xl">
            Phones, laptops and audio gear you'll actually use
          </h1>
          <p className="text-pretty text-neutral-300">
            Apple, Samsung, Sony, Anker and more, with live stock so you always know what's
            available.
          </p>
        </div>

        {categories.length > 0 && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => {
              const { label, icon: Icon } = categoryStyle(category);
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onShop(category)}
                  className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-3 text-left text-sm font-medium hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                >
                  <Icon aria-hidden="true" className="size-5 text-blue-300" />
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <ul className="grid grid-cols-1 gap-3 border-t border-white/10 px-6 py-4 text-sm text-neutral-300 sm:grid-cols-3 sm:px-10">
        <li className="flex items-center gap-2">
          <Boxes aria-hidden="true" className="size-4 text-blue-300" />
          Live stock levels
        </li>
        <li className="flex items-center gap-2">
          <PackageCheck aria-hidden="true" className="size-4 text-blue-300" />
          Stock reserved the moment you order
        </li>
        <li className="flex items-center gap-2">
          <History aria-hidden="true" className="size-4 text-blue-300" />
          Order history for every customer
        </li>
      </ul>
    </section>
  );
}
