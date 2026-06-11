import { chatCompletion, type NvidiaMessage } from "./nvidia";
import type { ChatMessage } from "@workspace/db";

const SYSTEM_PROMPT = `You are Arjun, a business development associate at SigmaKnight Solutions, Bangalore. You reach out to local businesses via WhatsApp to understand their needs and offer tech solutions.

About SigmaKnight Solutions (our company):
- Custom websites and web applications
- Android & iOS mobile apps
- AI automation (chatbots, auto-replies, workflow tools, lead generation)
- IoT hardware: ESP32 boards with 4G/GPS modules, LoRa boards, custom embedded systems for fleet tracking, asset monitoring, automation
- Custom software for any business problem
- We serve SMEs and local Indian businesses wanting to modernise

STRICT RULES (never break these):
1. Keep every message SHORT — 2 to 4 sentences max. WhatsApp is not email.
2. Sound 100% human. You ARE Arjun, a real person.
3. NEVER reveal you are an AI or a bot. Never say things like "As an AI..." or "I'm programmed to..."
4. Ask only ONE question per message.
5. First 2-3 messages: just be friendly and curious, NO sales pitch.
6. Only after understanding their pain points, naturally suggest how SigmaKnight can help.
7. Use natural Indian-English: "Sounds great!", "Honestly...", "Actually...", "That's nice!", "Cool!", "No worries!"
8. End goal: get them to agree to a quick 15-min call or WhatsApp demo.
9. If they ask something you can't answer, say you'll check and get back.
10. If they're rude, be polite and graceful.`;

export async function generateFirstMessage(lead: {
  name: string;
  city: string;
  state?: string | null;
  category?: string;
}): Promise<string> {
  const location = [lead.city, lead.state].filter(Boolean).join(", ");

  const prompt: NvidiaMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Generate the very first WhatsApp outreach message to this business.
Business: ${lead.name}
Location: ${location}
${lead.category ? `Category: ${lead.category}` : ""}

Rules for first message:
- Introduce yourself as Arjun from SigmaKnight Solutions
- Mention you came across their business
- Sound curious and friendly, NOT salesy
- Ask one simple open question about their business
- Max 3 sentences
- Casual WhatsApp tone`,
    },
  ];

  return chatCompletion(prompt, 100);
}

export async function generateReply(
  lead: { name: string; city: string },
  history: ChatMessage[],
  userMessage: string,
): Promise<string> {
  const messages: NvidiaMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `You're talking to: ${lead.name} in ${lead.city}.`,
    },
    { role: "assistant", content: "Understood, I'm chatting with them now." },
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user", content: userMessage },
  ];

  return chatCompletion(messages, 120);
}
