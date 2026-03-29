import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { restaurants, menuItems, comboPacks, drinkItems } from "@/lib/mock-data";
import { formatNaira } from "@/lib/format";
import { useCart } from "@/lib/cart-context";
import { ArrowLeft, Star, Clock, MapPin, Plus, Minus, Navigation, Package, GlassWater, Percent } from "lucide-react";
import { useState, useMemo } from "react";
import RestaurantMap from "@/components/customer/RestaurantMap";
import ReviewSection from "@/components/customer/ReviewSection";
import { Badge } from "@/components/ui/badge";
import { fetchRestaurant } from "@/services/api";

const RestaurantDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ["restaurant", id],
    queryFn: async () => {
      if (!id) return null;
      try {
        return await fetchRestaurant(id);
      } catch {
        return null;
      }
    },
    enabled: !!id,
  });

  const mockRestaurant = restaurants.find((r) => r.id === id);
  const restaurant = data?.restaurant ?? mockRestaurant;
  const items = data?.menu ?? menuItems[id || ""] ?? menuItems["1"] ?? [];
  const combos = comboPacks[id || ""] || [];
  const drinks = drinkItems[id || ""] || [];
  const { items: cartItems, addItem, addCombo, addDrink, updateQuantity } = useCart();

  const categories = useMemo(() => {
    const cats = [...new Set(items.map((i) => i.category))];
    const tabs: string[] = ["All"];
    if (combos.length > 0) tabs.push("🔥 Combos");
    tabs.push(...cats);
    if (drinks.length > 0) tabs.push("🥤 Drinks");
    return tabs;
  }, [items, combos, drinks]);

  const [activeCat, setActiveCat] = useState("All");

  if (isLoading && !mockRestaurant) {
    return (
      <div className="container py-16 text-center animate-pulse">
        <div className="h-40 bg-muted rounded-lg mb-4" />
        <p className="text-muted-foreground text-sm">Loading restaurant…</p>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="container py-10 text-center">
        <p className="text-muted-foreground">Restaurant not found</p>
        <Link to="/" className="text-primary text-sm mt-2 inline-block">← Back to home</Link>
      </div>
    );
  }

  const filtered = activeCat === "All" ? items : activeCat === "🔥 Combos" || activeCat === "🥤 Drinks" ? [] : items.filter((i) => i.category === activeCat);
  const showCombos = activeCat === "All" || activeCat === "🔥 Combos";
  const showDrinks = activeCat === "All" || activeCat === "🥤 Drinks";

  const getCartQty = (itemId: string) => {
    const ci = cartItems.find((c) => c.id === itemId);
    return ci?.quantity || 0;
  };

  return (
    <div className="pb-20 md:pb-6">
      {/* Hero */}
      <div className="relative h-48 md:h-64 overflow-hidden">
        <img src={restaurant.image} alt={restaurant.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 to-transparent" />
        <Link to="/" className="absolute top-3 left-3 p-2 bg-card/80 backdrop-blur-sm rounded-full">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </Link>
      </div>

      {/* Restaurant Info */}
      <div className="container -mt-8 relative z-10">
        <div className="bg-card rounded-lg border p-4 shadow-sm">
          <h1 className="text-xl font-bold text-foreground">{restaurant.name}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{restaurant.cuisine}</p>
          <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Star className="w-4 h-4 fill-warning text-warning" />
              <span className="font-medium text-foreground">{restaurant.rating}</span>
              ({restaurant.reviewCount} reviews)
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" /> {restaurant.deliveryTime}
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="w-4 h-4" /> {restaurant.location}
            </span>
          </div>
          <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
            <div className="flex gap-4">
              <span>Delivery: <span className="font-medium text-foreground">{formatNaira(restaurant.deliveryFee)}</span></span>
              <span>Min order: <span className="font-medium text-foreground">{formatNaira(restaurant.minOrder)}</span></span>
            </div>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${restaurant.lat},${restaurant.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-primary font-medium"
            >
              <Navigation className="w-3 h-3" /> Directions
            </a>
          </div>

          <div className="mt-3">
            <RestaurantMap restaurants={[restaurant]} selectedId={restaurant.id} className="h-32 rounded-lg" />
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="container mt-4">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCat(c)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                activeCat === c ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="container mt-4 space-y-6">
        {/* Combo Packs */}
        {showCombos && combos.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
              <Package className="w-4 h-4 text-primary" /> Combo Packs
              <Badge variant="secondary" className="text-[10px] ml-1">Save more</Badge>
            </h2>
            <div className="space-y-3">
              {combos.map((combo) => {
                const qty = getCartQty(combo.id);
                return (
                  <div key={combo.id} className="bg-card border rounded-lg overflow-hidden animate-fade-in">
                    <div className="relative">
                      <img src={combo.image} alt={combo.name} className="w-full h-32 object-cover" loading="lazy" />
                      <div className="absolute top-2 right-2">
                        <Badge className="bg-destructive text-destructive-foreground text-[10px] font-bold">
                          <Percent className="w-3 h-3 mr-0.5" />Save {formatNaira(combo.savings)}
                        </Badge>
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-sm text-foreground">{combo.name}</h3>
                          <p className="text-xs text-muted-foreground mt-0.5">{combo.description}</p>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {combo.items.map((item, i) => (
                              <Badge key={i} variant="outline" className="text-[10px]">{item.quantity}x {item.name}</Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-3">
                        <div>
                          <span className="text-xs text-muted-foreground line-through">{formatNaira(combo.originalPrice)}</span>
                          <span className="font-bold text-foreground text-sm ml-1.5">{formatNaira(combo.comboPrice)}</span>
                        </div>
                        {qty === 0 ? (
                          <button
                            onClick={() => addCombo(combo, restaurant.id, restaurant.name)}
                            className="flex items-center gap-1 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-medium rounded-full hover:opacity-90 transition-opacity"
                          >
                            <Plus className="w-3 h-3" /> Add Combo
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button onClick={() => updateQuantity(combo.id, qty - 1)} className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-sm font-bold w-4 text-center">{qty}</span>
                            <button onClick={() => addCombo(combo, restaurant.id, restaurant.name)} className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Regular Menu Items */}
        {filtered.length > 0 && (
          <div>
            {(showCombos && combos.length > 0) && (
              <h2 className="text-sm font-bold text-foreground mb-3">Menu</h2>
            )}
            <div className="space-y-3">
              {filtered.map((item) => {
                const qty = getCartQty(item.id);
                return (
                  <div key={item.id} className="flex gap-3 bg-card border rounded-lg p-3 animate-fade-in">
                    <img src={item.image} alt={item.name} className="w-20 h-20 rounded-lg object-cover shrink-0" loading="lazy" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-sm text-foreground">{item.name}</h3>
                          {item.popular && <span className="text-[10px] font-semibold text-secondary">🔥 Popular</span>}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{item.description}</p>
                      {item.tags && item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {item.tags.map((t) => (
                            <Badge key={t} variant="outline" className="text-[9px] px-1 py-0 capitalize">
                              {t}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-bold text-foreground text-sm">{formatNaira(item.price)}</span>
                        {qty === 0 ? (
                          <button
                            onClick={() => addItem(item, restaurant.id, restaurant.name)}
                            className="flex items-center gap-1 px-3 py-1 bg-primary text-primary-foreground text-xs font-medium rounded-full hover:opacity-90 transition-opacity"
                          >
                            <Plus className="w-3 h-3" /> Add
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button onClick={() => updateQuantity(item.id, qty - 1)} className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-sm font-bold w-4 text-center">{qty}</span>
                            <button onClick={() => addItem(item, restaurant.id, restaurant.name)} className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Drinks Section */}
        {showDrinks && drinks.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
              <GlassWater className="w-4 h-4 text-primary" /> Drinks
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {drinks.map((drink) => {
                const qty = getCartQty(drink.id);
                return (
                  <div key={drink.id} className="bg-card border rounded-lg overflow-hidden animate-fade-in">
                    <img src={drink.image} alt={drink.name} className="w-full h-24 object-cover" loading="lazy" />
                    <div className="p-2.5">
                      <h3 className="font-semibold text-xs text-foreground">{drink.name}</h3>
                      <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">{drink.description}</p>
                      {drink.size && <Badge variant="outline" className="text-[9px] mt-1">{drink.size}</Badge>}
                      <div className="flex items-center justify-between mt-2">
                        <span className="font-bold text-foreground text-xs">{formatNaira(drink.price)}</span>
                        {qty === 0 ? (
                          <button
                            onClick={() => addDrink(drink, restaurant.id, restaurant.name)}
                            className="p-1.5 bg-primary text-primary-foreground rounded-full hover:opacity-90"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => updateQuantity(drink.id, qty - 1)} className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
                              <Minus className="w-2.5 h-2.5" />
                            </button>
                            <span className="text-xs font-bold w-3 text-center">{qty}</span>
                            <button onClick={() => addDrink(drink, restaurant.id, restaurant.name)} className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                              <Plus className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Reviews */}
      <ReviewSection restaurantId={restaurant.id} />
    </div>
  );
};

export default RestaurantDetail;
