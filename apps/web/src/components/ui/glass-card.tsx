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
        "rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl",
        "shadow-[0_8px_32px_rgba(0,0,0,0.12)]",
        hover && "transition-all duration-300 hover:border-white/20 hover:bg-white/[0.07]",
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
    <GlassCard className="p-5" hover>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-zinc-400">{label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-white">{value}</p>
          {change && (
            <p className={cn("mt-1 text-xs font-medium", positive ? "text-emerald-400" : "text-red-400")}>
              {change}
            </p>
          )}
        </div>
        {icon && (
          <div className="rounded-xl bg-white/5 p-2.5 text-zinc-400">{icon}</div>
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
    buy: "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
    sell: "bg-red-500/10 border-red-500/30 text-red-400",
    hold: "bg-amber-500/10 border-amber-500/30 text-amber-400",
    default: "bg-white/5 border-white/10 text-zinc-300",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", variants[variant])}>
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
    primary: "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25",
    secondary: "bg-white/10 hover:bg-white/15 text-white border border-white/10",
    ghost: "hover:bg-white/5 text-zinc-300",
    danger: "bg-red-600/80 hover:bg-red-500 text-white",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant], sizes[size], className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
