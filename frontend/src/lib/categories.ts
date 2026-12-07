import {
  BatteryCharging,
  Headphones,
  Laptop,
  Package,
  PlugZap,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

type CategoryStyle = { label: string; subtitle: string; icon: LucideIcon };

const STYLES: Record<string, CategoryStyle> = {
  phones: { label: "Phones", subtitle: "Flagship smartphones", icon: Smartphone },
  laptops: { label: "Laptops", subtitle: "Workstations & ultrabooks", icon: Laptop },
  headphones: { label: "Headphones", subtitle: "ANC & studio audio", icon: Headphones },
  chargers: { label: "Chargers", subtitle: "GaN USB-C power adapters", icon: PlugZap },
  "power-banks": {
    label: "Power banks",
    subtitle: "Portable fast-charge cells",
    icon: BatteryCharging,
  },
};

export function categoryStyle(category: string): CategoryStyle {
  return (
    STYLES[category] ?? {
      label: category.charAt(0).toUpperCase() + category.slice(1).replace(/[-_]+/g, " "),
      subtitle: "Specialty electronics",
      icon: Package,
    }
  );
}
