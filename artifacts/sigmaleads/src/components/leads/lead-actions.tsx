import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, ShieldBan, ExternalLink, MapPin, CheckCircle, Mail, Phone, Clock, MessageSquare, XCircle } from "lucide-react";
import { useUpdateLeadStatus, useBlacklistLead, getGetLeadsQueryKey, getGetStatsQueryKey } from "@workspace/api-client-react";
import type { Lead } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export function LeadActions({ lead }: { lead: Lead }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isBlacklistOpen, setIsBlacklistOpen] = useState(false);
  const [blacklistReason, setBlacklistReason] = useState("");

  const updateStatus = useUpdateLeadStatus({
    mutation: {
      onSuccess: () => {
        toast({ title: "Status updated" });
        queryClient.invalidateQueries({ queryKey: getGetLeadsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to update status", variant: "destructive" });
      }
    }
  });

  const blacklist = useBlacklistLead({
    mutation: {
      onSuccess: () => {
        toast({ title: "Lead blacklisted" });
        setIsBlacklistOpen(false);
        setBlacklistReason("");
        queryClient.invalidateQueries({ queryKey: getGetLeadsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to blacklist lead", variant: "destructive" });
      }
    }
  });

  const handleStatusChange = (status: "new" | "contacted" | "replied" | "converted" | "optout") => {
    updateStatus.mutate({ id: lead.id, data: { status } });
  };

  const handleBlacklist = () => {
    if (!blacklistReason.trim()) {
      toast({ title: "Reason required", variant: "destructive" });
      return;
    }
    blacklist.mutate({ id: lead.id, data: { reason: blacklistReason } });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[200px]">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <CheckCircle className="mr-2 h-4 w-4 text-muted-foreground" />
              Update Status
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={() => handleStatusChange("new")}>
                <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                New
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange("contacted")}>
                <Mail className="mr-2 h-4 w-4 text-blue-500" />
                Contacted
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange("replied")}>
                <MessageSquare className="mr-2 h-4 w-4 text-yellow-500" />
                Replied
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange("converted")}>
                <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                Converted
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange("optout")}>
                <XCircle className="mr-2 h-4 w-4 text-gray-500" />
                Opted Out
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          <DropdownMenuSeparator />
          
          {lead.website && (
            <DropdownMenuItem onClick={() => window.open(lead.website!.startsWith('http') ? lead.website! : `https://${lead.website}`, '_blank')}>
              <ExternalLink className="mr-2 h-4 w-4 text-muted-foreground" />
              Visit Website
            </DropdownMenuItem>
          )}
          
          <DropdownMenuItem onClick={() => {
            const query = encodeURIComponent(`${lead.name} ${lead.city} ${lead.state || ''}`);
            window.open(`https://www.google.com/search?q=${query}`, '_blank');
          }}>
            <Search className="mr-2 h-4 w-4 text-muted-foreground" />
            Google Search
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          
          <DropdownMenuItem 
            className="text-destructive focus:text-destructive" 
            onClick={() => setIsBlacklistOpen(true)}
          >
            <ShieldBan className="mr-2 h-4 w-4" />
            Blacklist Lead
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isBlacklistOpen} onOpenChange={setIsBlacklistOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Blacklist Lead</DialogTitle>
            <DialogDescription>
              Are you sure you want to blacklist <strong>{lead.name}</strong>? They will be removed from your active leads and won't be scraped again.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea 
              placeholder="Reason for blacklisting (e.g., closed business, no longer interested, hostile response)"
              value={blacklistReason}
              onChange={(e) => setBlacklistReason(e.target.value)}
              className="min-h-[100px]"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBlacklistOpen(false)} disabled={blacklist.isPending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleBlacklist} disabled={blacklist.isPending}>
              {blacklist.isPending ? "Blacklisting..." : "Confirm Blacklist"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Search({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
