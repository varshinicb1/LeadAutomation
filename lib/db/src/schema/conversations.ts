import { pgTable, serial, text, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { leadsTable } from "./leads";

export interface ChatMessage {
  role: "assistant" | "user";
  content: string;
  timestamp: string;
}

export const conversationsTable = pgTable("conversations", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leadsTable.id),
  whatsappJid: text("whatsapp_jid").notNull().unique(),
  messages: jsonb("messages").notNull().$type<ChatMessage[]>().default([]),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
