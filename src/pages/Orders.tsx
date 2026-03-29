import { ArrowLeft, Package, ChevronRight, RotateCcw, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatNaira } from "@/lib/format";
import { getOrders, getOrder, isLoggedIn } from "@/lib/api";
import { useCart } from "@/lib/cart-context";
import { fetchRestaurant } from "@/services/api";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const Orders = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addItem, clearCart } = useCart();
  const [repeating, setRepeating] = useState<string | null>(null);

  const { data: orders, isLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: () => getOrders(),
    enabled: isLoggedIn(),
  });

  const repeatOrder = async (orderId: string) => {
    setRepeating(orderId);
    try {
      const order = await getOrder(orderId);
      if (!order?.items?.length) {
        toast({ title: "Nothing to repeat", variant: "destructive" });
        return;
      }
      clearCart();
      for (const it of order.items) {
        const { menu } = await fetchRestaurant(it.restaurant_id);
        const mi = menu.find((m) => m.id === it.menu_item_id);
        if (mi) {
          for (let q = 0; q < (it.quantity || 1); q++) {
            addItem(mi, it.restaurant_id, it.restaurant_name);
          }
        }
      }
      toast({ title: "Added to cart", description: "Your last order items dey cart now." });
      navigate("/cart");
    } catch {
      toast({ title: "Could not repeat order", variant: "destructive" });
    } finally {
      setRepeating(null);
    }
  };

  if (!isLoggedIn()) {
    return (
      <div className="pb-20 md:pb-6">
        <div className="container py-10 text-center">
          <p className="text-muted-foreground">Sign in to see your orders.</p>
          <Button className="mt-4" onClick={() => navigate("/auth")}>
            Sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-20 md:pb-6">
      <div className="container py-4">
        <div className="flex items-center gap-3 mb-4">
          <button type="button" onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-foreground">My Orders</h1>
        </div>

        {isLoading && (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        )}

        {!isLoading && (!orders || orders.length === 0) && (
          <div className="text-center py-16">
            <Package className="w-16 h-16 text-muted-foreground/30 mx-auto" />
            <h2 className="mt-4 text-lg font-bold">No orders yet</h2>
            <p className="text-sm text-muted-foreground mt-1">Your orders will appear here</p>
          </div>
        )}

        {!isLoading && orders && orders.length > 0 && (
          <div className="space-y-3">
            {orders.map((order: { id: string; confirmation_code?: string; status?: string; total?: number; created_at?: string; items?: { name: string }[] }) => {
              const code = order.confirmation_code || order.id;
              const itemsSummary = order.items?.map((i) => i.name).join(", ") || "—";
              return (
                <div key={order.id} className="bg-card border rounded-lg p-4 animate-fade-in">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-muted-foreground">{code}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{itemsSummary}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1" />
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-2 border-t gap-2 flex-wrap">
                    <span className="text-xs font-semibold capitalize text-foreground">{order.status || "pending"}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">{formatNaira(order.total || 0)}</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="gap-1 text-xs"
                        disabled={repeating === order.id}
                        onClick={() => repeatOrder(order.id)}
                      >
                        {repeating === order.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="w-3.5 h-3.5" />
                        )}
                        Order again
                      </Button>
                    </div>
                  </div>
                  {order.created_at && (
                    <p className="text-[10px] text-muted-foreground mt-2">{order.created_at}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
