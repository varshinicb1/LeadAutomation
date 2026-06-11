import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Wifi, WifiOff, QrCode, MessageCircle, Phone, MapPin, Zap,
  Send, RefreshCw, AlertCircle, CheckCircle, Building2, Clock,
  ChevronRight, Bot, Loader2, X,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const api = (path: string) => `${BASE}/api${path}`;

type BotStatus = "disconnected" | "connecting" | "qr" | "connected";

interface StatusData { status: BotStatus; qrCode: string | null; phone: string | null }
interface Prospect { id: number; name: string; phone: string | null; address: string | null; city: string; state: string; painScore: number }
interface ProspectsData { prospects: Prospect[]; total: number }
interface Conversation { id: number; leadId: number; leadName: string; leadCity: string; leadPhone: string | null; whatsappJid: string; status: string; updatedAt: string; messageCount: number; lastMessage: string | null }
interface ConvDetail { id: number; messages: { role: "assistant" | "user"; content: string; timestamp: string }[]; lead: { name: string; city: string } }

function StatusBadge({ status }: { status: BotStatus }) {
  const map: Record<BotStatus, { label: string; cls: string; icon: React.ReactNode }> = {
    disconnected: { label: "Disconnected", cls: "bg-red-100 text-red-800 border-red-200", icon: <WifiOff className="w-3 h-3" /> },
    connecting: { label: "Connecting...", cls: "bg-yellow-100 text-yellow-800 border-yellow-200", icon: <Loader2 className="w-3 h-3 animate-spin" /> },
    qr: { label: "Scan QR Code", cls: "bg-blue-100 text-blue-800 border-blue-200", icon: <QrCode className="w-3 h-3" /> },
    connected: { label: "Connected", cls: "bg-green-100 text-green-800 border-green-200", icon: <CheckCircle className="w-3 h-3" /> },
  };
  const s = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${s.cls}`}>
      {s.icon} {s.label}
    </span>
  );
}

function ConnectionTab({ status, onConnect, onDisconnect }: {
  status: StatusData;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-primary" />
            WhatsApp Sales Agent — Arjun
          </CardTitle>
          <CardDescription>
            AI-powered WhatsApp outreach using NVIDIA NIM (Llama 3.3 70B). Arjun reaches out to leads in natural, human-like language as a SigmaKnight Solutions rep.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border">
            <div>
              <p className="font-medium">Connection Status</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                {status.phone ? `Connected as +${status.phone}` : "Not connected to WhatsApp"}
              </p>
            </div>
            <StatusBadge status={status.status} />
          </div>

          {status.status === "qr" && status.qrCode && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center gap-4 p-6 border-2 border-dashed border-primary/30 rounded-xl bg-primary/5"
            >
              <p className="font-semibold text-center">Scan with WhatsApp</p>
              <img src={status.qrCode} alt="WhatsApp QR Code" className="w-48 h-48 rounded-xl" />
              <p className="text-xs text-muted-foreground text-center">
                Open WhatsApp → Settings → Linked Devices → Link a Device
              </p>
            </motion.div>
          )}

          {status.status === "connected" && (
            <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
              <div>
                <p className="text-sm font-medium text-green-800 dark:text-green-400">Ready to send outreach!</p>
                <p className="text-xs text-green-600">Arjun will reply to incoming messages automatically using AI.</p>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            {status.status === "disconnected" && (
              <Button onClick={onConnect} className="gap-2">
                <Wifi className="w-4 h-4" /> Connect WhatsApp
              </Button>
            )}
            {(status.status === "connecting" || status.status === "qr") && (
              <Button variant="outline" onClick={onDisconnect} className="gap-2">
                <X className="w-4 h-4" /> Cancel
              </Button>
            )}
            {status.status === "connected" && (
              <Button variant="outline" onClick={onDisconnect} className="gap-2 text-destructive">
                <WifiOff className="w-4 h-4" /> Disconnect
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">About Arjun — Your AI Sales Agent</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            {[
              { label: "Persona", value: "Arjun, Business Dev at SigmaKnight Solutions" },
              { label: "AI Model", value: "NVIDIA NIM — Llama 3.3 70B Instruct" },
              { label: "Language", value: "Natural Indian-English, WhatsApp style" },
              { label: "Goal", value: "Build rapport → understand pain → book a call" },
              { label: "Services pitched", value: "Websites, Apps, AI Automation, IoT Hardware" },
              { label: "Auto-replies", value: "Handles incoming messages automatically" },
            ].map((item) => (
              <div key={item.label} className="p-3 rounded-lg bg-muted/40 border">
                <p className="text-muted-foreground text-xs">{item.label}</p>
                <p className="font-medium mt-0.5">{item.value}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ProspectsTab({ botConnected }: { botConnected: boolean }) {
  const [data, setData] = useState<ProspectsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<number | null>(null);
  const [sent, setSent] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(0);
  const limit = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(api(`/bot/prospects?limit=${limit}&offset=${page * limit}`));
      setData(await r.json());
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const sendOutreach = async (lead: Prospect) => {
    if (!botConnected) return;
    setSending(lead.id);
    try {
      const r = await fetch(api(`/bot/send/${lead.id}`), { method: "POST" });
      const d = await r.json();
      if (r.ok) {
        setSent((prev) => new Set([...prev, lead.id]));
        alert(`✅ Message sent!\n\nArjun said:\n"${d.message}"`);
      } else {
        alert(`❌ Failed: ${d.error}`);
      }
    } finally {
      setSending(null);
    }
  };

  const totalPages = data ? Math.ceil(data.total / limit) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-lg">IoT Hardware Prospects</h2>
          <p className="text-sm text-muted-foreground">
            Bangalore businesses in manufacturing, logistics & industrial sectors — prime candidates for ESP32/4G/GPS, LoRa & automation solutions.
            {data && <span className="font-medium text-foreground ml-1">{data.total.toLocaleString()} found</span>}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} className="gap-2">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </Button>
      </div>

      {!botConnected && (
        <div className="flex items-center gap-3 p-4 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0" />
          <p className="text-sm text-yellow-800 dark:text-yellow-400">
            Connect WhatsApp first to send outreach messages.
          </p>
        </div>
      )}

      <div className="space-y-2">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)
          : data?.prospects.map((p) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-4 p-4 border rounded-lg bg-card hover:bg-muted/30 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{p.name}</p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{p.city}</span>
                    {p.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{p.phone}</span>}
                    <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-orange-500" />Pain {p.painScore}/10</span>
                  </div>
                </div>
                {sent.has(p.id) ? (
                  <Badge className="bg-green-100 text-green-800 border-green-200 gap-1">
                    <CheckCircle className="w-3 h-3" /> Sent
                  </Badge>
                ) : (
                  <Button
                    size="sm"
                    disabled={!botConnected || sending === p.id}
                    onClick={() => sendOutreach(p)}
                    className="gap-2 shrink-0"
                  >
                    {sending === p.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    Outreach
                  </Button>
                )}
              </motion.div>
            ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Prev</Button>
          <span className="text-sm text-muted-foreground">{page + 1} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}

function ConversationDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const [data, setData] = useState<ConvDetail | null>(null);

  useEffect(() => {
    fetch(api(`/bot/conversations/${id}`)).then(r => r.json()).then(setData);
  }, [id]);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card border rounded-xl w-full max-w-lg max-h-[80vh] flex flex-col"
      >
        <div className="p-4 border-b flex items-center justify-between">
          <div>
            <p className="font-semibold">{data?.lead?.name ?? "Loading..."}</p>
            <p className="text-xs text-muted-foreground">{data?.lead?.city}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {data?.messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "assistant" ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                m.role === "assistant"
                  ? "bg-muted text-foreground rounded-tl-sm"
                  : "bg-primary text-primary-foreground rounded-tr-sm"
              }`}>
                <p>{m.content}</p>
                <p className={`text-xs mt-1 ${m.role === "assistant" ? "text-muted-foreground" : "text-primary-foreground/70"}`}>
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function ConversationsTab() {
  const [convs, setConvs] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(api("/bot/conversations"));
      setConvs(await r.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-lg">Active Conversations</h2>
          <p className="text-sm text-muted-foreground">{convs.length} conversation{convs.length !== 1 ? "s" : ""} total</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} className="gap-2">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </Button>
      </div>

      {loading ? (
        Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)
      ) : convs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <MessageCircle className="w-12 h-12 mb-3 opacity-30" />
          <p className="font-medium text-foreground">No conversations yet</p>
          <p className="text-sm">Send outreach to IoT prospects to start conversations.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {convs.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className="w-full flex items-center gap-4 p-4 border rounded-lg bg-card hover:bg-muted/30 transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="font-medium truncate">{c.leadName}</p>
                  <span className="text-xs text-muted-foreground ml-2 shrink-0">
                    {new Date(c.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground truncate mt-0.5">
                  {c.lastMessage ?? "No messages yet"}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {c.messageCount} messages
                  </span>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {c.leadCity}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>
          ))}
        </div>
      )}

      {selectedId !== null && (
        <ConversationDetail id={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

export default function BotPage() {
  const [tab, setTab] = useState<"connect" | "prospects" | "conversations">("connect");
  const [status, setStatus] = useState<StatusData>({ status: "disconnected", qrCode: null, phone: null });

  const pollStatus = useCallback(async () => {
    try {
      const r = await fetch(api("/bot/status"));
      if (r.ok) setStatus(await r.json());
    } catch {}
  }, []);

  useEffect(() => {
    pollStatus();
    const interval = setInterval(pollStatus, 4000);
    return () => clearInterval(interval);
  }, [pollStatus]);

  const handleConnect = async () => {
    await fetch(api("/bot/connect"), { method: "POST" });
    setTimeout(pollStatus, 1000);
  };

  const handleDisconnect = async () => {
    await fetch(api("/bot/disconnect"), { method: "POST" });
    setTimeout(pollStatus, 500);
  };

  const tabs = [
    { key: "connect", label: "Connection", icon: Wifi },
    { key: "prospects", label: "IoT Prospects", icon: Zap },
    { key: "conversations", label: "Conversations", icon: MessageCircle },
  ] as const;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background">
      <div className="px-6 py-4 border-b border-border bg-card shrink-0 flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bot className="w-6 h-6 text-primary" />
            WhatsApp Bot
          </h1>
          <p className="text-sm text-muted-foreground">AI sales agent for SigmaKnight Solutions outreach</p>
        </div>
        <div className="flex items-center">
          <StatusBadge status={status.status} />
        </div>
      </div>

      <div className="px-6 pt-4 shrink-0 border-b border-border">
        <div className="flex gap-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-t-md border-b-2 transition-colors -mb-px ${
                tab === key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {tab === "connect" && (
          <ConnectionTab status={status} onConnect={handleConnect} onDisconnect={handleDisconnect} />
        )}
        {tab === "prospects" && <ProspectsTab botConnected={status.status === "connected"} />}
        {tab === "conversations" && <ConversationsTab />}
      </div>
    </div>
  );
}
