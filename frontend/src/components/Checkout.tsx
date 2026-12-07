import { CircleCheck, LogOut, Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { api, type AuthResponse, type Cart, type Order, type Product, type User } from "../api";
import { categoryStyle } from "../lib/categories";
import { formatPrice } from "../lib/format";
import { AuthForm } from "./AuthForm";
import { Badge, Button, ErrorText, Micro, Panel, SectionTitle } from "./ui";

type Props = {
  user: User | null;
  onAuthenticated: (auth: AuthResponse) => void;
  onLogout: () => void;
  products: Product[];
  cart: Cart;
  onChangeQuantity: (productId: number, quantity: number) => void;
  onOrderPlaced: (order: Order) => void;
};

export function Checkout({
  user,
  onAuthenticated,
  onLogout,
  products,
  cart,
  onChangeQuantity,
  onOrderPlaced,
}: Props) {
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [placed, setPlaced] = useState<Order | null>(null);

  const lines = products
    .filter((p) => cart[p.id])
    .map((p) => ({ product: p, quantity: cart[p.id] }));
  const total = lines.reduce((sum, l) => sum + Number(l.product.price) * l.quantity, 0);

  async function placeOrder() {
    if (user === null) return;
    setPlacing(true);
    setError(null);
    setPlaced(null);
    try {
      const order = await api.placeOrder(cart);
      setPlaced(order);
      onOrderPlaced(order);
    } catch (e) {
      setError(e);
    } finally {
      setPlacing(false);
    }
  }

  return (
    <Panel className="flex flex-col gap-5 p-5">
      {user === null ? (
        <AuthForm
          label="Customer account"
          loginTitle="Sign in to order"
          registerTitle="Create customer account"
          hint="Sign in to place orders and view your own order history."
          onAuthenticated={onAuthenticated}
        />
      ) : (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Micro>Signed in as</Micro>
            <div className="mt-0.5 flex items-center gap-2">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              {user.role === "admin" && <Badge tone="ok">Admin</Badge>}
            </div>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <Button size="sm" variant="secondary" onClick={onLogout}>
            <LogOut aria-hidden="true" className="size-3.5" />
            Sign out
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-4 border-t border-line pt-5">
        <SectionTitle label={`${lines.length} ${lines.length === 1 ? "product" : "products"}`}>
          Your cart
        </SectionTitle>
        {placed && lines.length === 0 && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3"
          >
            <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ok" />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-ok">Order #{placed.id} confirmed</span>
              <p className="text-sm text-muted">
                Total <span className="font-mono tabular-nums">{formatPrice(placed.total)}</span>
              </p>
            </div>
          </div>
        )}
        {lines.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl bg-raised px-4 py-8 text-center">
            <ShoppingBag aria-hidden="true" strokeWidth={1.5} className="size-7 text-muted" />
            <p className="text-sm text-muted">Your cart is empty.</p>
            <a href="#catalog" className="text-sm font-medium text-accent hover:underline">
              Browse products
            </a>
          </div>
        ) : (
          <>
            <ul className="flex flex-col divide-y divide-line">
              {lines.map(({ product, quantity }) => (
                <li key={product.id} className="flex items-center gap-3 py-3">
                  <CategoryThumb category={product.category} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{product.name}</p>
                    <p className="font-mono text-xs text-muted tabular-nums">
                      {formatPrice(product.price)} each
                    </p>
                  </div>
                  <div className="flex items-center rounded-full border border-line">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove one ${product.name}`}
                      onClick={() => onChangeQuantity(product.id, quantity - 1)}
                    >
                      <Minus aria-hidden="true" className="size-3.5" />
                    </Button>
                    <span className="w-6 text-center font-mono text-sm tabular-nums">{quantity}</span>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Add one ${product.name}`}
                      disabled={quantity >= product.stock}
                      onClick={() => onChangeQuantity(product.id, quantity + 1)}
                    >
                      <Plus aria-hidden="true" className="size-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-line pt-3">
              <span className="text-sm font-medium text-muted">Total</span>
              <span className="font-mono text-lg font-semibold tabular-nums">
                {formatPrice(total)}
              </span>
            </div>
            <Button
              onClick={placeOrder}
              disabled={placing || user === null}
              className="h-11 w-full text-base"
            >
              {placing ? "Placing order…" : "Place order"}
            </Button>
            {user === null && (
              <p className="text-sm text-muted">Sign in or register above to place an order.</p>
            )}
            {error !== null && <ErrorText error={error} />}
          </>
        )}
      </div>
    </Panel>
  );
}

function CategoryThumb({ category }: { category: string }) {
  const { icon: Icon } = categoryStyle(category);
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-raised">
      <Icon aria-hidden="true" strokeWidth={1.5} className="size-5 text-fg/80" />
    </span>
  );
}
