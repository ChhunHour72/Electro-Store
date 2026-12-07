// Every request goes through the gateway at /api/<resource>. Prices arrive as decimal strings.

export type Role = "customer" | "admin";

export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
  created_at: string;
};

export type AuthResponse = {
  access_token: string;
  token_type: "bearer";
  user: User;
};

export type Product = {
  id: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: string;
  stock: number;
  reserved_stock: number;
  url_image: string | null;
};

export type ProductCreate = {
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: string;
  stock: number;
  url_image?: string | null;
};

export type ProductUpdate = Partial<ProductCreate>;

export type Order = {
  id: number;
  user_id: number;
  status: string;
  total: string;
  created_at: string;
  items: { product_id: number; product_name: string; unit_price: string; quantity: number }[];
};

export type Cart = Record<number, number>; // product id -> quantity

const TOKEN_STORAGE_KEY = "catalogshop_access_token";

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly requestId: string | null,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { ...headers, ...(init?.headers as Record<string, string> | undefined) },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(
      describe(body?.detail) ?? `Request failed with status ${response.status}`,
      response.status,
      response.headers.get("X-Request-ID"),
    );
  }
  return response.json() as Promise<T>;
}

// FastAPI returns a string for HTTP errors and a list of problems for validation errors.
function describe(detail: unknown): string | null {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === "string") return detail[0].msg;
  return null;
}

export const api = {
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<User>("/users/me"),
  listUsers: () => request<User[]>("/users"),
  listProducts: () => request<Product[]>("/products"),
  getProduct: (productId: number) => request<Product>(`/products/${productId}`),
  createProduct: (product: ProductCreate) =>
    request<Product>("/products", { method: "POST", body: JSON.stringify(product) }),
  updateProduct: (productId: number, updates: ProductUpdate) =>
    request<Product>(`/products/${productId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    }),
  reserveStock: (productId: number, quantity: number) =>
    request<Product>(`/products/${productId}/reserve`, {
      method: "POST",
      body: JSON.stringify({ quantity }),
    }),
  releaseStock: (productId: number, quantity: number) =>
    request<Product>(`/products/${productId}/release`, {
      method: "POST",
      body: JSON.stringify({ quantity }),
    }),
  listOrders: (userId?: number) =>
    request<Order[]>(userId !== undefined ? `/orders?user_id=${userId}` : "/orders"),
  placeOrder: (cart: Cart) =>
    request<Order>("/orders", {
      method: "POST",
      body: JSON.stringify({
        items: Object.entries(cart).map(([id, quantity]) => ({ product_id: Number(id), quantity })),
      }),
    }),
};
