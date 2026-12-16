import { cn } from "../lib/utils";
import { DEMO_NOTICE, PRICING_NOTICE } from "../lib/demo-data";

interface DemoNoticeProps {
  showPricingNotice?: boolean;
  className?: string;
}

export function DemoNotice({ showPricingNotice = false, className }: DemoNoticeProps) {
  return (
    <div className={cn("mt-8 p-4 rounded-lg bg-navy-800/50 border border-navy-700", className)}>
      <p className="text-sm text-navy-400 text-center">
        <strong>Demo Data Notice:</strong> {DEMO_NOTICE}
      </p>
      {showPricingNotice && (
        <p className="mt-2 text-xs text-navy-500 text-center">{PRICING_NOTICE}</p>
      )}
    </div>
  );
}
