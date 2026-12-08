interface BrandLogoProps {
  name?: string;
  subtitle?: string;
  compact?: boolean;
}

export function BrandLogo({
  name = "Nursyifa Project",
  subtitle,
  compact = false,
}: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-sm shadow-emerald-600/25 ring-1 ring-emerald-400/30">
        <svg
          viewBox="0 0 28 28"
          className="h-5 w-5 text-white"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M7 20V8L15.5 18.2V8"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20.5" cy="18.5" r="2.5" fill="currentColor" />
          <path
            d="M20.5 8V13"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight">
          <span className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
            {name}
          </span>
          {subtitle && (
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
