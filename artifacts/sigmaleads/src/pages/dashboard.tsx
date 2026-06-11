import { useGetStats, useGetCities, getGetStatsQueryKey, getGetCitiesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Flame, Globe, ShieldBan, MapPin, Activity, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";
import { StatusBadge } from "@/components/leads/status-badge";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { data: stats, isLoading: isStatsLoading } = useGetStats({
    query: { queryKey: getGetStatsQueryKey() }
  });
  
  const { data: cities, isLoading: isCitiesLoading } = useGetCities({
    query: { queryKey: getGetCitiesQueryKey() }
  });

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
  };

  if (isStatsLoading) {
    return (
      <div className="flex-1 p-8 overflow-y-auto">
        <div className="space-y-6 max-w-7xl mx-auto">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-2">Loading your lead data...</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 w-full" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Skeleton className="h-[400px] lg:col-span-2" />
            <Skeleton className="h-[400px]" />
          </div>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-muted/20">
      <div className="space-y-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
            <p className="text-muted-foreground mt-1">
              Your precision lead finding engine.
            </p>
          </div>
          <Link href="/scrape" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
            Scrape New Leads
          </Link>
        </div>

        {stats.total === 0 ? (
          <Card className="border-dashed border-2 bg-transparent shadow-none">
            <CardContent className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-6">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold mb-2">No leads found</h2>
              <p className="text-muted-foreground max-w-md mb-8">
                Your database is empty. Start by scraping a city to find local businesses without websites.
              </p>
              <Link href="/scrape">
                <Button size="lg">Start Scraping</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <motion.div 
              variants={container} 
              initial="hidden" 
              animate="show" 
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <motion.div variants={item}>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold font-mono">{stats.total.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      In your database
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
              
              <motion.div variants={item}>
                <Card className="border-primary/20 bg-primary/5">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-primary">Hot Leads</CardTitle>
                    <Flame className="h-4 w-4 text-primary" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold font-mono text-primary">{stats.hotLeads.toLocaleString()}</div>
                    <p className="text-xs text-primary/80 mt-1">
                      Pain score ≥ 7
                    </p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={item}>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">No Website</CardTitle>
                    <Globe className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold font-mono">{stats.noWebsite.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.total > 0 ? Math.round((stats.noWebsite / stats.total) * 100) : 0}% of all leads
                    </p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={item}>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Blacklisted</CardTitle>
                    <ShieldBan className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold font-mono">{stats.blacklisted.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Ignored leads
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                transition={{ delay: 0.4 }}
                className="lg:col-span-2 space-y-6"
              >
                <Card className="h-full flex flex-col">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="w-5 h-5" />
                      Recent Activity
                    </CardTitle>
                    <CardDescription>Latest leads discovered or updated</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    {stats.recentActivity && stats.recentActivity.length > 0 ? (
                      <div className="space-y-4">
                        {stats.recentActivity.map((lead) => (
                          <div key={lead.id} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                            <div className="space-y-1">
                              <p className="text-sm font-medium leading-none">{lead.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {lead.city}, {lead.state || lead.country}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              {!lead.website && (
                                <span className="text-xs bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 px-2 py-0.5 rounded-full font-medium">No Web</span>
                              )}
                              <StatusBadge status={lead.status as any} />
                            </div>
                          </div>
                        ))}
                        <Link href="/leads" className="block text-center text-sm text-primary hover:underline pt-2">
                          View all leads →
                        </Link>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-48 text-muted-foreground text-sm">
                        No recent activity
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                transition={{ delay: 0.5 }}
                className="space-y-6"
              >
                <Card className="h-full flex flex-col">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="w-5 h-5" />
                      Cities
                    </CardTitle>
                    <CardDescription>Lead distribution</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    {isCitiesLoading ? (
                      <div className="space-y-3">
                        {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-10 w-full" />)}
                      </div>
                    ) : cities && cities.length > 0 ? (
                      <div className="space-y-0">
                        {cities.map((city, i) => (
                          <div key={`${city.city}-${city.country}`} className="flex items-center justify-between py-3 border-b last:border-0 border-border/50">
                            <div className="flex items-center gap-2">
                              <div className="w-6 text-center text-xs text-muted-foreground">{i + 1}</div>
                              <p className="text-sm font-medium truncate max-w-[120px] sm:max-w-[150px]" title={city.city}>{city.city}</p>
                            </div>
                            <div className="font-mono text-sm bg-muted px-2 py-0.5 rounded text-muted-foreground">{city.count.toLocaleString()}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-48 text-muted-foreground text-sm">
                        No cities scraped yet
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
