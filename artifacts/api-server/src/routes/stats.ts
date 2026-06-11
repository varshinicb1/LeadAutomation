import { Router } from "express";
import { db, leadsTable, blacklistTable } from "@workspace/db";
import { sql, gte, or, isNull, eq, desc } from "drizzle-orm";

const router = Router();

router.get("/stats", async (req, res) => {
  try {
    const [
      totalResult,
      hotResult,
      warmResult,
      noWebsiteResult,
      blacklistedResult,
      byStatusResult,
      recentLeads,
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(leadsTable),
      db
        .select({ count: sql<number>`count(*)` })
        .from(leadsTable)
        .where(gte(leadsTable.painScore, 7)),
      db
        .select({ count: sql<number>`count(*)` })
        .from(leadsTable)
        .where(sql`${leadsTable.painScore} >= 4 AND ${leadsTable.painScore} < 7`),
      db
        .select({ count: sql<number>`count(*)` })
        .from(leadsTable)
        .where(or(isNull(leadsTable.website), eq(leadsTable.website, ""))),
      db.select({ count: sql<number>`count(*)` }).from(blacklistTable),
      db
        .select({
          status: leadsTable.status,
          count: sql<number>`count(*)`,
        })
        .from(leadsTable)
        .groupBy(leadsTable.status),
      db
        .select()
        .from(leadsTable)
        .orderBy(desc(leadsTable.createdAt))
        .limit(5),
    ]);

    const byStatus: Record<string, number> = {};
    for (const row of byStatusResult) {
      byStatus[row.status] = Number(row.count);
    }

    res.json({
      total: Number(totalResult[0]?.count ?? 0),
      hotLeads: Number(hotResult[0]?.count ?? 0),
      warmLeads: Number(warmResult[0]?.count ?? 0),
      noWebsite: Number(noWebsiteResult[0]?.count ?? 0),
      blacklisted: Number(blacklistedResult[0]?.count ?? 0),
      byStatus,
      recentActivity: recentLeads.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
        lastContacted: l.lastContacted?.toISOString() ?? null,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/cities", async (req, res) => {
  try {
    const rows = await db
      .select({
        city: leadsTable.city,
        country: leadsTable.country,
        count: sql<number>`count(*)`,
      })
      .from(leadsTable)
      .groupBy(leadsTable.city, leadsTable.country)
      .orderBy(sql`count(*) desc`);

    res.json(
      rows
        .filter((r) => r.city)
        .map((r) => ({
          city: r.city,
          country: r.country,
          count: Number(r.count),
        })),
    );
  } catch (err) {
    req.log.error({ err }, "Error fetching cities");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/countries", async (req, res) => {
  try {
    const rows = await db
      .select({
        country: leadsTable.country,
        count: sql<number>`count(*)`,
        withPhone: sql<number>`count(*) filter (where ${leadsTable.phone} is not null and ${leadsTable.phone} != '')`,
        noWebsite: sql<number>`count(*) filter (where ${leadsTable.website} is null or ${leadsTable.website} = '')`,
      })
      .from(leadsTable)
      .groupBy(leadsTable.country)
      .orderBy(sql`count(*) desc`);

    res.json(
      rows
        .filter((r) => r.country && r.country.trim())
        .map((r) => ({
          country: r.country,
          count: Number(r.count),
          withPhone: Number(r.withPhone),
          noWebsite: Number(r.noWebsite),
        })),
    );
  } catch (err) {
    req.log.error({ err }, "Error fetching countries");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
