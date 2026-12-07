import {
  ArrowLeft,
  Boxes,
  Lock,
  PackagePlus,
  Pencil,
  ReceiptText,
  RotateCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api, type AuthResponse, type Order, type Product, type User } from "../api";
import { categoryStyle } from "../lib/categories";
import { cn } from "../lib/cn";
import { formatDate, formatPrice } from "../lib/format";
import { AuthForm } from "./AuthForm";
import { SafeProductImage } from "./SafeProductImage";
import { Badge, Button, ErrorText, Input, Micro, Panel, SectionTitle, focusRing } from "./ui";

type Props = {
  user: User | null;
  onAuthenticated: (auth: AuthResponse) => void;
  onLogout: () => void;
  onBackToStore: () => void;
  onEditProduct: (productId: number) => void;
  onProductsChanged: (products: Product[]) => void;
};

type AdminTab = "inventory" | "orders";

export function AdminDashboard({
  user,
  onAuthenticated,
  onLogout,
  onBackToStore,
  onEditProduct,
  onProductsChanged,
}: Props) {
  const [tab, setTab] = useState<AdminTab>("inventory");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<unknown>(null);

  const [search, setSearch] = useState("");
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [busyProductId, setBusyProductId] = useState<number | null>(null);
  const [stockError, setStockError] = useState<unknown>(null);
  const [stockNotice, setStockNotice] = useState<string | null>(null);

  const [selectedUserId, setSelectedUserId] = useState<string>("all");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const isAdmin = user?.role === "admin";

  const refreshAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [loadedProducts, loadedOrders, loadedUsers] = await Promise.all([
        api.listProducts(),
        api.listOrders(),
        api.listUsers(),
      ]);
      setProducts(loadedProducts);
      setOrders(loadedOrders);
      setUsers(loadedUsers);
      onProductsChanged(loadedProducts);
    } catch (e) {
      setLoadError(e);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, onProductsChanged]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }, [products, search]);

  const filteredOrders = useMemo(() => {
    if (selectedUserId === "all") return orders;
    const targetId = Number(selectedUserId);
    return orders.filter((o) => o.user_id === targetId);
  }, [orders, selectedUserId]);

  const stats = useMemo(() => {
    const available = products.reduce((sum, p) => sum + p.stock, 0);
    const reserved = products.reduce((sum, p) => sum + p.reserved_stock, 0);
    const revenue = orders.reduce((sum, o) => sum + Number(o.total), 0);
    return { available, reserved, revenue };
  }, [products, orders]);

  function getQty(productId: number): number {
    return quantities[productId] ?? 1;
  }

  function setQty(productId: number, value: string) {
    const parsed = Number.parseInt(value, 10);
    setQuantities((prev) => ({
      ...prev,
      [productId]: Number.isFinite(parsed) && parsed > 0 ? parsed : 1,
    }));
  }

  async function handleStockAction(product: Product, action: "reserve" | "release") {
    const quantity = getQty(product.id);
    setBusyProductId(product.id);
    setStockError(null);
    setStockNotice(null);
    try {
      const updated =
        action === "reserve"
          ? await api.reserveStock(product.id, quantity)
          : await api.releaseStock(product.id, quantity);
      const next = products.map((p) => (p.id === updated.id ? updated : p));
      setProducts(next);
      onProductsChanged(next);
      setStockNotice(
        action === "reserve"
          ? `Reserved ${quantity} × ${updated.name} (Available: ${updated.stock}, Reserved: ${updated.reserved_stock}).`
          : `Released ${quantity} × ${updated.name} back to stock (Available: ${updated.stock}, Reserved: ${updated.reserved_stock}).`,
      );
    } catch (e) {
      setStockError(e);
    } finally {
      setBusyProductId(null);
    }
  }

  if (user === null) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-5 py-6">
        <Button variant="ghost" size="sm" onClick={onBackToStore} className="self-start">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to storefront
        </Button>
        <Panel className="flex flex-col gap-4 p-6">
          <div className="flex size-10 items-center justify-center rounded-xl bg-raised">
            <Lock aria-hidden="true" className="size-5 text-fg" />
          </div>
          <AuthForm
            allowRegister={false}
            label="Admin access"
            loginTitle="Admin Dashboard sign in"
            hint="Sign in with an administrator account to manage products, stock reservations, and customer orders."
            onAuthenticated={onAuthenticated}
          />
        </Panel>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5 py-6">
        <Panel className="flex flex-col items-start gap-4 p-6">
          <div className="flex size-10 items-center justify-center rounded-xl bg-orange-50 text-warn">
            <ShieldAlert aria-hidden="true" className="size-5" />
          </div>
          <SectionTitle label="403 Forbidden">Admin role required</SectionTitle>
          <p className="text-sm text-muted">
            You are signed in as <span className="font-medium text-fg">{user.email}</span> (
            <span className="font-mono">{user.role}</span>). Customer accounts can only view their
            own orders on the storefront.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={onBackToStore}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              Back to storefront
            </Button>
            <Button variant="secondary" onClick={onLogout}>
              Sign out &amp; switch account
            </Button>
          </div>
        </Panel>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Micro>Operations</Micro>
          <h1 className="text-2xl font-semibold sm:text-3xl">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            Edit products, manage inventory reservations, and inspect all customer orders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onBackToStore}>
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Storefront
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void refreshAll()} disabled={loading}>
            <RotateCw aria-hidden="true" className={cn("size-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Products" value={String(products.length)} />
        <StatCard label="Available stock" value={String(stats.available)} />
        <StatCard label="Reserved stock" value={String(stats.reserved)} highlight={stats.reserved > 0} />
        <StatCard label="Orders" value={`${orders.length} (${formatPrice(stats.revenue)})`} />
      </div>

      {loadError !== null && (
        <Panel className="p-4">
          <ErrorText error={loadError} />
        </Panel>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2" role="tablist" aria-label="Admin sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "inventory"}
            onClick={() => setTab("inventory")}
            className={cn(
              "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
              focusRing,
              tab === "inventory"
                ? "bg-fg text-white"
                : "border border-line bg-surface text-muted hover:text-fg",
            )}
          >
            <Boxes aria-hidden="true" className="size-4" />
            Products &amp; Stock
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "orders"}
            onClick={() => setTab("orders")}
            className={cn(
              "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
              focusRing,
              tab === "orders"
                ? "bg-fg text-white"
                : "border border-line bg-surface text-muted hover:text-fg",
            )}
          >
            <ReceiptText aria-hidden="true" className="size-4" />
            All Customer Orders
            <span
              className={cn(
                "rounded-full px-1.5 text-xs tabular-nums",
                tab === "orders" ? "bg-white/20 text-white" : "bg-raised text-fg",
              )}
            >
              {orders.length}
            </span>
          </button>
        </div>

        {tab === "inventory" && (
          <Button
            size="sm"
            variant={showCreateForm ? "secondary" : "primary"}
            onClick={() => setShowCreateForm((v) => !v)}
          >
            <PackagePlus aria-hidden="true" className="size-3.5" />
            {showCreateForm ? "Close form" : "Add product"}
          </Button>
        )}
      </div>

      {tab === "inventory" ? (
        <section className="flex flex-col gap-4">
          {showCreateForm && (
            <CreateProductPanel
              onCreated={(product) => {
                const next = [...products, product];
                setProducts(next);
                onProductsChanged(next);
                setShowCreateForm(false);
                setStockNotice(`Created product ${product.name} (${product.sku}).`);
              }}
            />
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
              />
              <Input
                aria-label="Filter products"
                placeholder="Search by name, SKU, brand, category…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <p className="text-xs text-muted">
              Showing {filteredProducts.length} of {products.length} products
            </p>
          </div>

          {stockNotice && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-ok"
            >
              {stockNotice}
            </div>
          )}
          {stockError !== null && (
            <Panel className="border-red-200 bg-red-50/40 px-4 py-3">
              <ErrorText error={stockError} />
            </Panel>
          )}

          <Panel className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-raised/60">
                  <th className="px-4 py-3 font-medium">
                    <Micro>Product</Micro>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <Micro>Category</Micro>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    <Micro>Price</Micro>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    <Micro>Available</Micro>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    <Micro>Reserved</Micro>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    <Micro>Actions</Micro>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredProducts.map((product) => {
                  const busy = busyProductId === product.id;
                  const qty = getQty(product.id);
                  const style = categoryStyle(product.category);
                  return (
                    <tr key={product.id} className="hover:bg-raised/35">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <SafeProductImage
                            src={product.url_image}
                            alt={product.name}
                            category={product.category}
                            compact
                            className="size-11 shrink-0 rounded-xl"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">{product.name}</p>
                            <p className="font-mono text-xs text-muted">
                              {product.brand} · {product.sku}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge>{style.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {formatPrice(product.price)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Badge
                          tone={product.stock === 0 ? "neutral" : product.stock <= 3 ? "warn" : "ok"}
                          className="font-mono tabular-nums"
                        >
                          {product.stock}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Badge
                          tone={product.reserved_stock > 0 ? "warn" : "neutral"}
                          className="font-mono tabular-nums"
                        >
                          {product.reserved_stock}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => onEditProduct(product.id)}
                          >
                            <Pencil aria-hidden="true" className="size-3.5" />
                            Edit
                          </Button>
                          <input
                            type="number"
                            min={1}
                            aria-label={`Quantity for ${product.name}`}
                            value={qty}
                            onChange={(e) => setQty(product.id, e.target.value)}
                            className={cn(
                              "h-8 w-16 rounded-full border border-line bg-raised px-2.5 text-center font-mono text-xs tabular-nums",
                              focusRing,
                            )}
                          />
                          <Button
                            size="sm"
                            disabled={busy || product.stock === 0}
                            onClick={() => void handleStockAction(product, "reserve")}
                          >
                            Reserve
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={busy || product.reserved_stock === 0}
                            onClick={() => void handleStockAction(product, "release")}
                          >
                            Release
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted">
                      No products match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Panel>
        </section>
      ) : (
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <label htmlFor="admin-user-filter" className="micro text-muted">
                Customer
              </label>
              <select
                id="admin-user-filter"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className={cn(
                  "h-9 rounded-full border border-line bg-raised px-3 text-sm text-fg hover:border-line-strong",
                  focusRing,
                )}
              >
                <option value="all">All customers ({users.length})</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-muted">
              Showing {filteredOrders.length} {filteredOrders.length === 1 ? "order" : "orders"}
            </p>
          </div>

          {filteredOrders.length === 0 ? (
            <Panel className="p-8 text-center text-sm text-muted">
              No orders found for this filter.
            </Panel>
          ) : (
            <Panel className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-raised/60">
                    <th className="px-4 py-3 font-medium">
                      <Micro>Order</Micro>
                    </th>
                    <th className="px-4 py-3 font-medium">
                      <Micro>Customer</Micro>
                    </th>
                    <th className="px-4 py-3 font-medium">
                      <Micro>Items</Micro>
                    </th>
                    <th className="px-4 py-3 font-medium">
                      <Micro>Placed</Micro>
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      <Micro>Total</Micro>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredOrders.map((order) => {
                    const owner = usersById.get(order.user_id);
                    return (
                      <tr key={order.id} className="hover:bg-raised/35">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-medium tabular-nums">#{order.id}</span>
                            <Badge tone="ok" className="capitalize">
                              {order.status}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {owner ? (
                            <div>
                              <p className="font-medium">{owner.name}</p>
                              <p className="text-xs text-muted">{owner.email}</p>
                            </div>
                          ) : (
                            <span className="font-mono text-xs text-muted">
                              User #{order.user_id}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted">
                          {order.items.map((i) => `${i.quantity} × ${i.product_name}`).join(", ")}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted tabular-nums">
                          {formatDate(order.created_at)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                          {formatPrice(order.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Panel>
          )}
        </section>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <Panel className="flex flex-col gap-1 p-4">
      <Micro>{label}</Micro>
      <p
        className={cn(
          "font-mono text-lg font-semibold tabular-nums",
          highlight ? "text-warn" : "text-fg",
        )}
      >
        {value}
      </p>
    </Panel>
  );
}

function CreateProductPanel({ onCreated }: { onCreated: (product: Product) => void }) {
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("phones");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [urlImage, setUrlImage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const product = await api.createProduct({
        sku: sku.trim(),
        name: name.trim(),
        brand: brand.trim(),
        category: category.trim(),
        price: price.trim(),
        stock: Number.parseInt(stock, 10) || 0,
        url_image: urlImage.trim() || null,
      });
      onCreated(product);
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel className="p-5">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <SectionTitle label="Catalogue">Create new product</SectionTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            placeholder="SKU (e.g. USB-C-100W)"
            required
            value={sku}
            onChange={(e) => setSku(e.target.value)}
          />
          <Input
            placeholder="Product name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            placeholder="Brand"
            required
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          />
          <Input
            placeholder="Category (e.g. laptops)"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
          <Input
            placeholder="Price (e.g. 99.99)"
            type="number"
            step="0.01"
            min="0.01"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          <Input
            placeholder="Initial stock"
            type="number"
            min="0"
            required
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
          <div className="flex items-center gap-3 sm:col-span-3">
            <Input
              placeholder="Image URL (url_image, e.g. https://...)"
              type="url"
              value={urlImage}
              onChange={(e) => setUrlImage(e.target.value)}
            />
            {urlImage.trim() && (
              <SafeProductImage
                src={urlImage}
                alt={name || "Preview"}
                category={category}
                compact
                className="size-10 shrink-0 rounded-xl border border-line"
              />
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={saving}>
            {saving ? "Creating…" : "Create product"}
          </Button>
          {error !== null && <ErrorText error={error} />}
        </div>
      </form>
    </Panel>
  );
}
