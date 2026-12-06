import {
  BatteryCharging,
  Headphones,
  Laptop,
  Package,
  PlugZap,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

type CategoryStyle = { label: string; icon: LucideIcon; tile: string; iconClass: string };

// Class names are written out in full so Tailwind can find them.
const STYLES: Record<string, CategoryStyle> = {
  phones: { label: "Phones", icon: Smartphone, tile: "bg-sky-50", iconClass: "text-sky-600" },
  laptops: { label: "Laptops", icon: Laptop, tile: "bg-slate-100", iconClass: "text-slate-600" },
  headphones: {
    label: "Headphones",
    icon: Headphones,
    tile: "bg-amber-50",
    iconClass: "text-amber-600",
  },
  chargers: { label: "Chargers", icon: PlugZap, tile: "bg-emerald-50", iconClass: "text-emerald-600" },
  "power-banks": {
    label: "Power banks",
    icon: BatteryCharging,
    tile: "bg-rose-50",
    iconClass: "text-rose-600",
  },
};

export function categoryStyle(category: string): CategoryStyle {
  return (
    STYLES[category] ?? {
      label: category.charAt(0).toUpperCase() + category.slice(1).replace("-", " "),
      icon: Package,
      tile: "bg-neutral-100",
      iconClass: "text-neutral-500",
    }
  );
}
