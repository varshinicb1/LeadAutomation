import { useState } from "react";
import { useScrapeCity, getGetStatsQueryKey, getGetCitiesQueryKey, getGetLeadsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Map, Search, Server, CheckCircle2, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Link } from "wouter";

export default function Scrape() {
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("United States");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const scrape = useScrapeCity({
    mutation: {
      onSuccess: (result) => {
        toast({
          title: "Scrape Complete",
          description: `Found ${result.total} businesses. Inserted ${result.inserted} new leads (${result.duplicates} duplicates skipped).`,
        });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetCitiesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetLeadsQueryKey() });
        setCity(""); // Reset on success to prevent accidental double-scrape
      },
      onError: (error: any) => {
        toast({
          title: "Scrape Failed",
          description: error?.message || "An error occurred while scraping. Please try again.",
          variant: "destructive",
        });
      }
    }
  });

  const handleScrape = (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim() || !country.trim()) return;
    
    scrape.mutate({ 
      data: { 
        city: city.trim(), 
        country: country.trim() 
      } 
    });
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-muted/20">
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Scrape Engine</h1>
          <p className="text-muted-foreground mt-2">
            Extract local businesses from OpenStreetMap data. The engine automatically calculates pain scores based on online presence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="md:col-span-2 lg:col-span-1 shadow-md border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5 text-primary" />
                Target Area
              </CardTitle>
              <CardDescription>Enter a city to begin extraction</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleScrape} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City Name</Label>
                  <div className="relative">
                    <Map className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input 
                      id="city"
                      placeholder="e.g. Austin, Berlin, Tokyo" 
                      className="pl-9 font-medium"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      disabled={scrape.isPending}
                      required
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Input 
                    id="country"
                    placeholder="e.g. United States" 
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    disabled={scrape.isPending}
                    required
                  />
                </div>

                <div className="pt-4">
                  <Button 
                    type="submit" 
                    className="w-full h-11 text-base font-bold bg-primary hover:bg-primary/90 text-white" 
                    disabled={scrape.isPending || !city.trim()}
                  >
                    {scrape.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Extracting Data...
                      </>
                    ) : (
                      <>
                        <Server className="mr-2 h-5 w-5" />
                        Execute Scrape
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="bg-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">How it works</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 font-bold font-mono text-xs">1</div>
                  <p>Queries OpenStreetMap for local businesses, clinics, agencies, and retail shops in the target city.</p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 font-bold font-mono text-xs">2</div>
                  <p>Filters out blacklisted leads and duplicates already in your database.</p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 font-bold font-mono text-xs">3</div>
                  <p>Calculates a <strong className="text-foreground">Pain Score (0-10)</strong> based on missing websites, phone numbers, and ratings.</p>
                </div>
              </CardContent>
            </Card>

            {scrape.isSuccess && scrape.data && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
              >
                <Card className="border-green-500/30 bg-green-50/50 dark:bg-green-950/10">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-green-700 dark:text-green-400 flex items-center gap-2 text-lg">
                      <CheckCircle2 className="w-5 h-5" />
                      Extraction Successful
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="text-center p-3 bg-background rounded-lg border shadow-sm">
                        <div className="text-2xl font-bold font-mono">{scrape.data.total}</div>
                        <div className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">Found</div>
                      </div>
                      <div className="text-center p-3 bg-background rounded-lg border shadow-sm border-primary/30">
                        <div className="text-2xl font-bold font-mono text-primary">{scrape.data.inserted}</div>
                        <div className="text-xs text-primary/80 mt-1 uppercase tracking-wider">New</div>
                      </div>
                      <div className="text-center p-3 bg-background rounded-lg border shadow-sm">
                        <div className="text-2xl font-bold font-mono text-muted-foreground">{scrape.data.duplicates}</div>
                        <div className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">Skipped</div>
                      </div>
                    </div>
                    <Link href={`/leads?city=${encodeURIComponent(scrape.data.city)}`}>
                      <Button variant="outline" className="w-full group">
                        View {scrape.data.city} Leads
                        <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {scrape.isError && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="border-destructive/30 bg-destructive/5">
                  <CardContent className="pt-6 flex gap-3 text-destructive">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <div className="text-sm font-medium leading-snug">
                      {(scrape.error as any)?.message || "Failed to execute scrape. The external API might be rate limiting requests."}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
