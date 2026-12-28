import { CREDIT_LINE, FULL_NAME } from "@/config/brand";

export function CreditFooter() {
  const rest = CREDIT_LINE.startsWith(FULL_NAME) ? CREDIT_LINE.slice(FULL_NAME.length) : "";

  return (
    <footer className="no-print border-t border-border py-3.5 px-4 sm:px-6 text-left text-[12px] text-muted-foreground">
      <p className="max-w-[1200px] mx-auto leading-relaxed">
        <span className="font-semibold text-foreground">{FULL_NAME}</span>
        {rest}
      </p>
    </footer>
  );
}
