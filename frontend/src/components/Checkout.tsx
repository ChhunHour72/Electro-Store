import { CircleCheck, Minus, Plus, ShoppingBag } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api, type Cart, type Order, type Product, type User } from "../api";
import { categoryStyle } from "../lib/categories";
import { cn } from "../lib/cn";
import { formatPrice } from "../lib/format";
import { Button, ErrorText, Input, Panel, SectionTitle, focusRing } from "./ui";

type Props = {
  users: User[];
  userId: number | null;
  onSelectUser: (id: number) => void;
  onUserCreated: (user: User) => void;
  products: Product[];
  cart: Cart;
  onChangeQuantity: (productId: number, quantity: number) => void;
  onOrderPlaced: (order: Order) => void;
};

export function Checkout(props: Props) {
  const { products, cart, userId } = props;
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [placed, setPlaced] = useState<Order | null>(null);

  const lines = products
    .filter((p) => cart[p.id])
    .map((p) => ({ product: p, quantity: cart[p.id] }));
  const total = lines.reduce((sum, l) => sum + Number(l.product.price) * l.quantity, 0);

  async function placeOrder() {
    if (userId === null) return;
    setPlacing(true);
    setError(null);
    setPlaced(null);
    try {
      const order = await api.placeOrder(userId, cart);
      setPlaced(order);
      props.onOrderPlaced(order);
    } catch (e) {
      setError(e);
    } finally {
      setPlacing(false);
    }
  }

  return (
    <Panel className="flex flex-col gap-5 p-5">
      <Account {...props} />

      <div className="flex flex-col gap-4 border-t border-line pt-5">
        <SectionTitle label={`${lines.length} ${lines.length === 1 ? "product" : "products"}`}>
          Your cart
        </SectionTitle>
        {placed && lines.length === 0 && (
          <div role="status" className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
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
                      onClick={() => props.onChangeQuantity(product.id, quantity - 1)}
                    >
                      <Minus aria-hidden="true" className="size-3.5" />
                    </Button>
                    <span className="w-6 text-center font-mono text-sm tabular-nums">{quantity}</span>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Add one ${product.name}`}
                      disabled={quantity >= product.stock}
                      onClick={() => props.onChangeQuantity(product.id, quantity + 1)}
                    >
                      <Plus aria-hidden="true" className="size-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-line pt-3">
              <span className="text-sm font-medium text-muted">Total</span>
              <span className="font-mono text-lg font-semibold tabular-nums">{formatPrice(total)}</span>
            </div>
            <Button
              onClick={placeOrder}
              disabled={placing || userId === null}
              className="h-11 w-full text-base"
            >
              {placing ? "Placing order…" : "Place order"}
            </Button>
            {userId === null && (
              <p className="text-sm text-muted">Create a customer to place an order.</p>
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

function Account({ users, userId, onSelectUser, onUserCreated }: Props) {
  const [creating, setCreating] = useState(users.length === 0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onUserCreated(await api.createUser(name, email));
      setName("");
      setEmail("");
      setCreating(false);
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  }

  if (creating || users.length === 0) {
    return (
      <form onSubmit={submit} className="flex flex-col gap-3">
        <SectionTitle label="Customer">New customer</SectionTitle>
        <Input
          aria-label="Name"
          placeholder="Name"
          autoComplete="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          aria-label="Email"
          placeholder="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Creating…" : "Create customer"}
          </Button>
          {users.length > 0 && (
            <Button variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
          )}
        </div>
        {error !== null && <ErrorText error={error} />}
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="customer" className="micro text-muted">
        Ordering as
      </label>
      <div className="flex gap-2">
        <select
          id="customer"
          value={userId ?? ""}
          onChange={(e) => onSelectUser(Number(e.target.value))}
          className={cn("h-10 min-w-0 flex-1 rounded-full border border-line bg-raised px-3 text-sm text-fg hover:border-line-strong", focusRing)}
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.email})
            </option>
          ))}
        </select>
        <Button variant="secondary" onClick={() => setCreating(true)}>
          New
        </Button>
      </div>
    </div>
  );
}
