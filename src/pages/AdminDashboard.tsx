import { useState } from "react";
import { ArrowLeft, Users, Store, Package, TrendingUp, AlertTriangle, CheckCircle2, XCircle, DollarSign, MapPin, Save, Navigation } from "lucide-react";
import { Link } from "react-router-dom";
import { formatNaira } from "@/lib/format";
import { restaurants as allRestaurants } from "@/lib/mock-data";
import RestaurantMap from "@/components/customer/RestaurantMap";
import { useToast } from "@/hooks/use-toast";

const stats = [
  { label: "Total GMV", value: formatNaira(8540000), icon: DollarSign, color: "text-success", change: "+12.3%" },
  { label: "Active Users", value: "2,341", icon: Users, color: "text-info", change: "+8.1%" },
  { label: "Restaurants", value: "47", icon: Store, color: "text-primary", change: "+3" },
  { label: "Orders Today", value: "186", icon: Package, color: "text-warning", change: "+22%" },
];

const pendingRestaurants = [
  { name: "Bukka Hut Express", owner: "Abiola Johnson", location: "Garki, Abuja", date: "2 hours ago" },
  { name: "Tasty Bites", owner: "Chinedu Okafor", location: "Maitama, Abuja", date: "5 hours ago" },
];

const recentIssues = [
  { type: "Failed Payment", description: "Order RF-M2K4 — Paystack timeout", time: "10 min ago" },
  { type: "Restaurant Offline", description: "Kilimanjaro hasn't responded to 3 orders", time: "25 min ago" },
];

type Tab = "overview" | "locations";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const { toast } = useToast();

  // Coordinate management state
  const [coordEdits, setCoordEdits] = useState<Record<string, { lat: string; lng: string }>>(
    Object.fromEntries(allRestaurants.map((r) => [r.id, { lat: String(r.lat), lng: String(r.lng) }]))
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const handleSaveCoords = (id: string) => {
    const edit = coordEdits[id];
    const lat = parseFloat(edit.lat);
    const lng = parseFloat(edit.lng);

    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      toast({ title: "Invalid coordinates", description: "Lat must be -90 to 90, Lng must be -180 to 180", variant: "destructive" });
      return;
    }

    // In production this would call the API
    toast({ title: `📍 Coordinates saved for ${allRestaurants.find((r) => r.id === id)?.name}` });
    setEditingId(null);
    setPreviewId(id);
  };

  const previewRestaurants = previewId
    ? allRestaurants.map((r) =>
        r.id === previewId
          ? { ...r, lat: parseFloat(coordEdits[previewId].lat), lng: parseFloat(coordEdits[previewId].lng) }
          : r
      )
    : allRestaurants;

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b sticky top-0 z-50">
        <div className="container flex items-center gap-3 h-14">
          <Link to="/" className="p-2 rounded-lg hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-sm font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-[10px] text-muted-foreground">Restofit Operations</p>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="container pt-3">
        <div className="flex bg-muted rounded-lg p-1 mb-4">
          <button
            onClick={() => setActiveTab("overview")}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
              activeTab === "overview" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab("locations")}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1 ${
              activeTab === "locations" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <MapPin className="w-3 h-3" /> Locations
          </button>
        </div>
      </div>

      {activeTab === "overview" && (
        <div className="container pb-6 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="bg-card border rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wide">{s.label}</span>
                </div>
                <p className="text-lg font-bold text-foreground mt-1">{s.value}</p>
                <span className="text-[10px] text-success font-medium">{s.change}</span>
              </div>
            ))}
          </div>

          {/* Pending Restaurants */}
          <div>
            <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
              <Store className="w-4 h-4" /> Pending Approvals
            </h2>
            <div className="space-y-2">
              {pendingRestaurants.map((r) => (
                <div key={r.name} className="bg-card border rounded-lg p-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-sm text-foreground">{r.name}</h3>
                      <p className="text-xs text-muted-foreground">{r.owner} • {r.location}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{r.date}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button className="flex items-center gap-1 flex-1 justify-center py-1.5 bg-primary text-primary-foreground text-xs font-medium rounded-lg">
                      <CheckCircle2 className="w-3 h-3" /> Approve
                    </button>
                    <button className="flex items-center gap-1 flex-1 justify-center py-1.5 bg-destructive text-destructive-foreground text-xs font-medium rounded-lg">
                      <XCircle className="w-3 h-3" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Issues */}
          <div>
            <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-warning" /> Recent Issues
            </h2>
            <div className="space-y-2">
              {recentIssues.map((issue, i) => (
                <div key={i} className="bg-card border border-warning/20 rounded-lg p-3">
                  <h3 className="font-semibold text-sm text-foreground">{issue.type}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{issue.description}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{issue.time}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Nav */}
          <div className="grid grid-cols-2 gap-3">
            {["Manage Users", "Manage Orders", "Promo Campaigns", "Commission Settings"].map((label) => (
              <button key={label} className="bg-card border rounded-lg p-4 text-center hover:bg-muted transition-colors">
                <span className="text-xs text-foreground font-medium">{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {activeTab === "locations" && (
        <div className="container pb-6 space-y-4">
          {/* Map overview */}
          <div>
            <h2 className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
              <Navigation className="w-4 h-4 text-primary" /> All Restaurant Locations
            </h2>
            <RestaurantMap
              restaurants={previewRestaurants}
              selectedId={previewId}
              onSelect={(id) => setPreviewId(id)}
              className="h-48 md:h-64"
            />
            <p className="text-[10px] text-muted-foreground mt-1">Click a marker to highlight • Edit coordinates below</p>
          </div>

          {/* Restaurant coordinate list */}
          <div className="space-y-2">
            {allRestaurants.map((r) => {
              const isEditing = editingId === r.id;
              const edit = coordEdits[r.id];

              return (
                <div
                  key={r.id}
                  className={`bg-card border rounded-lg p-3 transition-colors ${
                    previewId === r.id ? "border-primary" : ""
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{r.name}</h3>
                      <p className="text-[10px] text-muted-foreground">{r.location}</p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => setPreviewId(r.id)}
                        className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"
                        title="Show on map"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="flex gap-2 mt-2 animate-fade-in">
                      <div className="flex-1">
                        <label className="text-[10px] text-muted-foreground">Latitude</label>
                        <input
                          type="text"
                          value={edit.lat}
                          onChange={(e) =>
                            setCoordEdits((prev) => ({ ...prev, [r.id]: { ...prev[r.id], lat: e.target.value } }))
                          }
                          className="w-full p-2 text-xs rounded-md bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono"
                          placeholder="e.g. 9.0765"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="text-[10px] text-muted-foreground">Longitude</label>
                        <input
                          type="text"
                          value={edit.lng}
                          onChange={(e) =>
                            setCoordEdits((prev) => ({ ...prev, [r.id]: { ...prev[r.id], lng: e.target.value } }))
                          }
                          className="w-full p-2 text-xs rounded-md bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30 font-mono"
                          placeholder="e.g. 7.4898"
                        />
                      </div>
                      <div className="flex items-end gap-1">
                        <button
                          onClick={() => handleSaveCoords(r.id)}
                          className="p-2 bg-primary text-primary-foreground rounded-md"
                          title="Save"
                        >
                          <Save className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setCoordEdits((prev) => ({ ...prev, [r.id]: { lat: String(r.lat), lng: String(r.lng) } }));
                            setEditingId(null);
                          }}
                          className="p-2 bg-muted text-muted-foreground rounded-md"
                          title="Cancel"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-[10px] text-muted-foreground font-mono">
                        {edit.lat}, {edit.lng}
                      </p>
                      <button
                        onClick={() => { setEditingId(r.id); setPreviewId(r.id); }}
                        className="text-[10px] text-primary font-medium"
                      >
                        Edit Coordinates
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
