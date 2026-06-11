import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function PainScoreBadge({ score, className }: { score: number, className?: string }) {
  let colorClass = "";
  let label = "";

  if (score >= 7) {
    colorClass = "bg-destructive/10 text-destructive dark:bg-destructive/20 hover:bg-destructive/10";
    label = "HOT";
  } else if (score >= 4) {
    colorClass = "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400 hover:bg-orange-100";
    label = "WARM";
  } else {
    colorClass = "bg-muted text-muted-foreground hover:bg-muted";
    label = "LOW";
  }

  return (
    <Badge variant="outline" className={cn("font-bold font-mono text-xs gap-1.5 py-0.5", colorClass, className)}>
      <span>{score}/10</span>
      <span className="opacity-70 font-sans tracking-widest text-[0.65rem]">{label}</span>
    </Badge>
  );
}
