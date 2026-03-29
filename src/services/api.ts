import type { Restaurant, MenuItem } from "@/lib/mock-data";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

function getToken(): string | null {
  return localStorage.getItem("restofit_token");
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json();
}

/** Raw row from SQLite API */
export interface ApiRestaurantRow {
  id: string;
  name: string;
  image: string;
  cuisine: string;
  rating: number;
  review_count: number;
  delivery_time: string;
  delivery_fee: number;
  min_order: number;
  featured: number;
  location: string;
  is_open: number;
  lat: number;
  lng: number;
  state?: string;
  lga?: string;
}

export function normalizeRestaurant(r: ApiRestaurantRow): Restaurant {
  return {
    id: r.id,
    name: r.name,
    image: r.image || "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop",
    cuisine: r.cuisine || "Restaurant",
    rating: r.rating ?? 0,
    reviewCount: r.review_count ?? 0,
    deliveryTime: r.delivery_time || "30-45 min",
    deliveryFee: r.delivery_fee ?? 0,
    minOrder: r.min_order ?? 0,
    featured: !!r.featured,
    location: r.location || "",
    isOpen: r.is_open !== 0,
    lat: r.lat ?? 9.0579,
    lng: r.lng ?? 7.4951,
    state: r.state,
    lga: r.lga,
  };
}

export interface MenuItemRow {
  id: string;
  restaurant_id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  available: number;
  popular: number;
  /** JSON array string from SQLite */
  tags?: string;
}

export function normalizeMenuItem(m: MenuItemRow): MenuItem {
  return {
    id: m.id,
    name: m.name,
    description: m.description || "",
    price: m.price,
    image: m.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&h=200&fit=crop",
    category: m.category || "General",
    available: m.available !== 0,
    popular: !!m.popular,
  };
}

export async function fetchStates() {
  return apiFetch<{ id: number; name: string }[]>("/api/states");
}

export async function fetchLgas(stateId: number) {
  return apiFetch<{ id: number; state_id: number; name: string }[]>(`/api/lgas/${stateId}`);
}

export async function fetchRestaurants(params?: { state?: string; lga?: string; sort?: string }) {
  const sp = new URLSearchParams();
  if (params?.state) sp.set("state", params.state);
  if (params?.lga) sp.set("lga", params.lga);
  if (params?.sort) sp.set("sort", params.sort);
  const q = sp.toString();
  const rows = await apiFetch<ApiRestaurantRow[]>(`/api/restaurants${q ? `?${q}` : ""}`);
  return rows.map(normalizeRestaurant);
}

export async function fetchRestaurant(id: string) {
  const row = await apiFetch<ApiRestaurantRow & { menu?: MenuItemRow[] }>(`/api/restaurants/${id}`);
  const menu = (row.menu || []).map(normalizeMenuItem);
  return { restaurant: normalizeRestaurant(row), menu };
}

export async function fetchRecommendations(state?: string, lga?: string) {
  const sp = new URLSearchParams();
  if (state) sp.set("state", state);
  if (lga) sp.set("lga", lga);
  const q = sp.toString();
  return apiFetch<{
    recommended: unknown[];
    trending: unknown[];
    becauseYouOrdered: unknown[];
    topMealsInArea: unknown[];
    repeatLastOrder: {
      order_id: string;
      created_at: string;
      items: Array<{
        menu_item_id: string;
        restaurant_id: string;
        restaurant_name: string;
        name: string;
        price: number;
        quantity: number;
      }>;
    } | null;
  }>(`/api/ai/recommendations${q ? `?${q}` : ""}`);
}

export async function postChat(message: string, userId?: string | null) {
  return apiFetch<{ reply: string; suggestions: unknown[] }>("/api/ai/chat", {
    method: "POST",
    body: JSON.stringify({ message, userId: userId || "" }),
  });
}

export async function searchFood(q: string, state?: string, lga?: string) {
  const sp = new URLSearchParams({ q });
  if (state) sp.set("state", state);
  if (lga) sp.set("lga", lga);
  return apiFetch<{ restaurants: ApiRestaurantRow[]; menuItems: (MenuItemRow & { restaurant_name?: string })[] }>(
    `/api/search?${sp.toString()}`
  );
}
