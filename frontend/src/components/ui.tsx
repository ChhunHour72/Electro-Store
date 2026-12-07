import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { ApiError } from "../api";
import { cn } from "../lib/cn";

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const buttonVariants = {
  primary: "bg-fg text-white hover:bg-fg/85",
  secondary: "border border-line bg-surface text-fg hover:border-line-strong hover:bg-raised",
  ghost: "text-muted hover:bg-raised hover:text-fg",
};

const buttonSizes = {
  md: "h-10 gap-2 px-4",
  sm: "h-8 gap-1.5 px-3 text-xs",
  icon: "size-8",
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
        "inline-flex shrink-0 items-center justify-center rounded-full text-sm font-medium",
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
        "h-10 w-full rounded-full border border-line bg-raised px-4 text-sm text-fg",
        "placeholder:text-muted/70 hover:border-line-strong focus:bg-surface",
        focusRing,
        className,
      )}
      {...props}
    />
  );
}

/** A white surface with a hairline border. */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-2xl border border-line bg-surface", className)}>{children}</div>
  );
}

/** Small muted label, e.g. a brand name or a column heading. */
export function Micro({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cn("micro text-muted", className)}>{children}</span>;
}

const badgeTones = {
  neutral: "border-line bg-raised text-muted",
  ok: "border-emerald-200 bg-emerald-50 text-ok",
  warn: "border-orange-200 bg-orange-50 text-warn",
};

/** A small pill, optionally with a status dot. */
export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
}: {
  tone?: keyof typeof badgeTones;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        badgeTones[tone],
        className,
      )}
    >
      {dot && <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function SectionTitle({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      {label && <Micro>{label}</Micro>}
      <h2 className="text-lg font-semibold text-balance">{children}</h2>
    </div>
  );
}

/** An error shown where the action happened, with the id to look up in Grafana. */
export function ErrorText({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "Something went wrong";
  const requestId = error instanceof ApiError ? error.requestId : null;
  return (
    <p role="alert" className="text-sm text-pretty text-red-600">
      {message}
      {requestId && (
        <span className="mt-1 block font-mono text-xs text-red-600/75">
          Request ID: {requestId}
        </span>
      )}
    </p>
  );
}
