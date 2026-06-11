import { Router } from "express";
import { db, leadsTable, blacklistTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { scrapeCity } from "../lib/overpass";
import { enrichLead } from "../lib/enrichment";
import { ScrapeCityBody } from "@workspace/api-zod";

const router = Router();

router.post("/scrape", async (req, res) => {
  try {
    const body = ScrapeCityBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const { city, country, bbox } = body.data;
    req.log.info({ city, country }, "Starting scrape");

    const raw = await scrapeCity(city, country, bbox ?? undefined);

    if (raw.length === 0) {
      res.json({ inserted: 0, duplicates: 0, total: 0, city });
      return;
    }

    const blacklisted = await db
      .select({ phone: blacklistTable.phone })
      .from(blacklistTable);
    const blacklistSet = new Set(blacklisted.map((b) => b.phone));

    const enriched = raw
      .filter((b) => !b.phone || !blacklistSet.has(b.phone))
      .map((b) => enrichLead(b));

    let inserted = 0;
    let duplicates = 0;

    for (const lead of enriched) {
      try {
        const result = await db
          .insert(leadsTable)
          .values({
            name: lead.name,
            phone: lead.phone,
            address: lead.address,
            city: lead.city,
            country: lead.country,
            state: "",
            rating: lead.rating,
            source: lead.source,
            website: lead.website,
            painScore: lead.painScore,
            status: "new",
          })
          .onConflictDoNothing()
          .returning({ id: leadsTable.id });

        if (result.length > 0) {
          inserted++;
        } else {
          duplicates++;
        }
      } catch {
        duplicates++;
      }
    }

    req.log.info({ city, inserted, duplicates }, "Scrape complete");
    res.json({ inserted, duplicates, total: raw.length, city });
  } catch (err) {
    req.log.error({ err }, "Scrape error");
    res.status(500).json({ error: "Scrape failed" });
  }
});

export default router;
