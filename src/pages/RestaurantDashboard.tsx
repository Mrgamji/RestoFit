import { ArrowLeft, Package, TrendingUp, Clock, DollarSign, Plus, ToggleLeft, Code } from "lucide-react";
import { Link } from "react-router-dom";
import { formatNaira } from "@/lib/format";

const stats = [
  { label: "Today's Revenue", value: formatNaira(45600), icon: DollarSign, color: "text-success" },
  { label: "Orders Today", value: "23", icon: Package, color: "text-info" },
  { label: "Avg Prep Time", value: "18 min", icon: Clock, color: "text-warning" },
  { label: "This Week", value: formatNaira(312400), icon: TrendingUp, color: "text-primary" },
];

const recentOrders = [
  { id: "RF-X1K2", items: "Jollof Rice x2, Suya x1", total: 6500, status: "New", time: "2 min ago" },
  { id: "RF-Y3M4", items: "Pounded Yam & Egusi x1", total: 3000, status: "Preparing", time: "8 min ago" },
  { id: "RF-Z5N6", items: "Fried Rice & Turkey x3", total: 8400, status: "Ready", time: "15 min ago" },
];

const RestaurantDashboard = () => {
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b sticky top-0 z-50">
        <div className="container flex items-center gap-3 h-14">
          <Link to="/" className="p-2 rounded-lg hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-sm font-bold text-foreground">Mama Put Kitchen</h1>
            <p className="text-[10px] text-success font-medium">● Open</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ToggleLeft className="w-5 h-5 text-success" />
            <span className="text-xs text-muted-foreground">Accepting orders</span>
          </div>
        </div>
      </header>

      <div className="container py-4 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="bg-card border rounded-lg p-3">
              <div className="flex items-center gap-2">
                <s.icon className={`w-4 h-4 ${s.color}`} />
                <span className="text-[10px] text-muted-foreground uppercase tracking-wide">{s.label}</span>
              </div>
              <p className="text-lg font-bold text-foreground mt-1">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Recent Orders */}
        <div>
          <h2 className="text-sm font-bold text-foreground mb-3">Recent Orders</h2>
          <div className="space-y-2">
            {recentOrders.map((order) => (
              <div key={order.id} className="bg-card border rounded-lg p-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs text-muted-foreground">{order.id}</span>
                    <p className="text-sm text-foreground mt-0.5">{order.items}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{order.time}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-semibold ${
                      order.status === "New" ? "text-secondary" : order.status === "Preparing" ? "text-warning" : "text-success"
                    }`}>{order.status}</span>
                    <p className="text-sm font-bold text-foreground mt-0.5">{formatNaira(order.total)}</p>
                  </div>
                </div>
                {order.status === "New" && (
                  <div className="flex gap-2 mt-2">
                    <button className="flex-1 py-1.5 bg-primary text-primary-foreground text-xs font-medium rounded-lg">Accept</button>
                    <button className="flex-1 py-1.5 bg-destructive text-destructive-foreground text-xs font-medium rounded-lg">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-sm font-bold text-foreground mb-3">Quick Actions</h2>
          <div className="grid grid-cols-3 gap-3">
            <button className="bg-card border rounded-lg p-4 text-center hover:bg-muted transition-colors">
              <Plus className="w-6 h-6 text-primary mx-auto" />
              <span className="text-xs text-foreground mt-1 block">Add Menu Item</span>
            </button>
            <button className="bg-card border rounded-lg p-4 text-center hover:bg-muted transition-colors">
              <TrendingUp className="w-6 h-6 text-primary mx-auto" />
              <span className="text-xs text-foreground mt-1 block">View Analytics</span>
            </button>
            <Link to="/developer" className="bg-card border rounded-lg p-4 text-center hover:bg-muted transition-colors">
              <Code className="w-6 h-6 text-primary mx-auto" />
              <span className="text-xs text-foreground mt-1 block">API & Integrations</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RestaurantDashboard;
