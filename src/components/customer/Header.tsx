import { ShoppingCart, MapPin, Search, User, Menu, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "@/lib/cart-context";
import { useState } from "react";
import LocationSelector from "@/components/customer/LocationSelector";
import { useLocationContext } from "@/context/location-context";

const Header = () => {
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const { label } = useLocationContext();

  return (
    <header className="sticky top-0 z-50 bg-card border-b shadow-sm">
      <div className="container flex items-center justify-between h-14 gap-3">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-white border-2 border-green-500 flex items-center justify-center">
            <img src="/logo.png" alt="Restofit Logo" className="w-6 h-6 object-contain" />
          </div>
          <span className="font-bold text-lg text-foreground hidden sm:block">Restofit</span>
        </Link>

        <div className="hidden md:flex items-center gap-2 text-sm text-muted-foreground">
          <LocationSelector compact />
        </div>

        <div className="flex-1 max-w-md hidden md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search food, restaurants, cuisines…"
              className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
              onFocus={() => navigate("/search")}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => navigate("/cart")} className="relative p-2 rounded-lg hover:bg-muted transition-colors">
            <ShoppingCart className="w-5 h-5 text-foreground" />
            {totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-secondary text-secondary-foreground text-xs font-bold rounded-full flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </button>
          <Link to="/account" className="p-2 rounded-lg hover:bg-muted transition-colors hidden sm:block">
            <User className="w-5 h-5 text-foreground" />
          </Link>
          <button onClick={() => setMenuOpen(!menuOpen)} className="p-2 rounded-lg hover:bg-muted transition-colors md:hidden">
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t bg-card animate-slide-up">
          <div className="container py-3 space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="w-4 h-4 text-primary shrink-0" />
              <span className="truncate">{label}</span>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search restaurants or food..."
                className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
                onFocus={() => { navigate("/search"); setMenuOpen(false); }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Link to="/account" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted text-sm">
                <User className="w-4 h-4" /> My Account
              </Link>
              <Link to="/orders" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted text-sm">
                📦 My Orders
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
