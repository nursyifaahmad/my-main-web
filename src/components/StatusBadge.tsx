import type { ProjectStatus } from "@/lib/types";

interface StatusBadgeProps {
  status: ProjectStatus;
  size?: "sm" | "md";
}

const STATUS_CONFIG: Record<
  ProjectStatus,
  {
    label: string;
    wrapper: string;
    dot: string;
    pulse: boolean;
  }
> = {
  live: {
    label: "Live",
    wrapper:
      "bg-emerald-500/12 text-emerald-700 ring-1 ring-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30",
    dot: "bg-emerald-500 dark:bg-emerald-400",
    pulse: true,
  },
  beta: {
    label: "Beta",
    wrapper:
      "bg-amber-500/12 text-amber-700 ring-1 ring-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30",
    dot: "bg-amber-500 dark:bg-amber-400",
    pulse: false,
  },
  maintenance: {
    label: "Maintenance",
    wrapper:
      "bg-slate-500/12 text-slate-700 ring-1 ring-slate-500/25 dark:bg-slate-500/20 dark:text-slate-300 dark:ring-slate-400/30",
    dot: "bg-slate-500 dark:bg-slate-400",
    pulse: false,
  },
};

export function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.live;
  const padding =
    size === "md" ? "px-2.5 py-1 text-xs" : "px-2 py-0.5 text-[11px]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold tracking-wide backdrop-blur-md ${padding} ${cfg.wrapper}`}
    >
      <span className="relative flex h-2 w-2">
        {cfg.pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${cfg.dot}`}
          />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${cfg.dot}`} />
      </span>
      {cfg.label}
    </span>
  );
}
