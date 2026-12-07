import { ArrowLeft, Check, Lock, Save, ShieldAlert } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { api, type AuthResponse, type Product, type User } from "../api";
import { categoryStyle } from "../lib/categories";
import { formatPrice } from "../lib/format";
import { AuthForm } from "./AuthForm";
import { SafeProductImage } from "./SafeProductImage";
import { Badge, Button, ErrorText, Input, Micro, Panel, SectionTitle } from "./ui";

type Props = {
  productId: number;
  user: User | null;
  onAuthenticated: (auth: AuthResponse) => void;
  onLogout: () => void;
  onBackToAdmin: () => void;
  onBackToStore: () => void;
  onProductUpdated: (product: Product) => void;
};

export function EditProductPage({
  productId,
  user,
  onAuthenticated,
  onLogout,
  onBackToAdmin,
  onBackToStore,
  onProductUpdated,
}: Props) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);

  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [urlImage, setUrlImage] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    setLoading(true);
    setLoadError(null);
    api
      .getProduct(productId)
      .then((loaded) => {
        if (!active) return;
        setProduct(loaded);
        setSku(loaded.sku);
        setName(loaded.name);
        setBrand(loaded.brand);
        setCategory(loaded.category);
        setPrice(loaded.price);
        setStock(String(loaded.stock));
        setUrlImage(loaded.url_image ?? "");
      })
      .catch((err) => {
        if (active) setLoadError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, productId]);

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
            loginTitle="Sign in to edit product"
            hint="Sign in with an administrator account to edit product details and images."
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
            <span className="font-mono">{user.role}</span>). Only administrators can edit products.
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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      const updated = await api.updateProduct(productId, {
        sku: sku.trim(),
        name: name.trim(),
        brand: brand.trim(),
        category: category.trim(),
        price: price.trim(),
        stock: Number.parseInt(stock, 10) || 0,
        url_image: urlImage.trim() || null,
      });
      setProduct(updated);
      onProductUpdated(updated);
      setSaved(true);
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  }

  const previewStock = Number.parseInt(stock, 10);
  const safeStock = Number.isFinite(previewStock) && previewStock >= 0 ? previewStock : 0;
  const previewPrice = Number(price);
  const categoryLabel = category.trim() ? categoryStyle(category.trim()).label : "Uncategorized";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onBackToAdmin}
            className="-ml-3 mb-2 text-muted hover:text-fg"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Back to Admin Dashboard
          </Button>
          <Micro>Product #{productId}</Micro>
          <h1 className="text-2xl font-semibold sm:text-3xl">Edit Product</h1>
          <p className="mt-1 text-sm text-muted">
            Update catalog metadata, pricing, available inventory, or product image URL.
          </p>
        </div>
      </div>

      {loading ? (
        <Panel className="p-8">
          <p className="text-sm text-muted">Loading product…</p>
        </Panel>
      ) : loadError !== null || product === null ? (
        <Panel className="flex flex-col items-start gap-4 p-6">
          <SectionTitle label="Not found">Could not load product #{productId}</SectionTitle>
          {loadError !== null && <ErrorText error={loadError} />}
          <Button variant="secondary" onClick={onBackToAdmin}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            Return to Admin Dashboard
          </Button>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[20rem_1fr] lg:items-start">
          {/* Live Storefront Card Preview */}
          <Panel className="flex flex-col gap-4 p-5">
            <Micro>Storefront preview</Micro>
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F5F5F7]">
              <SafeProductImage
                src={urlImage}
                alt={name || product.name}
                category={category || product.category}
                className="h-full w-full bg-transparent"
              />
              {safeStock === 0 ? (
                <Badge className="absolute top-3 left-3 bg-white/90 shadow-xs">Sold out</Badge>
              ) : safeStock <= 3 ? (
                <Badge tone="warn" className="absolute top-3 left-3 bg-[#FFF7ED]/95 shadow-xs">
                  Only {safeStock} left
                </Badge>
              ) : null}
            </div>
            <div className="flex flex-col gap-1 px-0.5">
              <div className="flex items-center justify-between gap-2 text-xs text-muted">
                <span className="truncate font-medium">{brand || "Brand"}</span>
                <span className="shrink-0 text-muted/70">{categoryLabel}</span>
              </div>
              <p className="line-clamp-2 text-[15px] leading-snug font-medium text-fg">
                {name || "Product name"}
              </p>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {Number.isFinite(previewPrice) && previewPrice > 0
                    ? formatPrice(previewPrice)
                    : "$0.00"}
                </span>
                <span className="text-xs text-muted tabular-nums">
                  {safeStock === 0 ? "Out of stock" : `${safeStock} in stock`}
                </span>
              </div>
              <p className="mt-2 border-t border-line pt-2 font-mono text-xs text-muted">
                SKU: {sku || "—"} · Reserved: {product.reserved_stock}
              </p>
            </div>
          </Panel>

          {/* Edit Form */}
          <Panel className="p-6">
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <SectionTitle label="Product details">Edit fields</SectionTitle>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Product name" className="sm:col-span-2">
                  <Input
                    required
                    maxLength={200}
                    placeholder="Product name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>

                <Field label="SKU">
                  <Input
                    required
                    maxLength={64}
                    placeholder="e.g. SONY-WH1000XM5"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                  />
                </Field>

                <Field label="Brand">
                  <Input
                    required
                    maxLength={100}
                    placeholder="e.g. Sony"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                  />
                </Field>

                <Field label="Category">
                  <Input
                    required
                    maxLength={50}
                    placeholder="e.g. phones, laptops, headphones, chargers, power-banks"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </Field>

                <Field label="Price (USD)">
                  <Input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="99.99"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </Field>

                <Field label="Available stock">
                  <Input
                    required
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                  />
                </Field>

                <Field label="Image URL (url_image)" className="sm:col-span-2">
                  <Input
                    type="url"
                    maxLength={500}
                    placeholder="https://images.unsplash.com/..."
                    value={urlImage}
                    onChange={(e) => setUrlImage(e.target.value)}
                  />
                </Field>
              </div>

              {saved && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-ok"
                >
                  <Check aria-hidden="true" className="size-4 shrink-0" />
                  Product saved successfully.
                </div>
              )}

              {saveError !== null && <ErrorText error={saveError} />}

              <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
                <Button type="submit" disabled={saving}>
                  <Save aria-hidden="true" className="size-4" />
                  {saving ? "Saving…" : "Save changes"}
                </Button>
                <Button variant="secondary" onClick={onBackToAdmin}>
                  Back to inventory
                </Button>
              </div>
            </form>
          </Panel>
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <Micro>{label}</Micro>
      {children}
    </label>
  );
}
