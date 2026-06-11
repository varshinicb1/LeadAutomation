import { Router } from "express";
import { db, leadsTable, conversationsTable } from "@workspace/db";
import { eq, sql, and, isNotNull, or, ilike } from "drizzle-orm";
import { whatsappBot } from "../lib/whatsapp";
import { generateFirstMessage, generateReply } from "../lib/sales-agent";
import type { ChatMessage } from "@workspace/db";

const router = Router();

function normalizePhone(raw: string): string {
  return raw.replace(/[\s\-().+]/g, "").replace(/^0+/, "");
}

function toWhatsAppJid(phone: string): string {
  const digits = normalizePhone(phone);
  return `${digits}@s.whatsapp.net`;
}

whatsappBot.on("message", async ({ jid, text }: { jid: string; text: string }) => {
  try {
    const [conv] = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.whatsappJid, jid));

    if (!conv) return;

    const [lead] = await db
      .select()
      .from(leadsTable)
      .where(eq(leadsTable.id, conv.leadId!));

    if (!lead) return;

    const userMsg: ChatMessage = {
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    const updatedMessages = [...(conv.messages as ChatMessage[]), userMsg];

    const reply = await generateReply(
      { name: lead.name, city: lead.city },
      conv.messages as ChatMessage[],
      text,
    );

    const assistantMsg: ChatMessage = {
      role: "assistant",
      content: reply,
      timestamp: new Date().toISOString(),
    };

    const finalMessages = [...updatedMessages, assistantMsg];

    await db
      .update(conversationsTable)
      .set({ messages: finalMessages, updatedAt: new Date() })
      .where(eq(conversationsTable.id, conv.id));

    await whatsappBot.sendMessage(jid, reply);
  } catch (err) {
    console.error("Error handling incoming message:", err);
  }
});

router.get("/bot/status", (_req, res) => {
  res.json(whatsappBot.getStatus());
});

router.post("/bot/connect", async (_req, res) => {
  whatsappBot.connect().catch(() => {});
  res.json({ ok: true, message: "Connecting..." });
});

router.post("/bot/disconnect", async (_req, res) => {
  await whatsappBot.disconnect();
  res.json({ ok: true });
});

router.post("/bot/send/:leadId", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    if (!whatsappBot.isConnected()) {
      res.status(400).json({ error: "WhatsApp not connected" });
      return;
    }

    const [lead] = await db
      .select()
      .from(leadsTable)
      .where(eq(leadsTable.id, leadId));

    if (!lead) {
      res.status(404).json({ error: "Lead not found" });
      return;
    }

    if (!lead.phone) {
      res.status(400).json({ error: "Lead has no phone number" });
      return;
    }

    const jid = toWhatsAppJid(lead.phone);

    const existing = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.whatsappJid, jid));

    if (existing.length > 0) {
      res.status(409).json({ error: "Conversation already exists for this lead" });
      return;
    }

    const firstMessage = await generateFirstMessage({
      name: lead.name,
      city: lead.city,
      state: lead.state,
    });

    const sent = await whatsappBot.sendMessage(jid, firstMessage);
    if (!sent) {
      res.status(500).json({ error: "Failed to send WhatsApp message" });
      return;
    }

    const initMsg: ChatMessage = {
      role: "assistant",
      content: firstMessage,
      timestamp: new Date().toISOString(),
    };

    const [conv] = await db
      .insert(conversationsTable)
      .values({
        leadId: lead.id,
        whatsappJid: jid,
        messages: [initMsg],
        status: "active",
      })
      .returning();

    await db
      .update(leadsTable)
      .set({ status: "contacted", lastContacted: new Date() })
      .where(eq(leadsTable.id, lead.id));

    res.json({ ok: true, conversationId: conv.id, message: firstMessage });
  } catch (err) {
    req.log.error({ err }, "Error sending bot message");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/bot/conversations", async (req, res) => {
  try {
    const rows = await db
      .select({
        id: conversationsTable.id,
        leadId: conversationsTable.leadId,
        whatsappJid: conversationsTable.whatsappJid,
        status: conversationsTable.status,
        updatedAt: conversationsTable.updatedAt,
        createdAt: conversationsTable.createdAt,
        leadName: leadsTable.name,
        leadCity: leadsTable.city,
        leadPhone: leadsTable.phone,
        messageCount: sql<number>`jsonb_array_length(${conversationsTable.messages})`,
        lastMessage: sql<string>`(${conversationsTable.messages}->-1->>'content')`,
      })
      .from(conversationsTable)
      .leftJoin(leadsTable, eq(conversationsTable.leadId, leadsTable.id))
      .orderBy(sql`${conversationsTable.updatedAt} desc`);

    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "Error fetching conversations");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/bot/conversations/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [conv] = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, id));

    if (!conv) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }

    const [lead] = await db
      .select()
      .from(leadsTable)
      .where(eq(leadsTable.id, conv.leadId!));

    res.json({ ...conv, lead });
  } catch (err) {
    req.log.error({ err }, "Error fetching conversation");
    res.status(500).json({ error: "Internal server error" });
  }
});

const IOT_KEYWORDS = [
  "manufactur", "factor", "industri", "logistic", "transport", "warehouse",
  "storage", "cold", "farm", "agri", "hospital", "clinic", "hotel", "resort",
  "engineering", "electronic", "electrical", "power", "energy", "automation",
  "hydraulic", "pneumatic", "pump", "motor", "generator", "steel", "iron",
  "metal", "plastic", "rubber", "textile", "garment", "printing", "packaging",
  "food processing", "dairy", "bakery", "construction", "real estate", "builder",
  "fleet", "cargo", "shipping", "courier", "delivery",
];

router.get("/bot/prospects", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    const rows = await db
      .select()
      .from(leadsTable)
      .where(
        and(
          or(
            eq(leadsTable.city, "Bangalore"),
            eq(leadsTable.city, "Bengaluru"),
            ilike(leadsTable.city, "%bangalore%"),
          ),
          eq(leadsTable.country, "India"),
          isNotNull(leadsTable.phone),
          sql`${leadsTable.phone} != ''`,
          or(isNotNull(leadsTable.website) ? sql`(${leadsTable.website} is null or ${leadsTable.website} = '')` : sql`true`,
            sql`(${leadsTable.website} is null or ${leadsTable.website} = '')`
          ),
          or(
            ...IOT_KEYWORDS.map((kw) =>
              ilike(leadsTable.name, `%${kw}%`)
            ),
          ),
        ),
      )
      .orderBy(sql`${leadsTable.painScore} desc`)
      .limit(limit)
      .offset(offset);

    const total = await db
      .select({ count: sql<number>`count(*)` })
      .from(leadsTable)
      .where(
        and(
          or(
            eq(leadsTable.city, "Bangalore"),
            eq(leadsTable.city, "Bengaluru"),
            ilike(leadsTable.city, "%bangalore%"),
          ),
          eq(leadsTable.country, "India"),
          isNotNull(leadsTable.phone),
          sql`${leadsTable.phone} != ''`,
          sql`(${leadsTable.website} is null or ${leadsTable.website} = '')`,
          or(
            ...IOT_KEYWORDS.map((kw) =>
              ilike(leadsTable.name, `%${kw}%`)
            ),
          ),
        ),
      );

    res.json({
      prospects: rows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
        lastContacted: r.lastContacted?.toISOString() ?? null,
      })),
      total: Number(total[0]?.count ?? 0),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching IoT prospects");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
