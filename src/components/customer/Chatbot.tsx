import { useCallback, useRef, useState } from "react";
import { MessageCircle, Send, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { postChat } from "@/services/api";

function getUserIdFromToken(): string | null {
  const t = localStorage.getItem("restofit_token");
  if (!t) return null;
  try {
    const payload = JSON.parse(atob(t.split(".")[1]));
    return payload.id || null;
  } catch {
    return null;
  }
}

const Chatbot = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<{ role: "user" | "bot"; text: string }[]>([
    { role: "bot", text: "How far! I be your RestoFit foodie plug. Ask me about jollof, suya, or food for your area." },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    setLoading(true);
    try {
      const userId = getUserIdFromToken();
      const { reply } = await postChat(text, userId);
      setMessages((m) => [...m, { role: "bot", text: reply }]);
    } catch {
      setMessages((m) => [...m, { role: "bot", text: "Network no gree. Try again abeg." }]);
    } finally {
      setLoading(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  }, [input, loading]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 z-[60] md:bottom-6 flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-3 shadow-lg hover:opacity-95 transition-all animate-fade-in"
        aria-label="Open chat"
      >
        <Sparkles className="w-5 h-5" />
        <span className="text-sm font-semibold hidden sm:inline">AI Foodie</span>
        <MessageCircle className="w-5 h-5 sm:hidden" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-end p-4 sm:p-6 pointer-events-none">
          <div
            className="absolute inset-0 bg-foreground/40 pointer-events-auto sm:bg-transparent sm:pointer-events-none"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="relative w-full max-w-md pointer-events-auto rounded-2xl border bg-card shadow-2xl flex flex-col max-h-[min(560px,85vh)] animate-slide-up">
            <div className="flex items-center justify-between px-4 py-3 border-b bg-primary text-primary-foreground rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                <span className="font-semibold">RestoFit AI</span>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="p-1 rounded-lg hover:bg-primary-foreground/10">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm ${
                      m.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-md"
                        : "bg-muted text-foreground rounded-bl-md"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && (
                <p className="text-xs text-muted-foreground">E dey think small…</p>
              )}
              <div ref={endRef} />
            </div>
            <div className="p-3 border-t flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Try: spicy jollof in Lagos"
                className="flex-1 rounded-xl border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <Button size="icon" onClick={send} disabled={loading}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Chatbot;
