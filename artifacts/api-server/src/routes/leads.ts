import { Router } from "express";
import { db, leadsTable, blacklistTable } from "@workspace/db";
import { eq, sql, and, like, gte, isNull, isNotNull, or, desc } from "drizzle-orm";
import {
  GetLeadsQueryParams,
  UpdateLeadStatusBody,
  UpdateLeadStatusParams,
  BlacklistLeadBody,
  BlacklistLeadParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/leads", async (req, res) => {
  try {
    const query = GetLeadsQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: "Invalid query params" });
      return;
    }

    const { status, city, country, search, minPainScore, hasWebsite, hasPhone, limit = 50, offset = 0 } = query.data;

    const conditions = [];

    if (status) conditions.push(eq(leadsTable.status, status));
    if (city) conditions.push(eq(leadsTable.city, city));
    if (country) conditions.push(eq(leadsTable.country, country));
    if (search) {
      conditions.push(
        or(
          like(leadsTable.name, `%${search}%`),
          like(leadsTable.address, `%${search}%`),
          like(leadsTable.phone, `%${search}%`),
        ),
      );
    }
    if (minPainScore !== undefined) {
      conditions.push(gte(leadsTable.painScore, minPainScore));
    }
    if (hasWebsite === true) {
      conditions.push(isNotNull(leadsTable.website));
    } else if (hasWebsite === false) {
      conditions.push(or(isNull(leadsTable.website), eq(leadsTable.website, "")));
    }
    if (hasPhone === true) {
      conditions.push(and(isNotNull(leadsTable.phone), sql`${leadsTable.phone} != ''`));
    } else if (hasPhone === false) {
      conditions.push(or(isNull(leadsTable.phone), eq(leadsTable.phone, "")));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [leads, countResult] = await Promise.all([
      db
        .select()
        .from(leadsTable)
        .where(where)
        .orderBy(desc(leadsTable.painScore), desc(leadsTable.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)` })
        .from(leadsTable)
        .where(where),
    ]);

    res.json({
      leads: leads.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
        lastContacted: l.lastContacted?.toISOString() ?? null,
      })),
      total: Number(countResult[0]?.count ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching leads");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/leads/:id/status", async (req, res) => {
  try {
    const params = UpdateLeadStatusParams.safeParse(req.params);
    const body = UpdateLeadStatusBody.safeParse(req.body);

    if (!params.success || !body.success) {
      res.status(400).json({ error: "Invalid request" });
      return;
    }

    const [updated] = await db
      .update(leadsTable)
      .set({ status: body.data.status, lastContacted: new Date() })
      .where(eq(leadsTable.id, params.data.id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Lead not found" });
      return;
    }

    res.json({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      lastContacted: updated.lastContacted?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "Error updating lead status");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/leads/:id/blacklist", async (req, res) => {
  try {
    const params = BlacklistLeadParams.safeParse(req.params);
    const body = BlacklistLeadBody.safeParse(req.body);

    if (!params.success || !body.success) {
      res.status(400).json({ error: "Invalid request" });
      return;
    }

    const [lead] = await db
      .select()
      .from(leadsTable)
      .where(eq(leadsTable.id, params.data.id));

    if (!lead) {
      res.status(404).json({ error: "Lead not found" });
      return;
    }

    if (lead.phone) {
      await db
        .insert(blacklistTable)
        .values({ phone: lead.phone, reason: body.data.reason })
        .onConflictDoNothing();
    }

    const [updated] = await db
      .update(leadsTable)
      .set({ status: "optout", lastContacted: new Date() })
      .where(eq(leadsTable.id, params.data.id))
      .returning();

    res.json({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      lastContacted: updated.lastContacted?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "Error blacklisting lead");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
