import { cn } from "@/lib/utils";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export function GlassCard({ children, className, hover = false }: GlassCardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card",
        hover && "transition-colors duration-200 hover:border-accent/30 hover:bg-surface",
        className
      )}
    >
      {children}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  change?: string;
  positive?: boolean;
  icon?: React.ReactNode;
}

export function StatCard({ label, value, change, positive, icon }: StatCardProps) {
  return (
    <GlassCard className="p-4" hover>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-foreground">{value}</p>
          {change && (
            <p className={cn("mt-1.5 text-xs", positive ? "text-emerald-400" : "text-red-400")}>
              {change}
            </p>
          )}
        </div>
        {icon && (
          <div className="rounded-md border border-border bg-surface p-2 text-lilac">{icon}</div>
        )}
      </div>
    </GlassCard>
  );
}

interface BadgeProps {
  children: React.ReactNode;
  variant?: "buy" | "sell" | "hold" | "default";
}

export function Badge({ children, variant = "default" }: BadgeProps) {
  const variants = {
    buy: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
    sell: "border-red-500/30 bg-red-500/10 text-red-400",
    hold: "border-amber-500/30 bg-amber-500/10 text-amber-400",
    default: "border-border bg-surface text-foreground/80",
  };
  return (
    <span className={cn("inline-flex items-center rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide", variants[variant])}>
      {children}
    </span>
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function Button({ className, variant = "primary", size = "md", children, ...props }: ButtonProps) {
  const variants = {
    primary: "btn-gradient shadow-lg shadow-purple-500/20",
    secondary: "border border-border bg-surface text-foreground hover:border-accent/40",
    ghost: "text-muted hover:bg-surface hover:text-foreground",
    danger: "bg-red-600 text-white hover:bg-red-500",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all duration-150",
        "disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant], sizes[size], className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
