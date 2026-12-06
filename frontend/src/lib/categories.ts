import {
  BatteryCharging,
  Headphones,
  Laptop,
  Package,
  PlugZap,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

type CategoryStyle = { label: string; icon: LucideIcon; iconClass: string };

// Class names are written out in full so Tailwind can find them.
const STYLES: Record<string, CategoryStyle> = {
  phones: { label: "Phones", icon: Smartphone, iconClass: "text-signal" },
  laptops: { label: "Laptops", icon: Laptop, iconClass: "text-slate-300" },
  headphones: { label: "Headphones", icon: Headphones, iconClass: "text-accent" },
  chargers: { label: "Chargers", icon: PlugZap, iconClass: "text-ok" },
  "power-banks": { label: "Power banks", icon: BatteryCharging, iconClass: "text-rose-400" },
};

export function categoryStyle(category: string): CategoryStyle {
  return (
    STYLES[category] ?? {
      label: category.charAt(0).toUpperCase() + category.slice(1).replace("-", " "),
      icon: Package,
      iconClass: "text-muted",
    }
  );
}
