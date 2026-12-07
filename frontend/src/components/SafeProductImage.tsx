import { useState } from "react";
import { categoryStyle } from "../lib/categories";
import { cn } from "../lib/cn";

interface SafeProductImageProps {
  src?: string | null;
  alt: string;
  category: string;
  className?: string;
  imgClassName?: string;
  compact?: boolean;
}

export function SafeProductImage({
  src,
  alt,
  category,
  className = "",
  imgClassName = "",
  compact = false,
}: SafeProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const cleanSrc = src?.trim() || "";
  const hasValidSrc = Boolean(cleanSrc.length > 0 && failedSrc !== cleanSrc);
  const { icon: Icon } = categoryStyle(category);

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-[#F5F5F7]",
        className,
      )}
    >
      {hasValidSrc ? (
        <img
          src={cleanSrc}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(cleanSrc)}
          className={cn(
            "h-full w-full object-cover transition-transform duration-300 ease-out",
            imgClassName,
          )}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1.5 text-[#9CA3AF]">
          <Icon
            aria-hidden="true"
            className={compact ? "size-5 text-[#9CA3AF]" : "size-8 text-[#9CA3AF]"}
            strokeWidth={1.35}
          />
          {!compact && (
            <span className="text-[11px] font-medium tracking-wide">No preview</span>
          )}
        </div>
      )}
    </div>
  );
}
