const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

function getToken(): string | null {
  return localStorage.getItem("restofit_token");
}

function setToken(token: string) {
  localStorage.setItem("restofit_token", token);
}

function clearToken() {
  localStorage.removeItem("restofit_token");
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
    throw new Error(body.error || `Request failed (${res.status})`);
  }

  return res.json();
}

// ─── Auth ────────────────────────────────────────────────────
export async function login(email: string, password: string) {
  const data = await apiFetch<{ token: string; user: any }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setToken(data.token);
  return data;
}

export async function register(email: string, password: string, full_name: string, phone: string) {
  const data = await apiFetch<{ token: string; user: any }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, full_name, phone }),
  });
  setToken(data.token);
  return data;
}

export function logout() {
  clearToken();
}

export function isLoggedIn(): boolean {
  return !!getToken();
}

// ─── Guest Order ─────────────────────────────────────────────
export interface GuestOrderPayload {
  email: string;
  phone: string;
  address: string;
  delivery_note: string;
  payment_method: string;
  items: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    restaurantId: string;
    restaurantName: string;
  }>;
  subtotal: number;
  delivery_fee: number;
  service_fee?: number;
  promo_code?: string;
  distance_km?: number;
}

export interface GuestOrderResponse {
  order: { id: string; confirmationCode: string; status: string; total: number };
  token: string;
  isNewUser: boolean;
}

export async function placeGuestOrder(payload: GuestOrderPayload): Promise<GuestOrderResponse> {
  const data = await apiFetch<GuestOrderResponse>("/api/orders/guest", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setToken(data.token);
  return data;
}

// ─── Orders ──────────────────────────────────────────────────
export async function getOrders() {
  return apiFetch<any[]>("/api/orders");
}

export async function getOrder(id: string) {
  return apiFetch<any>(`/api/orders/${id}`);
}

// ─── Profile ─────────────────────────────────────────────────
export async function getProfile() {
  return apiFetch<any>("/api/me");
}

export async function updateProfile(data: { full_name?: string; phone?: string; password?: string }) {
  return apiFetch<any>("/api/me", { method: "PUT", body: JSON.stringify(data) });
}

// ─── Restaurant API Keys ────────────────────────────────────
export async function generateApiKey(label: string, scopes: string, rateLimit = 100) {
  return apiFetch<{ id: string; key: string; prefix: string; label: string; scopes: string[]; rate_limit: number; warning: string }>(
    "/api/external/keys", { method: "POST", body: JSON.stringify({ label, scopes, rate_limit: rateLimit }) }
  );
}

export async function listApiKeys() {
  return apiFetch<any[]>("/api/external/keys");
}

export async function revokeApiKey(keyId: string) {
  return apiFetch<{ success: boolean }>(`/api/external/keys/${keyId}`, { method: "DELETE" });
}

export async function getApiUsage() {
  return apiFetch<{ keys: any[]; total_requests: number; last_7_days: { date: string; count: number }[] }>("/api/external/usage");
}

// ─── ENPL (Eat Now Pay Later) ───────────────────────────────
export async function getEnplEligibility() {
  return apiFetch<{
    eligible: boolean;
    total_delivered_orders: number;
    required_orders: number;
    orders_remaining: number;
    has_active_enpl: boolean;
    active_enpl: any;
    max_amount: number;
    repayment_days: number;
  }>("/api/enpl/eligibility");
}

export async function placeEnplOrder(orderId: string) {
  return apiFetch<{ id: string; amount: number; due_date: string; status: string; message: string }>(
    "/api/enpl/place", { method: "POST", body: JSON.stringify({ order_id: orderId }) }
  );
}

export async function settleEnpl(enplId: string) {
  return apiFetch<{ success: boolean }>(`/api/enpl/${enplId}/settle`, { method: "POST" });
}

export async function getEnplHistory() {
  return apiFetch<any[]>("/api/enpl/history");
}
