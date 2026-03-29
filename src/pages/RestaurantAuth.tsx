import { useState } from "react";
import { ArrowLeft, Mail, Lock, Eye, EyeOff, Loader2, Store, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

type AuthType = "restaurant" | "admin";

const RestaurantAuth = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [authType, setAuthType] = useState<AuthType>("restaurant");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");

  const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint =
        authType === "admin"
          ? "/api/admin/auth/login"
          : mode === "login"
          ? "/api/restaurant/auth/login"
          : "/api/restaurant/auth/register";

      const body =
        authType === "admin"
          ? { email, password }
          : mode === "login"
          ? { email, password }
          : { email, password, business_name: businessName, owner_name: ownerName, phone };

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed");

      localStorage.setItem("restofit_token", data.token);
      localStorage.setItem("restofit_role", authType);

      toast({ title: mode === "login" ? "Welcome back! 🎉" : "Registration successful! 🎉" });

      if (authType === "admin") {
        navigate("/admin");
      } else if (data.kyc_status === "pending" || data.kyc_status === "not_started") {
        navigate("/restaurant-onboarding");
      } else {
        navigate("/restaurant-dashboard");
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const isValid =
    authType === "admin"
      ? email.trim() && password.trim()
      : mode === "login"
      ? email.trim() && password.trim()
      : email.trim() && password.trim() && businessName.trim() && ownerName.trim() && phone.trim();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="bg-card border-b">
        <div className="container flex items-center gap-3 h-14">
          <button onClick={() => navigate("/")} className="p-2 rounded-lg hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-sm font-bold text-foreground">Partner Portal</h1>
        </div>
      </header>

      <div className="flex-1 container py-6 max-w-md mx-auto">
        {/* Auth type toggle */}
        <div className="flex bg-muted rounded-lg p-1 mb-6">
          <button
            onClick={() => { setAuthType("restaurant"); setMode("login"); }}
            className={`flex-1 py-2.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 ${
              authType === "restaurant" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <Store className="w-3.5 h-3.5" /> Restaurant
          </button>
          <button
            onClick={() => { setAuthType("admin"); setMode("login"); }}
            className={`flex-1 py-2.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 ${
              authType === "admin" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            <Shield className="w-3.5 h-3.5" /> Admin
          </button>
        </div>

        {/* Logo */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
            <span className="text-2xl">{authType === "admin" ? "⚙️" : "🍽️"}</span>
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {authType === "admin"
              ? "Admin Login"
              : mode === "login"
              ? "Restaurant Login"
              : "Register Your Restaurant"}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {authType === "admin"
              ? "Access the Restofit operations dashboard"
              : mode === "login"
              ? "Manage your restaurant on Restofit"
              : "Join Restofit and start receiving orders"}
          </p>
        </div>

        {/* Login/Register toggle (restaurant only) */}
        {authType === "restaurant" && (
          <div className="flex bg-muted rounded-lg p-1 mb-5">
            <button
              onClick={() => setMode("login")}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
                mode === "login" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setMode("register")}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
                mode === "register" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              }`}
            >
              Register
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {authType === "restaurant" && mode === "register" && (
            <>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Business / Restaurant name"
                className="w-full p-3 text-sm rounded-lg bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Owner's full name"
                className="w-full p-3 text-sm rounded-lg bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone number (e.g. 08012345678)"
                className="w-full p-3 text-sm rounded-lg bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </>
          )}

          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full pl-10 pr-4 py-3 text-sm rounded-lg bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full pl-10 pr-10 py-3 text-sm rounded-lg bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={!isValid || loading}
            className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Please wait…
              </>
            ) : authType === "admin" ? (
              "Sign In to Admin"
            ) : mode === "login" ? (
              "Sign In"
            ) : (
              "Create Restaurant Account"
            )}
          </button>
        </form>

        {authType === "restaurant" && (
          <p className="text-center text-xs text-muted-foreground mt-5">
            {mode === "login" ? "New to Restofit? " : "Already registered? "}
            <button onClick={() => setMode(mode === "login" ? "register" : "login")} className="text-primary font-medium">
              {mode === "login" ? "Register your restaurant" : "Sign In"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
};

export default RestaurantAuth;
