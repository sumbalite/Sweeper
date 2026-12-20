import clsx from "clsx";

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      className={clsx("inline-block size-6 animate-spin rounded-full border-2 border-primary border-t-transparent", className)}
    />
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="animate-pop flex flex-col items-center gap-2 px-6 py-12 text-center">
      {icon && <div className="text-muted">{icon}</div>}
      <p className="text-lg font-semibold text-fg">{title}</p>
      {text && <p className="text-sm text-muted">{text}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  icon,
  tone = "primary",
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "primary" | "info" | "warning" | "success";
}) {
  const toneCls = {
    primary: "bg-primary-soft text-primary",
    info: "bg-info-soft text-info",
    warning: "bg-warning-soft text-warning",
    success: "bg-success-soft text-success",
  }[tone];
  return (
    <div className="rounded-lg border border-border bg-surface p-3 shadow-sm">
      <div className="flex items-center gap-2">
        {icon && <span className={clsx("grid size-8 place-items-center rounded-full", toneCls)}>{icon}</span>}
        <span className="text-xs font-medium text-muted">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-bold text-fg">{value}</div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  right,
  back,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  back?: React.ReactNode;
}) {
  return (
    <header className="flex items-start gap-2 px-4 pb-2 pt-5">
      {back}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-2xl font-bold text-fg">{title}</h1>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={clsx("h-2 overflow-hidden rounded-full bg-surface-alt", className)}>
      <div
        className="h-full rounded-full bg-primary transition-all"
        style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }}
      />
    </div>
  );
}
