import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, Activity, Settings, PlusSquare, Bot } from "lucide-react";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Overview", icon: LayoutDashboard },
    { href: "/leads", label: "Leads", icon: Users },
    { href: "/scrape", label: "Scrape", icon: PlusSquare },
    { href: "/bot", label: "WhatsApp Bot", icon: Bot },
  ];

  return (
    <div className="w-64 border-r border-border bg-card flex flex-col h-full shrink-0">
      <div className="h-14 border-b border-border flex items-center px-6">
        <div className="flex items-center gap-2 text-primary font-bold tracking-tight">
          <Activity className="w-5 h-5" />
          <span>SIGMALEADS</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-3">
          <div className="px-3 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Menu
          </div>
          {links.map((link) => {
            const Icon = link.icon;
            const active = location === link.href;
            return (
              <Link key={link.href} href={link.href} className="block">
                <span
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {link.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md transition-colors cursor-pointer">
          <Settings className="w-4 h-4" />
          Settings
        </div>
      </div>
    </div>
  );
}
