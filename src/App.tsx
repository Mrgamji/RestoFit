import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/lib/cart-context";
import { LocationProvider } from "@/context/location-context";
import Header from "@/components/customer/Header";
import BottomNav from "@/components/customer/BottomNav";
import Chatbot from "@/components/customer/Chatbot";
import Index from "./pages/Index";
import RestaurantDetail from "./pages/RestaurantDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import SearchPage from "./pages/SearchPage";
import Account from "./pages/Account";
import AuthPage from "./pages/AuthPage";
import RestaurantAuth from "./pages/RestaurantAuth";
import RestaurantOnboarding from "./pages/RestaurantOnboarding";
import RestaurantKYCStatus from "./pages/RestaurantKYCStatus";
import RestaurantDashboard from "./pages/RestaurantDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ApiDeveloperPortal from "./pages/ApiDeveloperPortal";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const CustomerLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <Header />
    <main>{children}</main>
    <BottomNav />
  </>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <CartProvider>
        <LocationProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<CustomerLayout><Index /></CustomerLayout>} />
            <Route path="/restaurant/:id" element={<CustomerLayout><RestaurantDetail /></CustomerLayout>} />
            <Route path="/cart" element={<CustomerLayout><Cart /></CustomerLayout>} />
            <Route path="/checkout" element={<CustomerLayout><Checkout /></CustomerLayout>} />
            <Route path="/orders" element={<CustomerLayout><Orders /></CustomerLayout>} />
            <Route path="/search" element={<CustomerLayout><SearchPage /></CustomerLayout>} />
            <Route path="/account" element={<CustomerLayout><Account /></CustomerLayout>} />
            <Route path="/auth" element={<CustomerLayout><AuthPage /></CustomerLayout>} />
            {/* Restaurant partner routes */}
            <Route path="/partner" element={<RestaurantAuth />} />
            <Route path="/restaurant-onboarding" element={<RestaurantOnboarding />} />
            <Route path="/restaurant-kyc-status" element={<RestaurantKYCStatus />} />
            <Route path="/restaurant-dashboard" element={<RestaurantDashboard />} />
            <Route path="/developer" element={<ApiDeveloperPortal />} />
            {/* Admin */}
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Chatbot />
        </BrowserRouter>
        </LocationProvider>
      </CartProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
