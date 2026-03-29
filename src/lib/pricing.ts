import { restaurants } from "./mock-data";

/**
 * Nigerian logistics delivery fee calculation
 * ₦1,000 base + ₦500/km
 * Service fee: 5% of food subtotal, min ₦100, max ₦500
 */

const BASE_FEE = 1000;
const PER_KM_RATE = 500;
const MIN_DELIVERY_FEE = 1000;
const MAX_DELIVERY_FEE = 10000;
const SERVICE_FEE_PCT = 0.05;
const MIN_SERVICE_FEE = 100;
const MAX_SERVICE_FEE = 500;

// Haversine distance in km
export function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Geocoding via OpenStreetMap Nominatim (free, no API key) ─
export interface GeocodedLocation {
  lat: number;
  lng: number;
  displayName: string;
}

let geocodeCache: Record<string, GeocodedLocation | null> = {};

export async function geocodeAddress(address: string): Promise<GeocodedLocation | null> {
  const trimmed = address.trim();
  if (!trimmed || trimmed.length < 5) return null;

  // Check cache
  const cacheKey = trimmed.toLowerCase();
  if (cacheKey in geocodeCache) return geocodeCache[cacheKey];

  try {
    // Append Nigeria context for better results
    const query = trimmed.toLowerCase().includes("nigeria")
      ? trimmed
      : `${trimmed}, Abuja, Nigeria`;

    const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({
      q: query,
      format: "json",
      limit: "1",
      countrycodes: "ng",
    })}`;

    const res = await fetch(url, {
      headers: { "User-Agent": "Restofit/1.0" },
    });

    if (!res.ok) throw new Error("Geocoding failed");

    const results = await res.json();
    if (results.length === 0) {
      geocodeCache[cacheKey] = null;
      return null;
    }

    const result: GeocodedLocation = {
      lat: parseFloat(results[0].lat),
      lng: parseFloat(results[0].lon),
      displayName: results[0].display_name,
    };

    geocodeCache[cacheKey] = result;
    return result;
  } catch (err) {
    console.error("Geocoding error:", err);
    return null;
  }
}

// ─── Browser Geolocation ──────────────────────────────────────
export function getUserLocation(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

// ─── Delivery Fee Calculation ─────────────────────────────────
export interface DeliveryEstimate {
  distanceKm: number;
  deliveryFee: number;
  breakdown: string;
  geocoded: boolean;
  deliveryLat?: number;
  deliveryLng?: number;
}

export function calculateDeliveryFeeFromCoords(
  restaurantLat: number,
  restaurantLng: number,
  deliveryLat: number,
  deliveryLng: number
): DeliveryEstimate {
  const straightKm = haversineDistance(restaurantLat, restaurantLng, deliveryLat, deliveryLng);
  // Road factor: ~1.4x for Nigerian urban roads
  const roadKm = straightKm * 1.4;
  const roundedKm = Math.round(roadKm * 10) / 10;

  let fee = BASE_FEE + Math.ceil(roadKm) * PER_KM_RATE;
  fee = Math.max(MIN_DELIVERY_FEE, Math.min(MAX_DELIVERY_FEE, fee));
  fee = Math.round(fee / 50) * 50;

  return {
    distanceKm: roundedKm,
    deliveryFee: fee,
    breakdown: `₦${BASE_FEE.toLocaleString()} base + ₦${PER_KM_RATE}/km × ${Math.ceil(roadKm)}km`,
    geocoded: true,
    deliveryLat,
    deliveryLng,
  };
}

export async function calculateDeliveryFeeAsync(
  restaurantId: string,
  deliveryAddress: string,
  userCoords?: { lat: number; lng: number } | null
): Promise<DeliveryEstimate> {
  const restaurant = restaurants.find((r) => r.id === restaurantId);
  if (!restaurant) {
    return { distanceKm: 0, deliveryFee: MIN_DELIVERY_FEE, breakdown: "Default", geocoded: false };
  }

  // Priority 1: Geocode the typed address
  const geocoded = await geocodeAddress(deliveryAddress);
  if (geocoded) {
    return calculateDeliveryFeeFromCoords(
      restaurant.lat, restaurant.lng,
      geocoded.lat, geocoded.lng
    );
  }

  // Priority 2: Use browser geolocation
  if (userCoords) {
    return {
      ...calculateDeliveryFeeFromCoords(
        restaurant.lat, restaurant.lng,
        userCoords.lat, userCoords.lng
      ),
      geocoded: false, // mark as GPS-based, not address-based
    };
  }

  // Fallback: minimum fee
  return {
    distanceKm: 0,
    deliveryFee: MIN_DELIVERY_FEE,
    breakdown: `₦${BASE_FEE.toLocaleString()} base (enter address for exact fee)`,
    geocoded: false,
  };
}

// Keep sync version for backward compat (Cart page estimate)
export function calculateDeliveryFee(
  restaurantId: string,
  deliveryAddress: string
): DeliveryEstimate {
  const restaurant = restaurants.find((r) => r.id === restaurantId);
  if (!restaurant) {
    return { distanceKm: 0, deliveryFee: MIN_DELIVERY_FEE, breakdown: "Default", geocoded: false };
  }
  // Sync fallback uses area mapping
  return { distanceKm: 0, deliveryFee: MIN_DELIVERY_FEE, breakdown: "Calculated at checkout", geocoded: false };
}

export function calculateServiceFee(subtotal: number): number {
  const fee = Math.round(subtotal * SERVICE_FEE_PCT);
  return Math.max(MIN_SERVICE_FEE, Math.min(MAX_SERVICE_FEE, fee));
}

// ─── Promos (apply ONLY to delivery fee) ──────────────────────
export interface Promo {
  id: string;
  code: string;
  discount: number;
  type: "percentage" | "fixed" | "free_delivery";
  description: string;
  minOrder: number;
}

export const availablePromos: Promo[] = [
  { id: "p1", code: "WELCOME20", discount: 20, type: "percentage", description: "20% off delivery fee on your first order", minOrder: 2000 },
  { id: "p2", code: "FREESHIP", discount: 0, type: "free_delivery", description: "Free delivery on orders above ₦3,000", minOrder: 3000 },
  { id: "p3", code: "SAVE200", discount: 200, type: "fixed", description: "₦200 off delivery fee", minOrder: 1500 },
  { id: "p4", code: "HALFSHIP", discount: 50, type: "percentage", description: "50% off delivery fee", minOrder: 2500 },
];

export function applyPromo(
  promoCode: string,
  deliveryFee: number,
  subtotal: number
): { discountedDelivery: number; savings: number; error?: string } {
  const code = promoCode.trim().toUpperCase();
  const promo = availablePromos.find((p) => p.code === code);

  if (!promo) return { discountedDelivery: deliveryFee, savings: 0, error: "Invalid promo code" };
  if (subtotal < promo.minOrder) {
    return { discountedDelivery: deliveryFee, savings: 0, error: `Min order of ₦${promo.minOrder.toLocaleString()} required` };
  }

  let discounted = deliveryFee;

  if (promo.type === "free_delivery") {
    discounted = 0;
  } else if (promo.type === "percentage") {
    discounted = Math.round(deliveryFee * (1 - promo.discount / 100));
  } else if (promo.type === "fixed") {
    discounted = Math.max(0, deliveryFee - promo.discount);
  }

  return {
    discountedDelivery: discounted,
    savings: deliveryFee - discounted,
  };
}
