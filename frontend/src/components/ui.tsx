import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { ApiError } from "../api";
import { cn } from "../lib/cn";

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const buttonVariants = {
  primary: "bg-accent text-canvas hover:bg-accent/85",
  secondary: "border border-line bg-raised text-fg hover:border-line-strong",
  ghost: "text-muted hover:bg-raised hover:text-fg",
};

const buttonSizes = {
  md: "h-9 gap-1.5 px-3.5",
  sm: "h-7 gap-1 px-2",
  icon: "size-7",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
};

export function Button({ variant = "primary", size = "md", className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-sm text-sm font-medium",
        "transition-colors duration-150 ease-out",
        "disabled:pointer-events-none disabled:opacity-40",
        focusRing,
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-sm border border-line bg-raised px-3 text-sm text-fg",
        "placeholder:text-muted/70 hover:border-line-strong",
        focusRing,
        className,
      )}
      {...props}
    />
  );
}

/** A 1px bordered surface; `ticks` adds amber corner marks. */
export function Panel({
  className,
  ticks = false,
  children,
}: {
  className?: string;
  ticks?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("relative rounded-sm border border-line bg-surface", className)}>
      {ticks && <CornerTicks />}
      {children}
    </div>
  );
}

function CornerTicks() {
  const tick = "pointer-events-none absolute size-2 border-accent";
  return (
    <>
      <span aria-hidden="true" className={cn(tick, "-top-px -left-px border-t border-l")} />
      <span aria-hidden="true" className={cn(tick, "-top-px -right-px border-t border-r")} />
      <span aria-hidden="true" className={cn(tick, "-bottom-px -left-px border-b border-l")} />
      <span aria-hidden="true" className={cn(tick, "-right-px -bottom-px border-r border-b")} />
    </>
  );
}

/** Monospace uppercase label, e.g. CAT // PHONES. */
export function Micro({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cn("micro text-muted", className)}>{children}</span>;
}

export function SectionTitle({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      {label && <Micro>{label}</Micro>}
      <h2 className="text-base font-semibold text-balance">{children}</h2>
    </div>
  );
}

/** An error shown where the action happened, with the id to look up in Grafana. */
export function ErrorText({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "Something went wrong";
  const requestId = error instanceof ApiError ? error.requestId : null;
  return (
    <p role="alert" className="text-sm text-pretty text-red-400">
      {message}
      {requestId && (
        <span className="micro mt-1 block text-red-400/70">Request ID // {requestId}</span>
      )}
    </p>
  );
}
