import { useState } from "react";
import { useGetLeads, getGetLeadsQueryKey, useGetCities, getGetCitiesQueryKey, useGetCountries, getGetCountriesQueryKey } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/leads/status-badge";
import { PainScoreBadge } from "@/components/leads/pain-score-badge";
import { LeadActions } from "@/components/leads/lead-actions";
import { Globe, MapPin, Search, Phone, Star, AlertCircle, ChevronLeft, ChevronRight, SlashSquare, Flag } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/use-debounce";
import { Link } from "wouter";

export default function Leads() {
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  
  const [status, setStatus] = useState<string>("all");
  const [country, setCountry] = useState<string>("all");
  const [city, setCity] = useState<string>("all");
  const [minPainScore, setMinPainScore] = useState<string>("all");
  const [noWebsiteOnly, setNoWebsiteOnly] = useState(false);
  const [hasPhoneOnly, setHasPhoneOnly] = useState(false);

  // Parse filters for API
  const queryParams = {
    limit,
    offset: (page - 1) * limit,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(status !== "all" ? { status: status as any } : {}),
    ...(country !== "all" ? { country } : {}),
    ...(city !== "all" ? { city } : {}),
    ...(minPainScore !== "all" ? { minPainScore: parseInt(minPainScore) } : {}),
    ...(noWebsiteOnly ? { hasWebsite: false } : {}),
    ...(hasPhoneOnly ? { hasPhone: true } : {}),
  };

  const { data, isLoading, isFetching } = useGetLeads(queryParams, {
    query: { 
      queryKey: getGetLeadsQueryKey(queryParams),
    }
  });

  const { data: citiesData } = useGetCities({
    query: { queryKey: getGetCitiesQueryKey() }
  });

  const { data: countriesData } = useGetCountries({
    query: { queryKey: getGetCountriesQueryKey() }
  });

  // Filter cities by selected country
  const filteredCities = country !== "all"
    ? citiesData?.filter(c => c.country === country)
    : citiesData;

  const totalPages = data?.total ? Math.ceil(data.total / limit) : 0;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background">
      <div className="px-6 py-4 border-b border-border bg-card shrink-0 z-10 flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leads Database</h1>
          <p className="text-sm text-muted-foreground">Manage and filter your scraped leads.</p>
        </div>
        
        <div className="flex items-center gap-2 text-sm font-medium">
          <div className="px-3 py-1.5 bg-primary/10 text-primary rounded-md border border-primary/20">
            {isLoading ? "..." : data?.total.toLocaleString() || 0} Total Results
          </div>
        </div>
      </div>

      <div className="px-6 py-3 border-b border-border bg-muted/30 shrink-0 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-[300px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search name, phone..." 
            className="pl-9 h-9 bg-background" 
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-[140px] bg-background">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="contacted">Contacted</SelectItem>
            <SelectItem value="replied">Replied</SelectItem>
            <SelectItem value="converted">Converted</SelectItem>
            <SelectItem value="optout">Opted Out</SelectItem>
          </SelectContent>
        </Select>

        <Select value={country} onValueChange={(v) => { setCountry(v); setCity("all"); setPage(1); }}>
          <SelectTrigger className="h-9 w-[170px] bg-background">
            <Flag className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Country" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Countries</SelectItem>
            {countriesData?.map((c) => (
              <SelectItem key={c.country} value={c.country}>
                {c.country} ({c.count.toLocaleString()})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={city} onValueChange={(v) => { setCity(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-[160px] bg-background">
            <SelectValue placeholder="City" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Cities</SelectItem>
            {filteredCities?.map((c) => (
              <SelectItem key={c.city} value={c.city}>{c.city} ({c.count.toLocaleString()})</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={minPainScore} onValueChange={(v) => { setMinPainScore(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-[150px] bg-background">
            <SelectValue placeholder="Pain Score" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any Score</SelectItem>
            <SelectItem value="4">Warm & Hot (4+)</SelectItem>
            <SelectItem value="7">Hot Only (7+)</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center space-x-2 bg-background px-3 h-9 rounded-md border">
          <Switch 
            id="no-website" 
            checked={noWebsiteOnly} 
            onCheckedChange={(c) => { setNoWebsiteOnly(c); setPage(1); }} 
          />
          <Label htmlFor="no-website" className="text-sm font-medium cursor-pointer">No Website</Label>
        </div>

        <div className="flex items-center space-x-2 bg-background px-3 h-9 rounded-md border">
          <Switch 
            id="has-phone" 
            checked={hasPhoneOnly} 
            onCheckedChange={(c) => { setHasPhoneOnly(c); setPage(1); }} 
          />
          <Label htmlFor="has-phone" className="text-sm font-medium cursor-pointer flex items-center gap-1">
            <Phone className="h-3 w-3" /> Has Phone
          </Label>
        </div>

        {isFetching && !isLoading && (
          <div className="text-xs text-muted-foreground ml-auto animate-pulse">Updating...</div>
        )}
      </div>

      <div className="flex-1 overflow-auto p-6">
        <Card className="border shadow-sm h-full flex flex-col">
          <div className="flex-1 overflow-auto rounded-md">
            <Table>
              <TableHeader className="bg-muted/50 sticky top-0 z-10 shadow-[0_1px_0_0_hsl(var(--border))]">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[300px]">Business Name</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead className="text-center">Pain Score</TableHead>
                  <TableHead className="text-center">Website</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px] text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-16 mx-auto" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-5 mx-auto rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : !data?.leads || data.leads.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <AlertCircle className="w-8 h-8 mb-4 opacity-50" />
                        <p className="text-lg font-medium text-foreground mb-1">No leads found</p>
                        <p className="text-sm mb-4">Adjust your filters or scrape a new city.</p>
                        {search || status !== "all" || city !== "all" || minPainScore !== "all" || noWebsiteOnly ? (
                          <Button 
                            variant="outline" 
                            onClick={() => {
                              setSearch("");
                              setStatus("all");
                              setCountry("all");
                              setCity("all");
                              setMinPainScore("all");
                              setNoWebsiteOnly(false);
                              setHasPhoneOnly(false);
                              setPage(1);
                            }}
                          >
                            Clear Filters
                          </Button>
                        ) : (
                          <Link href="/scrape">
                            <Button>Go to Scraper</Button>
                          </Link>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  <AnimatePresence initial={false}>
                    {data.leads.map((lead, index) => (
                      <motion.tr 
                        key={lead.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(index * 0.05, 0.5) }}
                        className="group hover:bg-muted/50 border-b border-border/50"
                      >
                        <TableCell className="font-medium">
                          <div className="flex flex-col">
                            <span className="truncate max-w-[280px]" title={lead.name}>{lead.name}</span>
                            {lead.rating !== null && lead.rating !== undefined && (
                              <div className="flex items-center text-xs text-yellow-500 mt-1">
                                <Star className="w-3 h-3 fill-current mr-1" />
                                {lead.rating.toFixed(1)}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center text-muted-foreground text-sm">
                            <MapPin className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                            <span className="truncate max-w-[150px]">{lead.city}{lead.state ? `, ${lead.state}` : ''}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {lead.phone ? (
                            <div className="flex items-center text-sm font-mono tracking-tight">
                              <Phone className="w-3.5 h-3.5 mr-1.5 text-muted-foreground shrink-0" />
                              {lead.phone}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">No phone</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <PainScoreBadge score={lead.painScore} />
                        </TableCell>
                        <TableCell className="text-center">
                          {lead.website ? (
                            <a 
                              href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`} 
                              target="_blank" 
                              rel="noreferrer"
                              className="inline-flex items-center justify-center text-blue-500 hover:text-blue-700 transition-colors"
                              title={lead.website}
                            >
                              <Globe className="w-5 h-5" />
                            </a>
                          ) : (
                            <div className="inline-flex items-center justify-center text-destructive" title="No Website">
                              <SlashSquare className="w-5 h-5 opacity-70" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={lead.status as any} />
                        </TableCell>
                        <TableCell className="text-right">
                          <LeadActions lead={lead} />
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                )}
              </TableBody>
            </Table>
          </div>
          
          <div className="p-4 border-t bg-card shrink-0 flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Showing {data?.leads?.length ? ((page - 1) * limit) + 1 : 0} to {Math.min(page * limit, data?.total || 0)} of {data?.total || 0} entries
            </div>
            
            <div className="flex items-center space-x-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1 || isLoading}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Prev
              </Button>
              <div className="text-sm font-medium px-2 font-mono">
                {page} / {totalPages || 1}
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || isLoading}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
