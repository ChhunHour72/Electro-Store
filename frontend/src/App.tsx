import { ShoppingCart, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type Cart, type Order, type Product, type User } from "./api";
import { Catalog } from "./components/Catalog";
import { Checkout } from "./components/Checkout";
import { Hero } from "./components/Hero";
import { Orders } from "./components/Orders";
import { ErrorText } from "./components/ui";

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

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#" className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-blue-600">
              <Zap aria-hidden="true" className="size-4 fill-white text-white" />
            </span>
            <span className="text-lg font-semibold">CatalogShop</span>
          </a>
          <a
            href="#cart"
            aria-label={`Cart, ${itemsInCart} items`}
            className="relative flex size-10 items-center justify-center rounded-full hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <ShoppingCart aria-hidden="true" className="size-5" />
            {itemsInCart > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full bg-blue-600 text-xs font-medium text-white tabular-nums">
                {itemsInCart}
              </span>
            )}
          </a>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8">
        {loadError !== null ? (
          <div className="flex flex-col gap-2">
            <h1 className="text-lg font-semibold text-balance">The store could not load</h1>
            <ErrorText error={loadError} />
          </div>
        ) : (
          <>
            <Hero
              categories={[...new Set(products?.map((p) => p.category))].sort()}
              onShop={shopCategory}
            />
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

      <footer className="border-t border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-xs text-neutral-500 sm:flex-row sm:justify-between sm:px-6">
          <span>CatalogShop · DevOps project 2026</span>
          <span>User, product and order microservices</span>
        </div>
      </footer>
    </div>
  );
}
