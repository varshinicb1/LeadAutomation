import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Lead } from "@workspace/api-client-react";

export function StatusBadge({ status, className }: { status: Lead["status"], className?: string }) {
  const variantMap: Record<string, string> = {
    new: "bg-muted text-muted-foreground hover:bg-muted",
    contacted: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 hover:bg-blue-100",
    replied: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 hover:bg-yellow-100",
    converted: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 hover:bg-green-100",
    optout: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-100",
  };

  const labelMap: Record<string, string> = {
    new: "New",
    contacted: "Contacted",
    replied: "Replied",
    converted: "Converted",
    optout: "Opted Out",
  };

  return (
    <Badge className={cn("font-medium shadow-none border-transparent", variantMap[status], className)}>
      {labelMap[status] || status}
    </Badge>
  );
}
