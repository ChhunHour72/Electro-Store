import { LogOut, RotateCw, Shield, ShoppingCart, Zap } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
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
import { Catalog } from "./components/Catalog";
import { Checkout } from "./components/Checkout";
import { Hero } from "./components/Hero";
import { Orders } from "./components/Orders";
import { Button, ErrorText, focusRing, Panel } from "./components/ui";
import { cn } from "./lib/cn";

function currentRoute(): "store" | "admin" {
  return window.location.pathname.startsWith("/admin") ? "admin" : "store";
}

export function App() {
  const [route, setRoute] = useState<"store" | "admin">(currentRoute);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart>({});
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [ordersError, setOrdersError] = useState<unknown>(null);

  const navigate = useCallback((path: "/" | "/admin") => {
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path);
    }
    setRoute(path === "/admin" ? "admin" : "store");
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(currentRoute());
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
    if (route !== "store" || user === null) {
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
  }, [route, user]);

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

  function shopCategory(value: string) {
    setCategory(value);
    document.getElementById("catalog")?.scrollIntoView();
  }

  const link = loadError !== null ? "offline" : products === null ? "connecting" : "online";

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line/80 bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate("/");
            }}
            className={cn("rounded-lg", focusRing)}
          >
            <Logo />
          </a>
          <div className="flex items-center gap-2">
            <LinkStatus state={link} />
            {route === "store" ? (
              <Button
                size="sm"
                variant={user?.role === "admin" ? "secondary" : "ghost"}
                onClick={() => navigate("/admin")}
              >
                <Shield aria-hidden="true" className="size-3.5" />
                <span>Admin</span>
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => navigate("/")}>
                Storefront
              </Button>
            )}
            {user !== null && (
              <Button size="sm" variant="ghost" onClick={handleLogout} className="hidden sm:inline-flex">
                <LogOut aria-hidden="true" className="size-3.5" />
                <span>{user.name}</span>
              </Button>
            )}
            {route === "store" && (
              <a
                href="#cart"
                aria-label={`Cart, ${itemsInCart} items`}
                className={cn(
                  "relative flex h-9 items-center gap-2 rounded-full bg-fg px-3.5 text-sm font-medium text-white hover:bg-fg/85",
                  focusRing,
                )}
              >
                <ShoppingCart aria-hidden="true" strokeWidth={1.75} className="size-4" />
                <span className="hidden sm:inline">Cart</span>
                <span className="rounded-full bg-white/20 px-1.5 text-xs tabular-nums">
                  {itemsInCart}
                </span>
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-14 px-4 py-6 sm:px-6 sm:py-10">
        {route === "admin" ? (
          authReady ? (
            <AdminDashboard
              user={user}
              onAuthenticated={handleAuthenticated}
              onLogout={handleLogout}
              onBackToStore={() => navigate("/")}
              onProductsChanged={setProducts}
            />
          ) : (
            <p className="text-sm text-muted">Checking session…</p>
          )
        ) : loadError !== null ? (
          <Panel className="flex flex-col items-start gap-3 p-6">
            <span className="micro text-red-600">Store offline</span>
            <h1 className="text-lg font-semibold text-balance">The store could not load</h1>
            <ErrorText error={loadError} />
            <Button variant="secondary" onClick={() => window.location.reload()}>
              <RotateCw aria-hidden="true" className="size-4" />
              Retry
            </Button>
          </Panel>
        ) : (
          <>
            <Hero products={products} onShop={shopCategory} />
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
              <Catalog
                products={products}
                cart={cart}
                category={category}
                onCategoryChange={setCategory}
                onAdd={(p) => changeQuantity(p.id, (cart[p.id] ?? 0) + 1)}
              />
              <aside id="cart" className="scroll-mt-20 lg:sticky lg:top-22">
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
          </>
        )}
      </main>

      <footer className="border-t border-line bg-[#fafafb]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-col gap-1.5">
            <Logo small />
            <p className="text-xs text-muted">
              Electronics store built from user, product and order services.
            </p>
          </div>
          <p className="text-xs text-muted">DevOps project 2026</p>
        </div>
      </footer>
    </div>
  );
}

function Logo({ small = false }: { small?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={cn(
          "flex items-center justify-center rounded-lg bg-fg",
          small ? "size-6" : "size-8",
        )}
      >
        <Zap
          aria-hidden="true"
          strokeWidth={2}
          className={cn("text-white", small ? "size-3.5" : "size-4")}
        />
      </span>
      <span className={cn("font-display font-semibold tracking-tight", small ? "text-sm" : "text-base")}>
        CatalogShop
      </span>
    </span>
  );
}

/** Shows whether the first load through the gateway worked. */
function LinkStatus({ state }: { state: "online" | "offline" | "connecting" }) {
  const dot = { online: "bg-emerald-500", offline: "bg-red-500", connecting: "bg-amber-500" }[state];
  const label = { online: "Online", offline: "Offline", connecting: "Connecting" }[state];
  return (
    <span className="hidden items-center gap-1.5 rounded-full border border-line px-2.5 py-1.5 sm:inline-flex">
      <span aria-hidden="true" className={cn("size-2 rounded-full", dot)} />
      <span className="font-mono text-[11px] font-medium text-muted">{label}</span>
    </span>
  );
}
