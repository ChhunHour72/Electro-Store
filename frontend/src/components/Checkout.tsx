import { useState, type FormEvent } from "react";
import { api, type Cart, type Order, type Product, type User } from "../api";
import { formatPrice } from "../lib/format";
import { Button, Card, ErrorText, Input, SectionTitle } from "./ui";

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
    <Card className="flex flex-col gap-5 p-4">
      <Account {...props} />

      <div className="flex flex-col gap-3 border-t border-neutral-100 pt-4">
        <SectionTitle>Cart</SectionTitle>
        {lines.length === 0 ? (
          <div className="flex flex-col items-start gap-2">
            <p className="text-sm text-neutral-500">Your cart is empty.</p>
            {placed && (
              <p role="status" className="text-sm text-green-700">
                Order #{placed.id} confirmed, {formatPrice(placed.total)}.
              </p>
            )}
            <a href="#catalog" className="text-sm font-medium text-blue-600 hover:underline">
              Browse products
            </a>
          </div>
        ) : (
          <>
            <ul className="flex flex-col divide-y divide-neutral-100">
              {lines.map(({ product, quantity }) => (
                <li key={product.id} className="flex items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{product.name}</p>
                    <p className="text-xs text-neutral-500 tabular-nums">
                      {formatPrice(product.price)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove one ${product.name}`}
                      onClick={() => props.onChangeQuantity(product.id, quantity - 1)}
                    >
                      −
                    </Button>
                    <span className="w-6 text-center text-sm tabular-nums">{quantity}</span>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Add one ${product.name}`}
                      disabled={quantity >= product.stock}
                      onClick={() => props.onChangeQuantity(product.id, quantity + 1)}
                    >
                      +
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between text-sm">
              <span className="text-neutral-600">Total</span>
              <span className="font-semibold tabular-nums">{formatPrice(total)}</span>
            </div>
            <Button onClick={placeOrder} disabled={placing || userId === null}>
              {placing ? "Placing order…" : "Place order"}
            </Button>
            {userId === null && (
              <p className="text-sm text-neutral-500">Create a customer to place an order.</p>
            )}
            {error !== null && <ErrorText error={error} />}
          </>
        )}
      </div>
    </Card>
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
        <SectionTitle>New customer</SectionTitle>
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
      <label htmlFor="customer" className="text-sm font-medium">
        Ordering as
      </label>
      <div className="flex gap-2">
        <select
          id="customer"
          value={userId ?? ""}
          onChange={(e) => onSelectUser(Number(e.target.value))}
          className="h-9 min-w-0 flex-1 rounded-lg bg-white px-2 text-sm ring-1 ring-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
