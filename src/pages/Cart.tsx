import { useCart } from "@/lib/cart-context";
import { formatNaira } from "@/lib/format";
import { calculateServiceFee } from "@/lib/pricing";
import { Minus, Plus, Trash2, ArrowLeft, ShoppingCart, Info, Package, GlassWater } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate } from "react-router-dom";

const Cart = () => {
  const { items, updateQuantity, removeItem, clearCart, subtotal } = useCart();
  const navigate = useNavigate();

  const serviceFee = items.length > 0 ? calculateServiceFee(subtotal) : 0;
  // Show estimated delivery (actual calculated at checkout with address)
  const estDelivery = items.length > 0 ? 500 : 0;

  if (items.length === 0) {
    return (
      <div className="container py-20 text-center">
        <ShoppingCart className="w-16 h-16 text-muted-foreground/30 mx-auto" />
        <h2 className="mt-4 text-lg font-bold text-foreground">Your cart is empty</h2>
        <p className="text-sm text-muted-foreground mt-1">Add items from a restaurant to get started</p>
        <Link to="/" className="inline-block mt-4 px-6 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium">
          Browse Restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="pb-32 md:pb-6">
      <div className="container py-4">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Your Cart</h1>
          <button onClick={clearCart} className="ml-auto text-xs text-destructive hover:underline">Clear all</button>
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3 bg-card border rounded-lg p-3">
              <img src={item.image} alt={item.name} className="w-14 h-14 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-semibold text-foreground truncate">{item.name}</h3>
                  {item.isCombo && <Badge variant="secondary" className="text-[9px] shrink-0"><Package className="w-2.5 h-2.5 mr-0.5" />Combo</Badge>}
                  {item.isDrink && <Badge variant="secondary" className="text-[9px] shrink-0"><GlassWater className="w-2.5 h-2.5 mr-0.5" />Drink</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">{item.restaurantName}</p>
                <p className="text-sm font-bold text-foreground mt-1">{formatNaira(item.price * item.quantity)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                  <Plus className="w-3 h-3" />
                </button>
              </div>
              <button onClick={() => removeItem(item.id)} className="p-1.5 text-destructive hover:bg-destructive/10 rounded">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="mt-6 bg-card border rounded-lg p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Food subtotal</span>
            <span className="text-foreground font-medium">{formatNaira(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground flex items-center gap-1">
              Service fee
              <Info className="w-3 h-3 text-muted-foreground/50" />
            </span>
            <span className="text-foreground">{formatNaira(serviceFee)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Delivery fee (est.)</span>
            <span className="text-foreground">from {formatNaira(estDelivery)}</span>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Exact delivery fee calculated at checkout based on distance. Promos apply to delivery only.
          </p>
          <div className="border-t pt-2 flex justify-between text-base font-bold">
            <span>Estimated Total</span>
            <span className="text-primary">{formatNaira(subtotal + serviceFee + estDelivery)}</span>
          </div>
        </div>

        <button
          onClick={() => navigate("/checkout")}
          className="w-full mt-4 py-3 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity"
        >
          Proceed to Checkout
        </button>
      </div>
    </div>
  );
};

export default Cart;
