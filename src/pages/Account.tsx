import { ArrowLeft, User, MapPin, Gift, Headphones, LogOut, ChevronRight, ClipboardList } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

const menuItems = [
  { icon: ClipboardList, label: "My Orders", to: "/orders" },
  { icon: MapPin, label: "Saved Addresses", to: "#" },
  { icon: Gift, label: "Referrals & Rewards", to: "#" },
  { icon: Headphones, label: "Help & Support", to: "#" },
];

const Account = () => {
  const navigate = useNavigate();

  return (
    <div className="pb-20 md:pb-6">
      <div className="container py-4">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Account</h1>
        </div>

        {/* Profile Card */}
        <div className="bg-card border rounded-lg p-4 flex items-center gap-4 mb-6">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="w-7 h-7 text-primary" />
          </div>
          <div>
            <h2 className="font-bold text-foreground">Guest User</h2>
            <p className="text-sm text-muted-foreground">Sign in for a personalized experience</p>
          </div>
        </div>

        <Link to="/auth" className="block w-full py-2.5 bg-primary text-primary-foreground rounded-lg font-semibold text-sm mb-6 text-center">
          Sign In / Create Account
        </Link>

        {/* Menu */}
        <div className="bg-card border rounded-lg divide-y">
          {menuItems.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="flex items-center gap-3 p-4 hover:bg-muted transition-colors"
            >
              <item.icon className="w-5 h-5 text-muted-foreground" />
              <span className="flex-1 text-sm text-foreground">{item.label}</span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Link>
          ))}
        </div>

        {/* Dashboard Links */}
        <div className="mt-6 bg-card border rounded-lg divide-y">
          <Link to="/partner" className="flex items-center gap-3 p-4 hover:bg-muted transition-colors">
            <span className="text-lg">🍽️</span>
            <span className="flex-1 text-sm text-foreground">Restaurant Partner Portal</span>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <Link to="/partner" className="flex items-center gap-3 p-4 hover:bg-muted transition-colors">
            <span className="text-lg">⚙️</span>
            <span className="flex-1 text-sm text-foreground">Admin Dashboard</span>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Account;
