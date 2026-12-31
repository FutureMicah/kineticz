import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { quoteShipping } from "@/lib/shipping";

export type CartItem = {
  key: string;
  productId: string;
  name: string;
  price: number;
  size: string;
  color: string;
  qty: number;
  image: string;
};

export type Customer = {
  name: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  note: string;
};

/** A guest's own order, remembered on this device only. No account, no sign-in. */
export type GuestOrder = {
  id: string;
  reference: string;
  total: number;
  itemCount: number;
  placedAt: string;
};

type ShopState = {
  cart: CartItem[];
  wishlist: string[];
  customer: Customer;
  orders: GuestOrder[];
  ready: boolean;
  addToCart: (item: Omit<CartItem, "key">) => void;
  setQty: (key: string, qty: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  toggleWishlist: (id: string) => void;
  saveCustomer: (c: Customer) => void;
  rememberOrder: (order: Omit<GuestOrder, "placedAt">) => void;
  count: number;
  subtotal: number;
  shipping: number;
  shippingZone: string;
  shippingEta: string;
  total: number;
};

export const emptyCustomer: Customer = {
  name: "",
  email: "",
  phone: "",
  addressLine: "",
  city: "",
  state: "",
  postalCode: "",
  country: "",
  note: "",
};

const ShopContext = createContext<ShopState | null>(null);

const CART_KEY = "kinetic.cart";
const WISH_KEY = "kinetic.wishlist";
const CUST_KEY = "kinetic.customer";
const ORDERS_KEY = "kinetic.orders";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [customer, setCustomer] = useState<Customer>(emptyCustomer);
  const [orders, setOrders] = useState<GuestOrder[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setCart(read<CartItem[]>(CART_KEY, []));
    setWishlist(read<string[]>(WISH_KEY, []));
    setCustomer({ ...emptyCustomer, ...read<Partial<Customer>>(CUST_KEY, {}) });
    setOrders(read<GuestOrder[]>(ORDERS_KEY, []));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
  }, [wishlist, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(CUST_KEY, JSON.stringify(customer));
  }, [customer, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }, [orders, ready]);

  const value = useMemo<ShopState>(() => {
    const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const quote = quoteShipping(subtotal, customer, cart.length);
    const shipping = quote.cost;
    return {
      cart,
      wishlist,
      customer,
      orders,
      ready,
      count: cart.reduce((n, i) => n + i.qty, 0),
      subtotal,
      shipping,
      shippingZone: quote.zone,
      shippingEta: quote.eta,
      total: subtotal + shipping,
      addToCart: (item) =>
        setCart((prev) => {
          const key = `${item.productId}|${item.size}|${item.color}`;
          const found = prev.find((i) => i.key === key);
          if (found) {
            return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + item.qty } : i));
          }
          return [...prev, { ...item, key }];
        }),
      setQty: (key, qty) =>
        setCart((prev) =>
          qty <= 0 ? prev.filter((i) => i.key !== key) : prev.map((i) => (i.key === key ? { ...i, qty } : i)),
        ),
      removeItem: (key) => setCart((prev) => prev.filter((i) => i.key !== key)),
      clearCart: () => setCart([]),
      toggleWishlist: (id) =>
        setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
      saveCustomer: (c) => setCustomer(c),
      rememberOrder: (order) =>
        setOrders((prev) => {
          const next: GuestOrder = { ...order, placedAt: new Date().toISOString() };
          return [next, ...prev.filter((o) => o.id !== order.id)].slice(0, 20);
        }),
    };
  }, [cart, wishlist, customer, orders, ready]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used inside ShopProvider");
  return ctx;
}
