import { BRAND_NAME, BRAND_SUB } from "@/config/brand";
import { cn } from "@/lib/utils";

export function Logo({
  size = "md",
  showWordmark = true,
  className,
}: {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
}) {
  const px = size === "sm" ? 30 : size === "lg" ? 42 : 36;
  const wordmarkClass = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <span className={cn("inline-flex items-center gap-2.5 whitespace-nowrap shrink-0", className)}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 shadow-sm rounded-[10px]"
      >
        <defs>
          <linearGradient
            id="insight-logo-grad"
            x1="0"
            y1="0"
            x2="40"
            y2="40"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#1B1F6B" />
            <stop offset="52%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#insight-logo-grad)" />
        {/* White lens ring */}
        <circle cx="19" cy="19" r="9.5" stroke="#FFFFFF" strokeWidth="2.5" />
        {/* Lens handle */}
        <path d="M26 26L31 31" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        {/* Check mark inside lens */}
        <path
          d="M15.2 19.2L17.8 21.8L23 16.4"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span className="inline-flex flex-col leading-none">
          <span
            className={cn(
              "font-display font-semibold tracking-tight text-foreground",
              wordmarkClass,
            )}
          >
            {BRAND_NAME}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B5CF6] mt-0.5">
            {BRAND_SUB.toUpperCase()}
          </span>
        </span>
      )}
    </span>
  );
}
