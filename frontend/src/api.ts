// Every request goes through the gateway at /api/<resource>. Prices arrive as decimal strings.

export type User = { id: number; name: string; email: string };

export type Product = {
  id: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price: string;
  stock: number;
};

export type Order = {
  id: number;
  user_id: number;
  status: string;
  total: string;
  created_at: string;
  items: { product_id: number; product_name: string; unit_price: string; quantity: number }[];
};

export type Cart = Record<number, number>; // product id -> quantity

export class ApiError extends Error {
  constructor(
    message: string,
    readonly requestId: string | null,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(
      describe(body?.detail) ?? `Request failed with status ${response.status}`,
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
  listUsers: () => request<User[]>("/users"),
  createUser: (name: string, email: string) =>
    request<User>("/users", { method: "POST", body: JSON.stringify({ name, email }) }),
  listProducts: () => request<Product[]>("/products"),
  listOrders: (userId: number) => request<Order[]>(`/orders?user_id=${userId}`),
  placeOrder: (userId: number, cart: Cart) =>
    request<Order>("/orders", {
      method: "POST",
      body: JSON.stringify({
        user_id: userId,
        items: Object.entries(cart).map(([id, quantity]) => ({ product_id: Number(id), quantity })),
      }),
    }),
};
