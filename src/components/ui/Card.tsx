import clsx from "clsx";

export function Card({
  className,
  children,
  as: Tag = "div",
  ...rest
}: React.HTMLAttributes<HTMLElement> & { as?: "div" | "section" | "article" }) {
  return (
    <Tag className={clsx("rounded-lg border border-border bg-surface p-4 shadow-sm", className)} {...rest}>
      {children}
    </Tag>
  );
}
