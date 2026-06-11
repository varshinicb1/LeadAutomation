import { EventEmitter } from "events";
import path from "path";
import { logger } from "./logger";

export type BotStatus = "disconnected" | "connecting" | "qr" | "connected";

interface BotState {
  status: BotStatus;
  qrCode: string | null;
  phone: string | null;
  socket: any | null;
}

class WhatsAppManager extends EventEmitter {
  private state: BotState = {
    status: "disconnected",
    qrCode: null,
    phone: null,
    socket: null,
  };

  private authDir = path.join(process.cwd(), ".whatsapp-session");

  getStatus() {
    return {
      status: this.state.status,
      qrCode: this.state.qrCode,
      phone: this.state.phone,
    };
  }

  async connect() {
    if (this.state.status === "connected" || this.state.status === "connecting") return;

    this.state.status = "connecting";
    this.state.qrCode = null;
    this.emit("status", this.getStatus());

    try {
      const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } =
        await import("@whiskeysockets/baileys");
      const QRCode = await import("qrcode");

      const { state: authState, saveCreds } = await useMultiFileAuthState(this.authDir);
      const { version } = await fetchLatestBaileysVersion();

      const sock = makeWASocket({
        version,
        auth: authState,
        printQRInTerminal: false,
        logger: { level: "silent", child: () => ({ level: "silent", trace: () => {}, debug: () => {}, info: () => {}, warn: () => {}, error: () => {}, fatal: () => {} }) } as any,
        browser: ["SigmaKnight", "Chrome", "120.0.0"],
      });

      this.state.socket = sock;

      sock.ev.on("creds.update", saveCreds);

      sock.ev.on("connection.update", async (update: any) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          try {
            const qrDataUrl = await QRCode.default.toDataURL(qr);
            this.state.qrCode = qrDataUrl;
            this.state.status = "qr";
            this.emit("status", this.getStatus());
            logger.info("WhatsApp QR code generated");
          } catch (e) {
            logger.error({ err: e }, "QR generation failed");
          }
        }

        if (connection === "open") {
          this.state.status = "connected";
          this.state.qrCode = null;
          const jid = sock.user?.id ?? "";
          this.state.phone = jid.split(":")[0];
          this.emit("status", this.getStatus());
          logger.info({ phone: this.state.phone }, "WhatsApp connected");
        }

        if (connection === "close") {
          const code = (lastDisconnect?.error as any)?.output?.statusCode;
          const shouldReconnect = code !== DisconnectReason.loggedOut;
          logger.info({ code, shouldReconnect }, "WhatsApp connection closed");
          this.state.socket = null;
          this.state.status = "disconnected";
          this.state.qrCode = null;
          this.state.phone = null;
          this.emit("status", this.getStatus());
          if (shouldReconnect) {
            setTimeout(() => this.connect(), 3000);
          }
        }
      });

      sock.ev.on("messages.upsert", async ({ messages: msgs, type }: any) => {
        if (type !== "notify") return;
        for (const msg of msgs) {
          if (msg.key.fromMe) continue;
          const jid: string = msg.key.remoteJid ?? "";
          if (jid.includes("@g.us")) continue; // skip group messages
          const text =
            msg.message?.conversation ||
            msg.message?.extendedTextMessage?.text ||
            null;
          if (text) {
            this.emit("message", { jid, text, msg });
          }
        }
      });
    } catch (err) {
      logger.error({ err }, "WhatsApp connect error");
      this.state.status = "disconnected";
      this.emit("status", this.getStatus());
    }
  }

  async disconnect() {
    if (this.state.socket) {
      try {
        await this.state.socket.logout();
      } catch {}
      this.state.socket = null;
    }
    this.state.status = "disconnected";
    this.state.qrCode = null;
    this.state.phone = null;
    this.emit("status", this.getStatus());
  }

  async sendMessage(jid: string, text: string): Promise<boolean> {
    if (!this.state.socket || this.state.status !== "connected") {
      logger.warn("Cannot send message: WhatsApp not connected");
      return false;
    }
    try {
      const formattedJid = jid.includes("@") ? jid : `${jid}@s.whatsapp.net`;
      await this.state.socket.sendMessage(formattedJid, { text });
      return true;
    } catch (err) {
      logger.error({ err, jid }, "Failed to send WhatsApp message");
      return false;
    }
  }

  isConnected() {
    return this.state.status === "connected";
  }
}

export const whatsappBot = new WhatsAppManager();
