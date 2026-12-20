import clsx from "clsx";
import Link from "next/link";
import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "accent";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-fg hover:bg-primary-hover shadow-sm",
  secondary: "bg-surface text-fg border border-border hover:bg-surface-alt",
  ghost: "bg-transparent text-fg hover:bg-surface-alt",
  danger: "bg-danger text-primary-fg hover:opacity-90",
  accent: "bg-accent text-accent-fg hover:opacity-90 shadow-sm",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-touch px-4 text-base gap-2",
  lg: "h-14 px-6 text-lg gap-2",
};

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  full?: boolean;
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "primary", size = "md", full, loading, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={clsx(
        "inline-flex items-center justify-center rounded-md font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        full && "w-full",
        className,
      )}
      {...rest}
    >
      {loading && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
});

/** Anchor/Link styled exactly like <Button>; avoids invalid <a><button> nesting. */
export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  full,
  external,
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  size?: Size;
  full?: boolean;
  external?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const cls = clsx(
    "inline-flex items-center justify-center rounded-md font-semibold transition active:scale-[0.98]",
    variants[variant],
    sizes[size],
    full && "w-full",
    className,
  );
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>
      {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}
