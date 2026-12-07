import { LogOut, Menu, RotateCw, Search, Shield, ShoppingCart, X } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  api,
  ApiError,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  type AuthResponse,
  type Cart,
  type Order,
  type Product,
  type User,
} from "./api";
import { AdminDashboard } from "./components/AdminDashboard";
import { BrandLogo } from "./components/BrandLogo";
import { Catalog } from "./components/Catalog";
import { Checkout } from "./components/Checkout";
import { EditProductPage } from "./components/EditProductPage";
import { Hero } from "./components/Hero";
import { Orders } from "./components/Orders";
import { Button, ErrorText, focusRing, Panel } from "./components/ui";
import { cn } from "./lib/cn";

type AppRoute =
  | { page: "store" }
  | { page: "admin" }
  | { page: "edit-product"; productId: number };

function parseRoute(pathname = window.location.pathname): AppRoute {
  const editMatch = pathname.match(/^\/admin\/products\/(\d+)\/edit\/?$/);
  if (editMatch) {
    return { page: "edit-product", productId: Number(editMatch[1]) };
  }
  if (pathname.startsWith("/admin")) {
    return { page: "admin" };
  }
  return { page: "store" };
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRoute());
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Cart>({});
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [ordersError, setOrdersError] = useState<unknown>(null);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path);
    }
    setRoute(parseRoute(path));
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    api.listProducts().then(setProducts).catch(setLoadError);

    if (!getStoredToken()) {
      setAuthReady(true);
      return;
    }
    api
      .me()
      .then(setUser)
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
          clearStoredToken();
        }
        setUser(null);
      })
      .finally(() => setAuthReady(true));
  }, []);

  useEffect(() => {
    if (route.page !== "store" || user === null) {
      setOrders(null);
      setOrdersError(null);
      return;
    }
    setOrders(null);
    setOrdersError(null);
    // Customers are strictly scoped to their own orders by the backend;
    // passing user.id keeps the storefront history personal even when signed in as admin.
    api
      .listOrders(user.role === "admin" ? user.id : undefined)
      .then(setOrders)
      .catch(setOrdersError);
  }, [route.page, user]);

  function handleAuthenticated(auth: AuthResponse) {
    setStoredToken(auth.access_token);
    setUser(auth.user);
  }

  function handleLogout() {
    clearStoredToken();
    setUser(null);
    setOrders(null);
    setOrdersError(null);
  }

  const itemsInCart = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);

  function changeQuantity(productId: number, quantity: number) {
    setCart(({ [productId]: _, ...rest }) =>
      quantity > 0 ? { ...rest, [productId]: quantity } : rest,
    );
  }

  async function orderPlaced(order: Order) {
    setCart({});
    setOrders((current) => [order, ...(current ?? [])]);
    setProducts(await api.listProducts()); // stock changed
  }

  function scrollToSection(id: string) {
    if (route.page !== "store") {
      navigate("/");
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }, 40);
    } else {
      setMobileOpen(false);
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }
  }

  function shopCategory(value: string) {
    setCategory(value);
    scrollToSection("catalog");
  }

  function handleSearchSubmit(value: string) {
    setQuery(value);
    setCategory(null);
    scrollToSection("catalog");
  }

  function handleQuickSubmit(event: FormEvent) {
    event.preventDefault();
    handleSearchSubmit(query);
  }

  const isAdminRoute = route.page === "admin" || route.page === "edit-product";
  const link = loadError !== null ? "offline" : products === null ? "connecting" : "online";

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#111315]">
      {/* STICKY GLASS NAVBAR (ilectronic layout) */}
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB]/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate("/");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={cn("inline-flex items-center rounded-lg", focusRing)}
            aria-label="CatalogShop home"
          >
            <BrandLogo size="md" />
          </a>

          {/* Center Navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            <button
              type="button"
              onClick={() => {
                navigate("/");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
                route.page === "store"
                  ? "bg-[#F3F4F6] text-[#111315]"
                  : "text-[#6B7280] hover:text-[#111315]",
                focusRing,
              )}
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("catalog")}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium text-[#6B7280] transition-colors duration-150 hover:text-[#111315]",
                focusRing,
              )}
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("orders")}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium text-[#6B7280] transition-colors duration-150 hover:text-[#111315]",
                focusRing,
              )}
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
                isAdminRoute
                  ? "bg-[#F3F4F6] text-[#111315]"
                  : "text-[#6B7280] hover:text-[#111315]",
                focusRing,
              )}
            >
              <Shield aria-hidden="true" className="size-3.5" />
              Admin
            </button>
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2.5">
            {route.page === "store" && (
              <form onSubmit={handleQuickSubmit} className="hidden lg:block">
                <div className="relative flex items-center">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 size-3.5 text-[#9CA3AF]"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search devices..."
                    aria-label="Quick search"
                    className="h-9 w-44 rounded-full border border-[#E5E7EB] bg-[#F7F7F8] pr-3 pl-8.5 text-xs text-[#111315] transition-all duration-150 placeholder:text-[#9CA3AF] focus:w-56 focus:border-[#111315]/30 focus:bg-white focus:outline-none"
                  />
                </div>
              </form>
            )}

            <LinkStatus state={link} />

            {user !== null && (
              <Button
                size="sm"
                variant="ghost"
                onClick={handleLogout}
                className="hidden sm:inline-flex"
              >
                <LogOut aria-hidden="true" className="size-3.5" />
                <span>{user.name}</span>
              </Button>
            )}

            {route.page === "store" ? (
              <a
                href="#cart"
                aria-label={`Cart, ${itemsInCart} items`}
                className={cn(
                  "relative inline-flex h-9 items-center gap-2 rounded-full bg-[#111315] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#26292E]",
                  focusRing,
                )}
              >
                <ShoppingCart aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
                <span className="hidden sm:inline">Cart</span>
                <span className="rounded-full bg-white/20 px-1.5 text-[11px] tabular-nums">
                  {itemsInCart}
                </span>
              </a>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => navigate("/")}>
                Storefront
              </Button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#E5E7EB] text-[#111315] md:hidden"
            >
              {mobileOpen ? (
                <X className="size-4" strokeWidth={1.75} />
              ) : (
                <Menu className="size-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileOpen && (
          <div className="border-t border-[#E5E7EB] bg-white px-4 py-4 md:hidden">
            <form onSubmit={handleQuickSubmit} className="mb-3">
              <div className="relative flex items-center">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 size-4 text-[#9CA3AF]"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search products..."
                  className="h-10 w-full rounded-full border border-[#E5E7EB] bg-[#F7F7F8] pr-4 pl-10 text-sm text-[#111315] placeholder:text-[#9CA3AF] focus:border-[#111315]/30 focus:bg-white focus:outline-none"
                />
              </div>
            </form>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => navigate("/")}
                className={cn(
                  "rounded-xl px-3.5 py-2.5 text-left text-sm font-medium",
                  route.page === "store"
                    ? "bg-[#F3F4F6] text-[#111315]"
                    : "text-[#6B7280] hover:bg-[#F9FAFB]",
                )}
              >
                Discover
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("catalog")}
                className="rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111315]"
              >
                Catalog
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("orders")}
                className="rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111315]"
              >
                Orders
              </button>
              <button
                type="button"
                onClick={() => navigate("/admin")}
                className={cn(
                  "rounded-xl px-3.5 py-2.5 text-left text-sm font-medium",
                  isAdminRoute
                    ? "bg-[#F3F4F6] text-[#111315]"
                    : "text-[#6B7280] hover:bg-[#F9FAFB]",
                )}
              >
                Admin Dashboard
              </button>
              {user !== null && (
                <button
                  type="button"
                  onClick={() => {
                    handleLogout();
                    setMobileOpen(false);
                  }}
                  className="rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111315]"
                >
                  Sign out ({user.name})
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {route.page === "edit-product" ? (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 lg:px-8">
          {authReady ? (
            <EditProductPage
              productId={route.productId}
              user={user}
              onAuthenticated={handleAuthenticated}
              onLogout={handleLogout}
              onBackToAdmin={() => navigate("/admin")}
              onBackToStore={() => navigate("/")}
              onProductUpdated={(updated) => {
                setProducts((current) =>
                  current ? current.map((p) => (p.id === updated.id ? updated : p)) : [updated],
                );
              }}
            />
          ) : (
            <p className="text-sm text-muted">Checking session…</p>
          )}
        </main>
      ) : route.page === "admin" ? (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 lg:px-8">
          {authReady ? (
            <AdminDashboard
              user={user}
              onAuthenticated={handleAuthenticated}
              onLogout={handleLogout}
              onBackToStore={() => navigate("/")}
              onEditProduct={(productId) => navigate(`/admin/products/${productId}/edit`)}
              onProductsChanged={setProducts}
            />
          ) : (
            <p className="text-sm text-muted">Checking session…</p>
          )}
        </main>
      ) : loadError !== null ? (
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-12 sm:px-6 lg:px-8">
          <Panel className="flex flex-col items-start gap-3 p-6">
            <span className="micro text-red-600">Store offline</span>
            <h1 className="text-lg font-semibold text-balance">The store could not load</h1>
            <ErrorText error={loadError} />
            <Button variant="secondary" onClick={() => window.location.reload()}>
              <RotateCw aria-hidden="true" className="size-4" />
              Retry
            </Button>
          </Panel>
        </main>
      ) : (
        <main className="flex flex-1 flex-col">
          {/* Full-bleed Hero + Category Tiles */}
          <Hero
            products={products}
            query={query}
            onQueryChange={setQuery}
            onSearchSubmit={handleSearchSubmit}
            onShop={shopCategory}
            onBrowseAll={() => {
              setCategory(null);
              scrollToSection("catalog");
            }}
          />

          {/* Catalog + Sticky Checkout */}
          <section className="border-t border-[#E5E7EB]/80 bg-white">
            <div className="mx-auto flex max-w-7xl flex-col gap-14 px-4 py-16 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
                <Catalog
                  products={products}
                  cart={cart}
                  category={category}
                  query={query}
                  onQueryChange={setQuery}
                  onCategoryChange={setCategory}
                  onAdd={(p) => changeQuantity(p.id, (cart[p.id] ?? 0) + 1)}
                />
                <aside id="cart" className="scroll-mt-24 lg:sticky lg:top-22">
                  {products !== null && authReady && (
                    <Checkout
                      user={user}
                      onAuthenticated={handleAuthenticated}
                      onLogout={handleLogout}
                      products={products}
                      cart={cart}
                      onChangeQuantity={changeQuantity}
                      onOrderPlaced={orderPlaced}
                    />
                  )}
                </aside>
              </div>

              {/* Order History */}
              <div id="orders" className="scroll-mt-24">
                {user !== null ? (
                  <Orders orders={orders} error={ordersError} />
                ) : (
                  <section aria-labelledby="orders-title" className="flex flex-col gap-4">
                    <Panel className="flex flex-col items-start gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 id="orders-title" className="text-base font-semibold">
                          Your order history
                        </h2>
                        <p className="text-sm text-muted">
                          Sign in to see only your own orders and track your purchases.
                        </p>
                      </div>
                      <a href="#cart" className="text-sm font-medium text-accent hover:underline">
                        Sign in or register
                      </a>
                    </Panel>
                  </section>
                )}
              </div>
            </div>
          </section>

          {/* Minimal Editorial Dark Callout (matching ilectronic) */}
          <section className="border-t border-[#E5E7EB]/80 bg-[#FAFAFB]">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 gap-8 rounded-3xl bg-[#111315] p-8 text-white sm:p-12 lg:grid-cols-12 lg:items-center">
                <div className="space-y-3 lg:col-span-8">
                  <p className="font-mono text-xs tracking-wider text-[#9CA3AF] uppercase">
                    Microservices Inventory
                  </p>
                  <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                    Real-time stock reservation across independent services.
                  </h2>
                  <p className="max-w-xl text-sm leading-relaxed text-[#D1D5DB]">
                    Every order validates accounts, atomically reserves inventory, and rolls back
                    safely on failure — with full admin visibility into products, imagery, and
                    customer orders.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
                  <Button
                    variant="secondary"
                    onClick={() => scrollToSection("catalog")}
                    className="h-11 border-white bg-white px-6 text-[#111315] hover:bg-[#F3F4F6]"
                  >
                    Browse catalog
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => navigate("/admin")}
                    className="h-11 border border-white/20 px-6 text-white hover:bg-white/10 hover:text-white"
                  >
                    Admin dashboard
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* CLEAN STUDIO FOOTER (ilectronic layout) */}
      <footer className="mt-auto border-t border-[#E5E7EB] bg-[#FAFAFB]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="space-y-1.5">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate("/");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="inline-flex items-center"
            >
              <BrandLogo size="sm" />
            </a>
            <p className="text-xs text-[#6B7280]">
              Electronics store built on user, product &amp; order microservices · DevOps 2026
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#6B7280]">
            <button
              type="button"
              onClick={() => {
                navigate("/");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="cursor-pointer transition-colors hover:text-[#111315]"
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("catalog")}
              className="cursor-pointer transition-colors hover:text-[#111315]"
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("orders")}
              className="cursor-pointer transition-colors hover:text-[#111315]"
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="cursor-pointer transition-colors hover:text-[#111315]"
            >
              Admin
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

/** Shows whether the first load through the gateway worked. */
function LinkStatus({ state }: { state: "online" | "offline" | "connecting" }) {
  const dot = { online: "bg-[#10B981]", offline: "bg-[#EA580C]", connecting: "bg-[#D97706]" }[
    state
  ];
  const label = { online: "Online", offline: "Offline", connecting: "Sync" }[state];
  return (
    <span className="hidden items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4B5563] sm:inline-flex">
      <span aria-hidden="true" className={cn("size-2 rounded-full", dot)} />
      <span className="font-mono text-[11px]">{label}</span>
    </span>
  );
}
