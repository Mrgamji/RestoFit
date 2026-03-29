import { useState } from "react";
import { ArrowLeft, Key, Copy, Eye, EyeOff, Trash2, Plus, Shield, Webhook, Code, BookOpen, ChevronDown, ChevronRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { generateApiKey, listApiKeys, revokeApiKey } from "@/lib/api";

const SCOPES = [
  { value: "read", label: "Read", desc: "View restaurant, menu, reviews" },
  { value: "orders", label: "Orders", desc: "Create, view, accept/reject orders" },
  { value: "menu", label: "Menu", desc: "Add, update, delete menu items" },
  { value: "webhooks", label: "Webhooks", desc: "Subscribe to real-time events" },
  { value: "full", label: "Full Access", desc: "All permissions" },
];

const API_DOCS = [
  {
    section: "Authentication",
    endpoints: [
      { method: "Header", path: "X-API-Key: rf_live_xxx", desc: "Pass your API key in every request header" },
    ],
  },
  {
    section: "Restaurant Profile",
    endpoints: [
      { method: "GET", path: "/api/external/v1/restaurant", desc: "Get your restaurant profile, hours, location" },
    ],
  },
  {
    section: "Menu Management",
    endpoints: [
      { method: "GET", path: "/api/external/v1/menu", desc: "List all menu items with categories" },
      { method: "POST", path: "/api/external/v1/menu", desc: "Add a new menu item (name, price, category)" },
      { method: "PUT", path: "/api/external/v1/menu/:id", desc: "Update a menu item" },
      { method: "DELETE", path: "/api/external/v1/menu/:id", desc: "Remove a menu item" },
      { method: "PATCH", path: "/api/external/v1/menu/:id/availability", desc: "Toggle item availability" },
    ],
  },
  {
    section: "Order Management",
    endpoints: [
      { method: "GET", path: "/api/external/v1/orders", desc: "List orders (filter by ?status=pending)" },
      { method: "GET", path: "/api/external/v1/orders/:id", desc: "Get single order details" },
      { method: "POST", path: "/api/external/v1/orders/:id/accept", desc: "Accept a pending order" },
      { method: "POST", path: "/api/external/v1/orders/:id/reject", desc: "Reject an order (with reason)" },
      { method: "PATCH", path: "/api/external/v1/orders/:id/status", desc: "Update order status" },
    ],
  },
  {
    section: "Place Order (3rd Party)",
    endpoints: [
      { method: "POST", path: "/api/external/v1/orders", desc: "Place order on behalf of a customer" },
    ],
  },
  {
    section: "Webhooks",
    endpoints: [
      { method: "POST", path: "/api/external/v1/webhooks", desc: "Subscribe to events (order.created, etc.)" },
      { method: "GET", path: "/api/external/v1/webhooks", desc: "List webhook subscriptions" },
      { method: "DELETE", path: "/api/external/v1/webhooks/:id", desc: "Remove a webhook" },
    ],
  },
  {
    section: "Public Discovery (No Auth)",
    endpoints: [
      { method: "GET", path: "/api/external/v1/public/restaurants", desc: "Search restaurants (?search=&cuisine=&location=)" },
      { method: "GET", path: "/api/external/v1/public/restaurants/:id", desc: "Get restaurant details + available menu" },
    ],
  },
];

const methodColors: Record<string, string> = {
  GET: "bg-emerald-500/15 text-emerald-700 border-emerald-200",
  POST: "bg-blue-500/15 text-blue-700 border-blue-200",
  PUT: "bg-amber-500/15 text-amber-700 border-amber-200",
  PATCH: "bg-purple-500/15 text-purple-700 border-purple-200",
  DELETE: "bg-red-500/15 text-red-700 border-red-200",
  Header: "bg-muted text-muted-foreground border-border",
};

const ApiDeveloperPortal = () => {
  const [tab, setTab] = useState<"keys" | "docs">("keys");
  const [keys, setKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<string[]>(["read"]);
  const [rateLimit, setRateLimit] = useState(100);
  const [generatedKey, setGeneratedKey] = useState("");
  const [visibleKey, setVisibleKey] = useState(false);
  const [expandedDocs, setExpandedDocs] = useState<string[]>(["Authentication"]);
  const [copied, setCopied] = useState(false);

  const loadKeys = async () => {
    setLoading(true);
    try { setKeys(await listApiKeys()); } catch (e: any) { toast.error(e.message); }
    setLoading(false);
  };

  const handleCreate = async () => {
    if (!newLabel.trim()) return toast.error("Enter a label");
    try {
      const result = await generateApiKey(newLabel, selectedScopes.join(","), rateLimit);
      setGeneratedKey(result.key);
      setShowCreate(false);
      setNewLabel("");
      setSelectedScopes(["read"]);
      loadKeys();
      toast.success("API key created!");
    } catch (e: any) { toast.error(e.message); }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Revoke this key? This cannot be undone.")) return;
    try { await revokeApiKey(id); loadKeys(); toast.success("Key revoked"); } catch (e: any) { toast.error(e.message); }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied!");
  };

  const toggleScope = (scope: string) => {
    if (scope === "full") return setSelectedScopes(["full"]);
    setSelectedScopes(prev => {
      const filtered = prev.filter(s => s !== "full");
      return filtered.includes(scope) ? filtered.filter(s => s !== scope) : [...filtered, scope];
    });
  };

  const toggleDoc = (section: string) => {
    setExpandedDocs(prev => prev.includes(section) ? prev.filter(s => s !== section) : [...prev, section]);
  };

  useState(() => { loadKeys(); });

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b sticky top-0 z-50">
        <div className="container flex items-center gap-3 h-14">
          <Link to="/restaurant-dashboard" className="p-2 rounded-lg hover:bg-muted"><ArrowLeft className="w-5 h-5" /></Link>
          <div>
            <h1 className="text-sm font-bold text-foreground">Developer Portal</h1>
            <p className="text-[10px] text-muted-foreground">API Keys & Documentation</p>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="container pt-4">
        <div className="flex gap-1 bg-muted rounded-lg p-1">
          <button onClick={() => setTab("keys")} className={`flex-1 text-xs font-medium py-2 rounded-md transition-colors ${tab === "keys" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}>
            <Key className="w-3.5 h-3.5 inline mr-1" />API Keys
          </button>
          <button onClick={() => setTab("docs")} className={`flex-1 text-xs font-medium py-2 rounded-md transition-colors ${tab === "docs" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}>
            <BookOpen className="w-3.5 h-3.5 inline mr-1" />API Docs
          </button>
        </div>
      </div>

      <div className="container py-4 space-y-4">
        {tab === "keys" && (
          <>
            {/* Generated key alert */}
            {generatedKey && (
              <div className="bg-emerald-500/10 border border-emerald-200 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold text-emerald-700">New API Key — Copy it now!</span>
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs bg-card rounded p-2 font-mono break-all">
                    {visibleKey ? generatedKey : "rf_live_" + "•".repeat(40)}
                  </code>
                  <button onClick={() => setVisibleKey(!visibleKey)} className="p-1.5 rounded hover:bg-muted">
                    {visibleKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button onClick={() => copyToClipboard(generatedKey)} className="p-1.5 rounded hover:bg-muted">
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[10px] text-muted-foreground">⚠️ This key will not be shown again. Store it securely.</p>
                <Button size="sm" variant="ghost" onClick={() => setGeneratedKey("")} className="text-xs">Dismiss</Button>
              </div>
            )}

            {/* Create key */}
            {showCreate ? (
              <div className="bg-card border rounded-lg p-4 space-y-3">
                <h3 className="text-sm font-bold">Create API Key</h3>
                <div>
                  <label className="text-xs text-muted-foreground">Label</label>
                  <Input value={newLabel} onChange={e => setNewLabel(e.target.value)} placeholder="e.g. POS Integration" className="mt-1" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-2 block">Permissions</label>
                  <div className="flex flex-wrap gap-2">
                    {SCOPES.map(s => (
                      <button key={s.value} onClick={() => toggleScope(s.value)}
                        className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${selectedScopes.includes(s.value) ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-border"}`}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">{SCOPES.find(s => selectedScopes.includes(s.value))?.desc}</p>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Rate Limit (requests/day)</label>
                  <Input type="number" value={rateLimit} onChange={e => setRateLimit(+e.target.value)} className="mt-1 w-32" />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleCreate}>Generate Key</Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <Button size="sm" onClick={() => setShowCreate(true)} className="w-full"><Plus className="w-4 h-4 mr-1" />Create API Key</Button>
            )}

            {/* Key list */}
            <div className="space-y-2">
              {keys.length === 0 && !loading && (
                <div className="text-center py-8 text-muted-foreground">
                  <Key className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No API keys yet</p>
                  <p className="text-xs">Create one to start integrating</p>
                </div>
              )}
              {keys.map(k => (
                <div key={k.id} className={`bg-card border rounded-lg p-3 ${!k.is_active ? "opacity-50" : ""}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{k.label}</span>
                        {!k.is_active && <Badge variant="destructive" className="text-[10px]">Revoked</Badge>}
                      </div>
                      <code className="text-[10px] text-muted-foreground font-mono">{k.key_prefix}•••</code>
                    </div>
                    {k.is_active && (
                      <button onClick={() => handleRevoke(k.id)} className="p-2 rounded hover:bg-destructive/10 text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {k.scopes.split(",").map((s: string) => (
                      <Badge key={s} variant="secondary" className="text-[10px]">{s.trim()}</Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
                    <span>{k.requests_today} requests today</span>
                    <span>Last used: {k.last_used_at || "Never"}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === "docs" && (
          <div className="space-y-2">
            <div className="bg-card border rounded-lg p-3 mb-4">
              <h3 className="text-sm font-bold flex items-center gap-2"><Code className="w-4 h-4" />Base URL</h3>
              <code className="text-xs font-mono text-primary block mt-1">{window.location.origin}/api/external</code>
              <p className="text-[10px] text-muted-foreground mt-2">All endpoints require an API key via <code className="bg-muted px-1 rounded">X-API-Key</code> header unless marked as Public.</p>
            </div>

            {/* Quick example */}
            <div className="bg-card border rounded-lg p-3">
              <h3 className="text-xs font-bold mb-2">Quick Start (cURL)</h3>
              <pre className="text-[10px] font-mono bg-muted rounded p-2 overflow-x-auto whitespace-pre-wrap">
{`curl -H "X-API-Key: rf_live_xxx" \\
  ${window.location.origin}/api/external/v1/menu`}
              </pre>
            </div>

            {API_DOCS.map(section => (
              <div key={section.section} className="bg-card border rounded-lg overflow-hidden">
                <button onClick={() => toggleDoc(section.section)} className="w-full flex items-center justify-between p-3 hover:bg-muted/50">
                  <span className="text-sm font-semibold">{section.section}</span>
                  {expandedDocs.includes(section.section) ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
                {expandedDocs.includes(section.section) && (
                  <div className="border-t divide-y">
                    {section.endpoints.map((ep, i) => (
                      <div key={i} className="p-3 flex items-start gap-2">
                        <Badge className={`text-[10px] font-mono shrink-0 ${methodColors[ep.method] || ""}`}>{ep.method}</Badge>
                        <div>
                          <code className="text-xs font-mono text-foreground">{ep.path}</code>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{ep.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* Webhook signature verification */}
            <div className="bg-card border rounded-lg p-3">
              <h3 className="text-xs font-bold flex items-center gap-2"><Webhook className="w-4 h-4" />Webhook Signature Verification</h3>
              <pre className="text-[10px] font-mono bg-muted rounded p-2 mt-2 overflow-x-auto whitespace-pre-wrap">
{`const crypto = require("crypto");

function verifyWebhook(body, signature, secret) {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");
  return signature === expected;
}

// In your webhook handler:
app.post("/webhook", (req, res) => {
  const sig = req.headers["x-restofit-signature"];
  const event = req.headers["x-restofit-event"];
  if (!verifyWebhook(JSON.stringify(req.body), sig, YOUR_SECRET)) {
    return res.status(401).send("Invalid signature");
  }
  // Process event...
});`}
              </pre>
            </div>

            {/* Rate limits info */}
            <div className="bg-card border rounded-lg p-3">
              <h3 className="text-xs font-bold flex items-center gap-2"><Shield className="w-4 h-4" />Security & Rate Limits</h3>
              <ul className="text-[10px] text-muted-foreground mt-2 space-y-1.5">
                <li>• API keys are hashed (bcrypt) — we never store raw keys</li>
                <li>• Rate limits are per-key, per-day (default: 100/day)</li>
                <li>• Scopes restrict what each key can do</li>
                <li>• All requests are logged for audit</li>
                <li>• Webhook payloads are signed with HMAC-SHA256</li>
                <li>• Keys can be revoked instantly from the dashboard</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApiDeveloperPortal;
