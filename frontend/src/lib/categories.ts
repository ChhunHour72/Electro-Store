import {
  BatteryCharging,
  Headphones,
  Laptop,
  Package,
  PlugZap,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

type CategoryStyle = { label: string; icon: LucideIcon };

const STYLES: Record<string, CategoryStyle> = {
  phones: { label: "Phones", icon: Smartphone },
  laptops: { label: "Laptops", icon: Laptop },
  headphones: { label: "Headphones", icon: Headphones },
  chargers: { label: "Chargers", icon: PlugZap },
  "power-banks": { label: "Power banks", icon: BatteryCharging },
};

export function categoryStyle(category: string): CategoryStyle {
  return (
    STYLES[category] ?? {
      label: category.charAt(0).toUpperCase() + category.slice(1).replace("-", " "),
      icon: Package,
    }
  );
}
