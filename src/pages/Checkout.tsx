import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useCart } from "@/lib/cart-context";
import { formatNaira } from "@/lib/format";
import { placeGuestOrder, isLoggedIn, getEnplEligibility } from "@/lib/api";
import {
  calculateDeliveryFeeAsync,
  calculateServiceFee,
  applyPromo,
  availablePromos,
  getUserLocation,
  type DeliveryEstimate,
} from "@/lib/pricing";
import { restaurants } from "@/lib/mock-data";
import RestaurantMap from "@/components/customer/RestaurantMap";
import { ArrowLeft, CreditCard, Banknote, Building2, CheckCircle2, Loader2, Tag, X, Truck, Info, MapPin, Navigation, LocateFixed, CalendarClock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

const paymentMethods = [
  { id: "paystack", label: "Pay with Card (Paystack)", icon: CreditCard },
  { id: "transfer", label: "Bank Transfer", icon: Building2 },
  { id: "cash", label: "Cash on Delivery", icon: Banknote },
  { id: "enpl", label: "Eat Now, Pay Later", icon: CalendarClock },
];

const Checkout = () => {
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [payment, setPayment] = useState("paystack");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [deliveryInfo, setDeliveryInfo] = useState<DeliveryEstimate>({
    distanceKm: 0,
    deliveryFee: 1000,
    breakdown: "Enter address for exact fee",
    geocoded: false,
  });
  const [orderResult, setOrderResult] = useState<{
    confirmationCode: string;
    isNewUser: boolean;
  } | null>(null);
  const [enplEligible, setEnplEligible] = useState(false);
  const [enplInfo, setEnplInfo] = useState<{
    total_delivered_orders: number;
    orders_remaining: number;
    has_active_enpl: boolean;
    max_amount: number;
  } | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const restaurantId = items.length > 0 ? items[0].restaurantId : "1";
  const restaurant = restaurants.find((r) => r.id === restaurantId);

  // Check ENPL eligibility
  useEffect(() => {
    if (isLoggedIn()) {
      getEnplEligibility().then(data => {
        setEnplEligible(data.eligible);
        setEnplInfo(data);
      }).catch(() => {});
    }
  }, []);

  // Debounced geocoding when address changes
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!address.trim() || address.trim().length < 5) {
      setDeliveryInfo({
        distanceKm: 0,
        deliveryFee: 1000,
        breakdown: "Enter address for exact fee",
        geocoded: false,
      });
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setGeoLoading(true);
      try {
        const result = await calculateDeliveryFeeAsync(restaurantId, address.trim(), userCoords);
        setDeliveryInfo(result);
      } finally {
        setGeoLoading(false);
      }
    }, 800);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [address, restaurantId, userCoords]);

  // Use GPS location
  const handleUseMyLocation = useCallback(async () => {
    setLocating(true);
    try {
      const coords = await getUserLocation();
      if (coords) {
        setUserCoords(coords);
        toast({ title: "📍 Location detected!" });
        // Re-trigger fee calculation with GPS
        if (address.trim()) {
          const result = await calculateDeliveryFeeAsync(restaurantId, address.trim(), coords);
          setDeliveryInfo(result);
        }
      } else {
        toast({ title: "Could not get location", description: "Please allow location access or enter your address manually.", variant: "destructive" });
      }
    } finally {
      setLocating(false);
    }
  }, [address, restaurantId, toast]);

  const serviceFee = useMemo(() => calculateServiceFee(subtotal), [subtotal]);

  const promoResult = useMemo(() => {
    if (!appliedPromo) return { discountedDelivery: deliveryInfo.deliveryFee, savings: 0 };
    return applyPromo(appliedPromo, deliveryInfo.deliveryFee, subtotal);
  }, [appliedPromo, deliveryInfo.deliveryFee, subtotal]);

  const finalDeliveryFee = promoResult.discountedDelivery;
  const total = subtotal + serviceFee + finalDeliveryFee;

  // Build map markers: restaurant + delivery location (must be before early returns)
  const mapRestaurants = useMemo(() => {
    if (!restaurant) return [];
    const list = [restaurant];
    if (deliveryInfo.deliveryLat && deliveryInfo.deliveryLng) {
      list.push({
        ...restaurant,
        id: "delivery-pin",
        name: "Delivery Location",
        lat: deliveryInfo.deliveryLat,
        lng: deliveryInfo.deliveryLng,
        cuisine: "Your delivery address",
        location: address,
      } as any);
    }
    return list;
  }, [restaurant, deliveryInfo, address]);

  const handleApplyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) return;
    const result = applyPromo(code, deliveryInfo.deliveryFee, subtotal);
    if (result.error) {
      toast({ title: result.error, variant: "destructive" });
      return;
    }
    setAppliedPromo(code);
    toast({ title: `Promo applied! You save ${formatNaira(result.savings)} on delivery 🎉` });
  };

  const removePromo = () => {
    setAppliedPromo(null);
    setPromoCode("");
  };

  if (items.length === 0 && !placed) {
    navigate("/cart");
    return null;
  }

  if (placed && orderResult) {
    return (
      <div className="container py-20 text-center animate-fade-in">
        <CheckCircle2 className="w-16 h-16 text-primary mx-auto" />
        <h2 className="mt-4 text-xl font-bold text-foreground">Order Placed! 🎉</h2>
        <p className="text-sm text-muted-foreground mt-2">
          Your confirmation code is{" "}
          <span className="font-mono font-bold text-foreground">{orderResult.confirmationCode}</span>
        </p>
        {orderResult.isNewUser && (
          <div className="mt-4 mx-auto max-w-xs bg-primary/5 border border-primary/20 rounded-lg p-4 text-left">
            <p className="text-sm font-medium text-foreground">🎉 Account created!</p>
            <p className="text-xs text-muted-foreground mt-1">
              We've sent your login credentials and order summary to <strong>{email}</strong>.
            </p>
          </div>
        )}
        <p className="text-sm text-muted-foreground mt-3">You'll receive updates via email & SMS.</p>
        <button onClick={() => navigate("/orders")} className="mt-6 px-6 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium">
          Track Order
        </button>
      </div>
    );
  }

  const handlePlaceOrder = async () => {
    if (!email.trim() || !address.trim() || !phone.trim()) return;
    setLoading(true);

    try {
      const result = await placeGuestOrder({
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        delivery_note: note.trim(),
        payment_method: payment,
        items: items.map((i) => ({
          id: i.id,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          restaurantId: i.restaurantId,
          restaurantName: i.restaurantName,
        })),
        subtotal,
        delivery_fee: finalDeliveryFee,
        service_fee: serviceFee,
        promo_code: appliedPromo || undefined,
        distance_km: deliveryInfo.distanceKm,
      });

      clearCart();
      setOrderResult({
        confirmationCode: result.order.confirmationCode,
        isNewUser: result.isNewUser,
      });
      setPlaced(true);
    } catch (err: any) {
      toast({ title: "Order failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="pb-20 md:pb-6">
      <div className="container py-4">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-muted">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Checkout</h1>
        </div>

        {/* Contact & Delivery */}
        <div className="bg-card border rounded-lg p-4 mb-4">
          <h2 className="text-sm font-bold text-foreground mb-2">Contact & Delivery</h2>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address (for receipt & account)"
            className="w-full p-3 text-sm rounded-lg bg-muted border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number (e.g. 08012345678)"
            className="w-full p-3 text-sm rounded-lg bg-muted border-0 mt-2 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />

          {/* Address with GPS button */}
          <div className="mt-2 relative">
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Delivery address (e.g. No 5, Aminu Kano Crescent, opposite GTBank, Wuse 2)"
              className="w-full p-3 pr-10 text-sm rounded-lg bg-muted border-0 resize-none h-20 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="absolute right-2 top-2 p-1.5 rounded-md bg-card border hover:bg-muted transition-colors"
              title="Use my current location"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              ) : (
                <LocateFixed className="w-4 h-4 text-primary" />
              )}
            </button>
          </div>

          {/* Delivery distance info */}
          {address.trim().length >= 5 && (
            <div className="mt-2 space-y-2">
              <div className={`flex items-center gap-2 text-[11px] rounded-md px-3 py-2 ${
                deliveryInfo.geocoded
                  ? "bg-primary/5 border border-primary/20 text-foreground"
                  : "bg-muted/50 text-muted-foreground"
              }`}>
                {geoLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Calculating delivery distance...</span>
                  </>
                ) : (
                  <>
                    <Truck className="w-3.5 h-3.5 shrink-0" />
                    <div className="flex-1">
                      <span className="font-medium">
                        {deliveryInfo.distanceKm > 0
                          ? `${deliveryInfo.distanceKm}km from ${restaurant?.name || "restaurant"}`
                          : "Distance pending"
                        }
                      </span>
                      <br />
                      <span className="text-muted-foreground">{deliveryInfo.breakdown}</span>
                    </div>
                    {deliveryInfo.geocoded && (
                      <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                    )}
                  </>
                )}
              </div>

              {/* Mini map showing route */}
              {deliveryInfo.geocoded && restaurant && (
                <div className="animate-fade-in">
                  <RestaurantMap
                    restaurants={mapRestaurants}
                    selectedId={restaurant.id}
                    className="h-36 rounded-lg"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                    <Navigation className="w-3 h-3" />
                    📍 Restaurant → 🏠 Your delivery location
                  </p>
                </div>
              )}
            </div>
          )}

          {userCoords && (
            <p className="text-[10px] text-primary mt-1 flex items-center gap-1">
              <LocateFixed className="w-3 h-3" /> GPS location active
            </p>
          )}

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Delivery note (optional)"
            className="w-full p-3 text-sm rounded-lg bg-muted border-0 mt-2 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <p className="text-xs text-muted-foreground mt-2">
            No account? We'll create one and email your login details.
          </p>
        </div>

        {/* Promo Code */}
        <div className="bg-card border rounded-lg p-4 mb-4">
          <h2 className="text-sm font-bold text-foreground mb-2 flex items-center gap-1.5">
            <Tag className="w-4 h-4" /> Promo / Voucher
          </h2>
          {appliedPromo ? (
            <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-lg p-3">
              <div>
                <p className="text-sm font-medium text-primary">{appliedPromo}</p>
                <p className="text-[11px] text-muted-foreground">
                  You save {formatNaira(promoResult.savings)} on delivery
                </p>
              </div>
              <button onClick={removePromo} className="p-1 hover:bg-muted rounded">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="Enter promo code"
                className="flex-1 p-2.5 text-sm rounded-lg bg-muted border-0 font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button
                onClick={handleApplyPromo}
                disabled={!promoCode.trim()}
                className="px-4 py-2.5 bg-primary text-primary-foreground text-xs font-medium rounded-lg disabled:opacity-50"
              >
                Apply
              </button>
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {availablePromos.slice(0, 3).map((p) => (
              <button
                key={p.code}
                onClick={() => {
                  setPromoCode(p.code);
                  const result = applyPromo(p.code, deliveryInfo.deliveryFee, subtotal);
                  if (!result.error) {
                    setAppliedPromo(p.code);
                    toast({ title: `${p.code} applied! Save ${formatNaira(result.savings)} on delivery` });
                  } else {
                    toast({ title: result.error, variant: "destructive" });
                  }
                }}
                className="text-[10px] px-2 py-1 rounded-full border border-dashed border-primary/40 text-primary hover:bg-primary/5 transition-colors"
              >
                {p.code}
              </button>
            ))}
          </div>
        </div>

        {/* Payment Method */}
        <div className="bg-card border rounded-lg p-4 mb-4">
          <h2 className="text-sm font-bold text-foreground mb-2">Payment Method</h2>
          <div className="space-y-2">
            {paymentMethods.map((m) => {
              const isEnpl = m.id === "enpl";
              const enplDisabled = isEnpl && !enplEligible;
              const enplOverLimit = isEnpl && enplEligible && enplInfo && total > enplInfo.max_amount;

              return (
                <button
                  key={m.id}
                  onClick={() => !enplDisabled && !enplOverLimit && setPayment(m.id)}
                  disabled={!!enplDisabled || !!enplOverLimit}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg border text-sm transition-colors ${
                    payment === m.id ? "border-primary bg-primary/5" : enplDisabled || enplOverLimit ? "border-border opacity-50 cursor-not-allowed" : "border-border hover:bg-muted"
                  }`}
                >
                  <m.icon className={`w-5 h-5 ${payment === m.id ? "text-primary" : "text-muted-foreground"}`} />
                  <div className="flex-1 text-left">
                    <span className={payment === m.id ? "font-medium text-foreground" : "text-muted-foreground"}>
                      {m.label}
                    </span>
                    {isEnpl && (
                      <p className="text-[10px] mt-0.5 text-muted-foreground">
                        {!isLoggedIn()
                          ? "Login required — 15+ delivered orders needed"
                          : enplInfo?.has_active_enpl
                          ? "You have an active Pay Later order. Settle it first."
                          : enplInfo && enplInfo.orders_remaining > 0
                          ? `${enplInfo.orders_remaining} more order${enplInfo.orders_remaining > 1 ? "s" : ""} to unlock (${enplInfo.total_delivered_orders}/15)`
                          : enplOverLimit
                          ? `Order exceeds your limit of ${formatNaira(enplInfo?.max_amount || 0)}`
                          : enplEligible
                          ? `✅ Eligible — up to ${formatNaira(enplInfo?.max_amount || 0)} · Pay within 7 days`
                          : "15+ delivered orders required"
                        }
                      </p>
                    )}
                  </div>
                  {isEnpl && enplEligible && !enplOverLimit && (
                    <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">NEW</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Order Summary */}
        <div className="bg-card border rounded-lg p-4 space-y-2 mb-4">
          <h2 className="text-sm font-bold text-foreground mb-2">Order Summary</h2>

          {items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{item.quantity}x {item.name}</span>
              <span className="text-foreground">{formatNaira(item.price * item.quantity)}</span>
            </div>
          ))}

          <div className="border-t pt-2 flex justify-between text-sm">
            <span className="text-muted-foreground">Food subtotal</span>
            <span className="text-foreground font-medium">{formatNaira(subtotal)}</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground flex items-center gap-1">
              Service fee
              <span className="relative group">
                <Info className="w-3 h-3 text-muted-foreground/50 cursor-help" />
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block bg-foreground text-background text-[10px] rounded px-2 py-1 whitespace-nowrap z-10">
                  5% platform fee (₦100–₦500)
                </span>
              </span>
            </span>
            <span className="text-foreground">{formatNaira(serviceFee)}</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground flex items-center gap-1">
              Delivery
              {deliveryInfo.distanceKm > 0 && (
                <span className="text-[10px]">({deliveryInfo.distanceKm}km)</span>
              )}
            </span>
            <div className="flex items-center gap-1.5">
              {promoResult.savings > 0 && (
                <span className="text-[11px] text-muted-foreground line-through">
                  {formatNaira(deliveryInfo.deliveryFee)}
                </span>
              )}
              <span className={promoResult.savings > 0 ? "text-primary font-medium" : "text-foreground"}>
                {finalDeliveryFee === 0 ? "FREE" : formatNaira(finalDeliveryFee)}
              </span>
            </div>
          </div>

          {promoResult.savings > 0 && (
            <div className="flex justify-between text-sm text-primary">
              <span className="flex items-center gap-1">
                <Tag className="w-3 h-3" /> Promo discount
              </span>
              <span>-{formatNaira(promoResult.savings)}</span>
            </div>
          )}

          <div className="border-t pt-2 flex justify-between font-bold text-base">
            <span>Total</span>
            <span className="text-primary">{formatNaira(total)}</span>
          </div>
        </div>

        {/* ENPL notice */}
        {payment === "enpl" && enplEligible && (
          <div className="bg-amber-500/10 border border-amber-300/30 rounded-lg p-3 mb-4">
            <div className="flex items-center gap-2 text-xs">
              <CalendarClock className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <p className="font-semibold text-foreground">Eat Now, Pay Later</p>
                <p className="text-muted-foreground mt-0.5">
                  You'll have <strong>7 days</strong> to pay {formatNaira(total)}. Only 1 active Pay Later order allowed.
                  Failure to pay may affect your eligibility.
                </p>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={handlePlaceOrder}
          disabled={!email.trim() || !address.trim() || !phone.trim() || loading || geoLoading}
          className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Placing Order…
            </>
          ) : payment === "enpl" ? (
            `Order Now, Pay Later — ${formatNaira(total)}`
          ) : (
            `Place Order — ${formatNaira(total)}`
          )}
        </button>
      </div>
    </div>
  );
};

export default Checkout;
