import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import { ApiError } from "../api";
import { cn } from "../lib/cn";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const buttonVariants = {
  primary: "bg-neutral-900 text-white hover:bg-neutral-800",
  secondary: "bg-white text-neutral-900 ring-1 ring-neutral-200 hover:bg-neutral-50",
  ghost: "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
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
        "inline-flex shrink-0 items-center justify-center rounded-lg text-sm font-medium",
        "disabled:pointer-events-none disabled:opacity-50",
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
        "h-9 w-full rounded-lg bg-white px-3 text-sm ring-1 ring-neutral-200 placeholder:text-neutral-400",
        focusRing,
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-xl bg-white shadow-2xs ring-1 ring-neutral-200", className)}>
      {children}
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-base font-semibold text-balance">{children}</h2>;
}

/** An error shown where the action happened, with the id to look up in Grafana. */
export function ErrorText({ error }: { error: unknown }) {
  const message = error instanceof Error ? error.message : "Something went wrong";
  const requestId = error instanceof ApiError ? error.requestId : null;
  return (
    <p role="alert" className="text-sm text-pretty text-red-700">
      {message}
      {requestId && (
        <span className="mt-0.5 block font-mono text-xs text-red-600/80">
          Request ID {requestId}
        </span>
      )}
    </p>
  );
}
