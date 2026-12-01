import { useEffect, useState } from "react";
import { api, type Cart, type Order, type Product, type User } from "./api";
import { Catalog } from "./components/Catalog";
import { Checkout } from "./components/Checkout";
import { Orders } from "./components/Orders";
import { ErrorText } from "./components/ui";

export function App() {
  const [users, setUsers] = useState<User[] | null>(null);
  const [userId, setUserId] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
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

  function changeQuantity(productId: number, quantity: number) {
    setCart(({ [productId]: _, ...rest }) => (quantity > 0 ? { ...rest, [productId]: quantity } : rest));
  }

  async function orderPlaced(order: Order) {
    setCart({});
    setOrders((current) => [order, ...(current ?? [])]);
    setProducts(await api.listProducts()); // stock changed
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <span className="text-base font-semibold">CatalogShop</span>
          <span className="text-xs text-neutral-500">Electronics · microservices demo</span>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6">
        {loadError !== null ? (
          <div className="flex flex-col gap-2">
            <h1 className="text-lg font-semibold text-balance">The store could not load</h1>
            <ErrorText error={loadError} />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
              <Catalog
                products={products}
                cart={cart}
                onAdd={(p) => changeQuantity(p.id, (cart[p.id] ?? 0) + 1)}
              />
              <aside className="lg:sticky lg:top-6">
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
    </div>
  );
}
