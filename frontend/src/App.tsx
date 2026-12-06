import { RotateCw, ShoppingCart, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type Cart, type Order, type Product, type User } from "./api";
import { Catalog } from "./components/Catalog";
import { Checkout } from "./components/Checkout";
import { Hero } from "./components/Hero";
import { Orders } from "./components/Orders";
import { Button, ErrorText, focusRing, Micro, Panel } from "./components/ui";
import { cn } from "./lib/cn";

export function App() {
  const [users, setUsers] = useState<User[] | null>(null);
  const [userId, setUserId] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart>({});
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [ordersError, setOrdersError] = useState<unknown>(null);

  useEffect(() => {
    Promise.all([api.listUsers(), api.listProducts()])
      .then(([loadedUsers, loadedProducts]) => {
        setUsers(loadedUsers);
        setUserId(loadedUsers[0]?.id ?? null);
        setProducts(loadedProducts);
      })
      .catch(setLoadError);
  }, []);

  useEffect(() => {
    if (userId === null) return;
    setOrders(null);
    setOrdersError(null);
    api.listOrders(userId).then(setOrders).catch(setOrdersError);
  }, [userId]);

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
      <header className="sticky top-0 z-10 border-b border-line bg-canvas/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a href="#" className={cn("flex items-center gap-2.5 rounded-sm", focusRing)}>
            <span className="flex size-8 items-center justify-center rounded-sm border border-accent/60 bg-accent/10">
              <Zap aria-hidden="true" strokeWidth={1.5} className="size-4 text-accent" />
            </span>
            <span className="text-lg font-semibold tracking-tight">CatalogShop</span>
            <Micro className="hidden sm:inline">// Electronics</Micro>
          </a>
          <div className="flex items-center gap-4">
            <LinkStatus state={link} />
            <a
              href="#cart"
              aria-label={`Cart, ${itemsInCart} items`}
              className={cn(
                "relative flex size-10 items-center justify-center rounded-sm border border-line hover:border-line-strong",
                focusRing,
              )}
            >
              <ShoppingCart aria-hidden="true" strokeWidth={1.5} className="size-5" />
              {itemsInCart > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-xs bg-accent px-1 font-mono text-xs font-semibold text-canvas tabular-nums">
                  {itemsInCart}
                </span>
              )}
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8">
        {loadError !== null ? (
          <Panel ticks className="flex flex-col items-start gap-3 p-6">
            <Micro className="text-red-400">Link // Offline</Micro>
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
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
              <Catalog
                products={products}
                cart={cart}
                category={category}
                onCategoryChange={setCategory}
                onAdd={(p) => changeQuantity(p.id, (cart[p.id] ?? 0) + 1)}
              />
              <aside id="cart" className="scroll-mt-20 lg:sticky lg:top-22">
                {users !== null && products !== null && (
                  <Checkout
                    users={users}
                    userId={userId}
                    onSelectUser={setUserId}
                    onUserCreated={(user) => {
                      setUsers([...users, user]);
                      setUserId(user.id);
                    }}
                    products={products}
                    cart={cart}
                    onChangeQuantity={changeQuantity}
                    onOrderPlaced={orderPlaced}
                  />
                )}
              </aside>
            </div>
            {userId !== null && <Orders orders={orders} error={ordersError} />}
          </>
        )}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 sm:flex-row sm:justify-between sm:px-6">
          <Micro>CatalogShop // DevOps project 2026</Micro>
          <Micro>User · Product · Order services</Micro>
        </div>
      </footer>
    </div>
  );
}

/** Shows whether the first load through the gateway worked. */
function LinkStatus({ state }: { state: "online" | "offline" | "connecting" }) {
  const dot = { online: "bg-ok", offline: "bg-red-400", connecting: "bg-muted" }[state];
  return (
    <span className="hidden items-center gap-2 sm:flex">
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", dot)} />
      <Micro>Link // {state}</Micro>
    </span>
  );
}
