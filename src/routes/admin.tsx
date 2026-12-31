import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Camera,
  Check,
  CircleDollarSign,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  LogOut,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import {
  deleteAdminDiscount,
  deleteAdminImage,
  deleteAdminProduct,
  deleteAdminReceipt,
  getAdminSettings,
  getAdminStatus,
  listAdminDiscounts,
  listAdminImages,
  listAdminOrders,
  listAdminProducts,
  listAdminReceipts,
  logInAdmin,
  logOutAdmin,
  saveAdminDiscount,
  saveAdminProduct,
  saveAdminSettings,
  setAdminProductStatus,
  setAdminReceiptStatus,
  signUpAdmin,
  updateAdminOrder,
  uploadAdminImage,
} from "@/lib/admin.functions";
import type {
  AdminDiscount,
  AdminImage,
  AdminOrder,
  AdminProduct,
  AdminReceipt,
  AdminStatus,
  ProductStatus,
  ReceiptStatus,
  StoreSettings,
} from "@/lib/admin/types";
import type { Gender, Product } from "@/lib/products";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Shop admin — KINETIC" },
      { name: "description", content: "Manage the KINETIC catalogue, orders and store settings." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

type Tab = "products" | "orders" | "receipts" | "discounts" | "settings";

function AdminPage() {
  const statusFn = useServerFn(getAdminStatus);
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [bootError, setBootError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const next = await statusFn();
      setStatus(next);
      setBootError("");
    } catch {
      setBootError("Could not reach the admin service. Reload the page.");
    }
  }, [statusFn]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <main className="min-h-screen bg-background px-4 pb-16 pt-6 sm:px-8">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <Package className="size-5" />
          </span>
          <div>
            <p className="text-sm font-extrabold tracking-tight">KINETIC shop admin</p>
            <p className="text-xs text-muted-foreground">
              {status?.mode === "supabase" ? "Cloud store" : "Local store"} · catalogue, orders,
              codes
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {status?.admin ? (
            <button
              type="button"
              onClick={() => void refresh()}
              className="flex items-center gap-1.5 rounded-full bg-card px-3 py-2 text-xs font-semibold shadow-soft"
            >
              <RefreshCw className="size-3.5" /> Reload
            </button>
          ) : null}
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-full bg-card px-3 py-2 text-xs font-semibold shadow-soft"
          >
            <ArrowLeft className="size-3.5" /> Shop
          </Link>
        </div>
      </header>

      {bootError ? (
        <p className="mx-auto mt-6 flex max-w-6xl items-center gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertTriangle className="size-4" /> {bootError}
        </p>
      ) : null}

      {!status && !bootError ? (
        <p className="mx-auto mt-16 max-w-6xl text-center text-sm text-muted-foreground">
          Unlocking the console…
        </p>
      ) : null}

      {status && !status.admin ? (
        <div className="mx-auto mt-10 max-w-md">
          <AuthPanel status={status} onDone={refresh} />
        </div>
      ) : null}

      {status?.admin ? <Console onSignOut={refresh} /> : null}
    </main>
  );
}

/* ------------------------------------------------------------------- auth */

function AuthPanel({ status, onDone }: { status: AdminStatus; onDone: () => Promise<void> }) {
  const signupFn = useServerFn(signUpAdmin);
  const loginFn = useServerFn(logInAdmin);
  const firstRun = !status.hasAdmin;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = firstRun
        ? await signupFn({ data: { email, password, displayName } })
        : await loginFn({ data: { email, password } });
      if (!result?.ok) {
        setError(result?.error ?? "That did not work. Try again.");
        return;
      }
      setPassword("");
      await onDone();
    } catch {
      setError("The console could not be reached. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-[28px] bg-card p-6 shadow-soft">
      <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
        {firstRun ? "First setup" : "Restricted"}
      </span>
      <h1 className="mt-2 text-lg font-extrabold tracking-tight">
        {firstRun ? "Create the shop admin account" : "Sign in to the shop console"}
      </h1>
      <p className="mt-1 text-xs text-muted-foreground">
        {firstRun
          ? "This first account owns the console. It can add products, upload images, manage orders and create discount codes."
          : "Only the administrator account can change prices, products or orders."}
      </p>

      {firstRun ? (
        <label className="mt-5 block">
          <span className="text-xs font-semibold">Your name</span>
          <input
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder="Store owner"
            autoComplete="name"
            className="mt-1 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
          />
        </label>
      ) : null}

      <label className="mt-4 block">
        <span className="text-xs font-semibold">Email</span>
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          className="mt-1 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
        />
      </label>

      <label className="mt-4 block">
        <span className="text-xs font-semibold">Password</span>
        <input
          type="password"
          required
          minLength={firstRun ? 8 : 1}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={firstRun ? "new-password" : "current-password"}
          className="mt-1 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
        />
      </label>

      {error ? (
        <p className="mt-3 flex items-center gap-2 text-xs text-destructive">
          <AlertTriangle className="size-3.5" /> {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
        {firstRun ? "Create admin account" : "Sign in"}
      </button>
    </form>
  );
}

/* ---------------------------------------------------------------- console */

function Console({ onSignOut }: { onSignOut: () => Promise<void> }) {
  const logoutFn = useServerFn(logOutAdmin);
  const [tab, setTab] = useState<Tab>("products");

  const tabs: { id: Tab; label: string; icon: typeof Package }[] = [
    { id: "products", label: "Products", icon: ShoppingBag },
    { id: "orders", label: "Orders", icon: Truck },
    { id: "receipts", label: "Receipts", icon: Camera },
    { id: "discounts", label: "Discounts", icon: Tag },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];

  return (
    <section className="mx-auto mt-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={
                  tab === item.id
                    ? "flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-bold text-accent-foreground"
                    : "flex items-center gap-1.5 rounded-full bg-card px-4 py-2 text-xs font-semibold text-muted-foreground shadow-soft"
                }
              >
                <Icon className="size-3.5" /> {item.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={async () => {
            await logoutFn();
            await onSignOut();
          }}
          className="flex items-center gap-1.5 rounded-full bg-card px-3 py-2 text-xs font-semibold text-muted-foreground shadow-soft"
        >
          <LogOut className="size-3.5" /> Sign out
        </button>
      </div>

      <div className="mt-5">
        {tab === "products" ? <ProductsPanel /> : null}
        {tab === "orders" ? <OrdersPanel /> : null}
        {tab === "receipts" ? <ReceiptsPanel /> : null}
        {tab === "discounts" ? <DiscountsPanel /> : null}
        {tab === "settings" ? <SettingsPanel /> : null}
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- products */

type Draft = {
  id?: string;
  name: string;
  category: Product["category"];
  gender: Gender;
  price: string;
  oldPrice: string;
  stock: string;
  store: string;
  status: ProductStatus;
  featured: boolean;
  sizes: string;
  colors: string;
  tags: string;
  description: string;
  imageUrl: string;
};

const EMPTY_DRAFT: Draft = {
  name: "",
  category: "Footwear",
  gender: "Unisex",
  price: "",
  oldPrice: "",
  stock: "0",
  store: "KINETIC",
  status: "active",
  featured: false,
  sizes: "S, M, L, XL",
  colors: "Black: oklch(0.22 0 0)\nWhite: oklch(0.96 0 0)",
  tags: "",
  description: "",
  imageUrl: "",
};

const CATEGORIES: Product["category"][] = [
  "Footwear",
  "Clothing",
  "Bags",
  "Jewelry",
  "Accessories",
];
const GENDERS: Gender[] = ["Women", "Men", "Unisex"];

function toDraft(product: AdminProduct): Draft {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    gender: product.gender,
    price: String(product.price),
    oldPrice: product.oldPrice ? String(product.oldPrice) : "",
    stock: String(product.stock ?? 0),
    store: product.store,
    status: product.status,
    featured: product.featured,
    sizes: product.sizes.join(", "),
    colors: product.colors.map((color) => `${color.name}: ${color.value}`).join("\n"),
    tags: product.tags.join(", "),
    description: product.description,
    imageUrl: product.imageUrl,
  };
}

function parseColors(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, ...rest] = line.split(":");
      return { name: (name ?? "").trim(), value: rest.join(":").trim() || "oklch(0.22 0 0)" };
    })
    .filter((color) => color.name.length > 0);
}

function ProductsPanel() {
  const listFn = useServerFn(listAdminProducts);
  const saveFn = useServerFn(saveAdminProduct);
  const statusFn = useServerFn(setAdminProductStatus);
  const removeFn = useServerFn(deleteAdminProduct);
  const uploadFn = useServerFn(uploadAdminImage);
  const imagesFn = useServerFn(listAdminImages);
  const deleteImageFn = useServerFn(deleteAdminImage);

  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<AdminImage[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [productResult, imageResult] = await Promise.all([listFn(), imagesFn()]);
      if (productResult.ok) setProducts(productResult.data);
      else setError(productResult.error);
      if (imageResult.ok) setImages(imageResult.data);
      setError(productResult.ok ? "" : (productResult as { error: string }).error);
      setLoading(false);
    } catch {
      setError("Could not load the catalogue.");
      setLoading(false);
    }
  }, [imagesFn, listFn]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return products;
    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(needle) ||
        product.id.toLowerCase().includes(needle) ||
        product.category.toLowerCase().includes(needle),
    );
  }, [products, query]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft || saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await saveFn({
        data: {
          id: draft.id,
          name: draft.name,
          category: draft.category,
          gender: draft.gender,
          price: Number(draft.price || 0),
          oldPrice: draft.oldPrice ? Number(draft.oldPrice) : undefined,
          reviews: 0,
          store: draft.store,
          sizes: draft.sizes
            .split(",")
            .map((size) => size.trim())
            .filter(Boolean),
          colors: parseColors(draft.colors),
          description: draft.description,
          imageUrl: draft.imageUrl,
          status: draft.status,
          stock: Number(draft.stock || 0),
          featured: draft.featured,
          tags: draft.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setNotice(
        result.data.isStatic
          ? `Saved. "${result.data.name}" now overrides the shipped product.`
          : "Saved.",
      );
      setDraft(null);
      await load();
    } catch {
      setError("Could not save the product.");
    } finally {
      setSaving(false);
    }
  }

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !draft) return;
    if (file.size > 2_500_000) {
      setError("That image is over 2.5 MB. Try a smaller one.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("read failed"));
        reader.readAsDataURL(file);
      });
      const result = await uploadFn({
        data: {
          productId: draft.id,
          fileName: file.name,
          mime: file.type,
          dataUrl,
          alt: draft.name,
        },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDraft((current) => (current ? { ...current, imageUrl: result.data.url } : current));
      setImages((current) => [result.data, ...current]);
      setNotice("Image uploaded. Save the product to attach it.");
    } catch {
      setError("Upload failed. Try a JPG or PNG under 2.5 MB.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function changeStatus(product: AdminProduct, status: ProductStatus) {
    setError("");
    const result = await statusFn({ data: { id: product.id, status } });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await load();
  }

  async function remove(product: AdminProduct) {
    if (!window.confirm(`Remove "${product.name}" from the shop?`)) return;
    const result = await removeFn({ data: { id: product.id } });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNotice(
      product.isStatic ? `"${product.name}" hidden from the shop.` : `"${product.name}" deleted.`,
    );
    await load();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start">
      <div className="rounded-[28px] bg-card p-5 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold">Catalogue</h2>
            <p className="text-xs text-muted-foreground">
              {products.length} products ·{" "}
              {products.filter((product) => product.status !== "active").length} hidden or draft
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraft({ ...EMPTY_DRAFT });
              setNotice("");
              setError("");
            }}
            className="flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-bold text-accent-foreground"
          >
            <Plus className="size-3.5" /> New product
          </button>
        </div>

        <div className="mt-4">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, id or category"
            className="w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-accent"
          />
        </div>

        {notice ? (
          <p className="mt-3 text-xs font-semibold text-accent-foreground">{notice}</p>
        ) : null}
        {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}

        {loading ? (
          <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" /> Loading catalogue…
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {filtered.map((product) => (
              <li key={product.id} className="flex items-center gap-3 py-3">
                <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="size-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{product.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {product.category} · {product.gender} · ${product.price}
                    {product.status !== "active" ? ` · ${product.status}` : ""}
                    {product.stock > 0 ? ` · ${product.stock} in stock` : ""}
                    {product.isStatic ? "" : " · new"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(toDraft(product));
                      setNotice("");
                      setError("");
                    }}
                    aria-label={`Edit ${product.name}`}
                    className="flex size-8 items-center justify-center rounded-full bg-background shadow-soft"
                  >
                    <Pencil className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void changeStatus(product, product.status === "active" ? "hidden" : "active")
                    }
                    aria-label={
                      product.status === "active" ? `Hide ${product.name}` : `Show ${product.name}`
                    }
                    className="flex size-8 items-center justify-center rounded-full bg-background shadow-soft"
                  >
                    {product.status === "active" ? (
                      <Eye className="size-3.5" />
                    ) : (
                      <EyeOff className="size-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(product)}
                    aria-label={`Delete ${product.name}`}
                    className="flex size-8 items-center justify-center rounded-full bg-background text-destructive shadow-soft"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </li>
            ))}
            {filtered.length === 0 ? (
              <li className="py-6 text-center text-xs text-muted-foreground">
                Nothing matches that search.
              </li>
            ) : null}
          </ul>
        )}
      </div>

      <div className="rounded-[28px] bg-card p-5 shadow-soft">
        {draft ? (
          <form onSubmit={submit}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">
                {draft.id ? "Edit product" : "New product"}
              </h2>
              <button
                type="button"
                onClick={() => setDraft(null)}
                aria-label="Close"
                className="flex size-8 items-center justify-center rounded-full bg-background shadow-soft"
              >
                <X className="size-3.5" />
              </button>
            </div>

            <label className="mt-4 block">
              <span className="text-xs font-semibold">Name</span>
              <input
                required
                value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </label>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-semibold">Category</span>
                <select
                  value={draft.category}
                  onChange={(event) =>
                    setDraft({ ...draft, category: event.target.value as Product["category"] })
                  }
                  className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none"
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold">Audience</span>
                <select
                  value={draft.gender}
                  onChange={(event) => setDraft({ ...draft, gender: event.target.value as Gender })}
                  className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none"
                >
                  {GENDERS.map((gender) => (
                    <option key={gender} value={gender}>
                      {gender}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold">Price (USD)</span>
                <input
                  required
                  inputMode="numeric"
                  value={draft.price}
                  onChange={(event) =>
                    setDraft({ ...draft, price: event.target.value.replace(/[^0-9]/g, "") })
                  }
                  className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold">Compare-at price</span>
                <input
                  inputMode="numeric"
                  value={draft.oldPrice}
                  onChange={(event) =>
                    setDraft({ ...draft, oldPrice: event.target.value.replace(/[^0-9]/g, "") })
                  }
                  className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold">Stock</span>
                <input
                  inputMode="numeric"
                  value={draft.stock}
                  onChange={(event) =>
                    setDraft({ ...draft, stock: event.target.value.replace(/[^0-9]/g, "") })
                  }
                  className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold">Status</span>
                <select
                  value={draft.status}
                  onChange={(event) =>
                    setDraft({ ...draft, status: event.target.value as ProductStatus })
                  }
                  className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none"
                >
                  <option value="active">Live</option>
                  <option value="draft">Draft</option>
                  <option value="hidden">Hidden</option>
                </select>
              </label>
            </div>

            <label className="mt-3 block">
              <span className="text-xs font-semibold">Store</span>
              <input
                value={draft.store}
                onChange={(event) => setDraft({ ...draft, store: event.target.value })}
                className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </label>

            <div className="mt-3 rounded-2xl bg-background p-3">
              <p className="text-xs font-semibold">Product image</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                  {draft.imageUrl ? (
                    <img src={draft.imageUrl} alt="" className="size-full object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={(event) => void onFile(event)}
                    className="hidden"
                    id="product-image-input"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="flex items-center gap-1.5 rounded-full bg-accent px-3 py-2 text-xs font-bold text-accent-foreground disabled:opacity-60"
                  >
                    {uploading ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="size-3.5" />
                    )}
                    {uploading ? "Uploading…" : "Upload image"}
                  </button>
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">
                    {draft.imageUrl || "JPG or PNG, under 2.5 MB"}
                  </p>
                </div>
              </div>
            </div>

            <label className="mt-3 block">
              <span className="text-xs font-semibold">Sizes (comma separated)</span>
              <input
                value={draft.sizes}
                onChange={(event) => setDraft({ ...draft, sizes: event.target.value })}
                className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </label>

            <label className="mt-3 block">
              <span className="text-xs font-semibold">Colours (one Name: value per line)</span>
              <textarea
                rows={3}
                value={draft.colors}
                onChange={(event) => setDraft({ ...draft, colors: event.target.value })}
                className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-xs outline-none focus:border-accent"
              />
            </label>

            <label className="mt-3 block">
              <span className="text-xs font-semibold">Tags (comma separated)</span>
              <input
                value={draft.tags}
                onChange={(event) => setDraft({ ...draft, tags: event.target.value })}
                className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </label>

            <label className="mt-3 block">
              <span className="text-xs font-semibold">Description</span>
              <textarea
                rows={4}
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-xs outline-none focus:border-accent"
              />
            </label>

            <label className="mt-3 flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={draft.featured}
                onChange={(event) => setDraft({ ...draft, featured: event.target.checked })}
              />
              Feature on the home page
            </label>

            <button
              type="submit"
              disabled={saving}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground disabled:opacity-60"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {draft.id ? "Save changes" : "Publish product"}
            </button>
            {draft.id ? (
              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                Editing never touches the static list in source; the database row takes priority.
              </p>
            ) : null}
          </form>
        ) : (
          <div>
            <h2 className="text-sm font-extrabold">Add or edit a product</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Pick a product on the left to edit its price, photos, stock or visibility, or start a
              new one. Uploaded images are served from /api/shop/image.
            </p>
            <button
              type="button"
              onClick={() => setDraft({ ...EMPTY_DRAFT })}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground"
            >
              <Plus className="size-4" /> New product
            </button>

            <p className="mt-6 text-xs font-extrabold uppercase tracking-widest text-muted-foreground">
              Uploaded images
            </p>
            <ul className="mt-2 space-y-2">
              {images.slice(0, 8).map((image) => (
                <li
                  key={image.id}
                  className="flex items-center gap-2 rounded-2xl bg-background p-2"
                >
                  <img
                    src={image.url}
                    alt={image.alt}
                    className="size-10 rounded-lg object-cover"
                  />
                  <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground">
                    {image.alt}
                  </span>
                  <button
                    type="button"
                    aria-label="Delete image"
                    onClick={async () => {
                      const result = await deleteImageFn({ data: { id: image.id } });
                      if (result.ok)
                        setImages((current) => current.filter((item) => item.id !== image.id));
                      else setError(result.error);
                    }}
                    className="flex size-7 items-center justify-center rounded-full text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
              {images.length === 0 ? (
                <li className="text-[11px] text-muted-foreground">No uploads yet.</li>
              ) : null}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- orders */

const FULFILLMENT: AdminOrder["fulfillmentStatus"][] = [
  "unfulfilled",
  "shipped",
  "delivered",
  "cancelled",
];

function OrdersPanel() {
  const listFn = useServerFn(listAdminOrders);
  const updateFn = useServerFn(updateAdminOrder);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [tracking, setTracking] = useState({ number: "", url: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await listFn();
      if (result.ok) setOrders(result.data);
      else setError(result.error);
    } catch {
      setError("Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [listFn]);

  useEffect(() => {
    void load();
  }, [load]);

  async function update(order: AdminOrder, patch: Partial<AdminOrder>) {
    setError("");
    const result = await updateFn({
      data: {
        id: order.id,
        fulfillmentStatus: (patch.fulfillmentStatus ??
          order.fulfillmentStatus) as AdminOrder["fulfillmentStatus"],
        trackingNumber: patch.trackingNumber ?? order.trackingNumber,
        trackingUrl: patch.trackingUrl ?? order.trackingUrl,
      },
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await load();
  }

  return (
    <div className="rounded-[28px] bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-extrabold">Orders</h2>
          <p className="text-xs text-muted-foreground">
            {orders.length} orders ·{" "}
            {orders.filter((order) => order.fulfillmentStatus === "unfulfilled").length} awaiting
            fulfilment
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="flex items-center gap-1.5 rounded-full bg-background px-3 py-2 text-xs font-semibold shadow-soft"
        >
          <RefreshCw className="size-3.5" /> Refresh
        </button>
      </div>

      {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}

      {loading ? (
        <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> Loading orders…
        </p>
      ) : orders.length === 0 ? (
        <p className="mt-6 text-xs text-muted-foreground">
          No orders yet. Checkout writes here once a payment is confirmed.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {orders.map((order) => (
            <li key={order.id} className="py-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {order.ref} · {order.name || order.email || "guest"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(order.createdAt).toLocaleString()} · ${order.total} ·{" "}
                    {order.paymentStatus || "unpaid"} · {order.fulfillmentStatus}
                  </p>
                </div>
                <select
                  value={order.fulfillmentStatus}
                  onChange={(event) =>
                    void update(order, {
                      fulfillmentStatus: event.target.value as AdminOrder["fulfillmentStatus"],
                    })
                  }
                  className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold"
                >
                  {FULFILLMENT.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setOpenId(openId === order.id ? null : order.id);
                    setTracking({ number: order.trackingNumber, url: order.trackingUrl });
                  }}
                  className="flex items-center gap-1 rounded-full bg-background px-3 py-1.5 text-xs font-semibold shadow-soft"
                >
                  {openId === order.id ? "Close" : "Details"} <ArrowUpRight className="size-3" />
                </button>
              </div>

              {openId === order.id ? (
                <div className="mt-3 rounded-2xl bg-background p-3">
                  <p className="text-xs font-semibold">Items</p>
                  <ul className="mt-1 space-y-1">
                    {order.items.map((item, index) => (
                      <li
                        key={`${order.id}-${index}`}
                        className="text-[11px] text-muted-foreground"
                      >
                        {item.qty} × {item.name} ({item.size}/{item.color}) · $
                        {item.price * item.qty}
                      </li>
                    ))}
                    {order.items.length === 0 ? (
                      <li className="text-[11px] text-muted-foreground">
                        No line items stored on this order.
                      </li>
                    ) : null}
                  </ul>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Ship to: {order.address || "no address on file"}{" "}
                    {order.phone ? `· ${order.phone}` : ""}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <input
                      value={tracking.number}
                      onChange={(event) => setTracking({ ...tracking, number: event.target.value })}
                      placeholder="Tracking number"
                      className="rounded-xl border border-border bg-card px-3 py-2 text-xs outline-none"
                    />
                    <input
                      value={tracking.url}
                      onChange={(event) => setTracking({ ...tracking, url: event.target.value })}
                      placeholder="Tracking URL"
                      className="rounded-xl border border-border bg-card px-3 py-2 text-xs outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void update(order, {
                        trackingNumber: tracking.number,
                        trackingUrl: tracking.url,
                      })
                    }
                    className="mt-2 flex items-center gap-1.5 rounded-full bg-accent px-3 py-2 text-xs font-bold text-accent-foreground"
                  >
                    <Check className="size-3.5" /> Save tracking
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- receipts */

const RECEIPT_FILTERS: { id: "all" | ReceiptStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "new", label: "New" },
  { id: "reviewed", label: "Reviewed" },
  { id: "archived", label: "Archived" },
];

function formatBytes(bytes: number) {
  if (!bytes) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

function ReceiptsPanel() {
  const listFn = useServerFn(listAdminReceipts);
  const statusFn = useServerFn(setAdminReceiptStatus);
  const deleteFn = useServerFn(deleteAdminReceipt);
  const [receipts, setReceipts] = useState<AdminReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | ReceiptStatus>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await listFn();
      if (result.ok) setReceipts(result.data);
      else setError(result.error);
    } catch {
      setError("Could not load receipts.");
    } finally {
      setLoading(false);
    }
  }, [listFn]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStatus(receipt: AdminReceipt, status: ReceiptStatus) {
    setError("");
    const result = await statusFn({ data: { id: receipt.id, status } });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await load();
  }

  async function remove(receipt: AdminReceipt) {
    if (!window.confirm("Delete this receipt? The image is removed for good.")) return;
    setError("");
    const result = await deleteFn({ data: { id: receipt.id } });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (openId === receipt.id) setOpenId(null);
    await load();
  }

  const visible = receipts.filter((receipt) => (filter === "all" ? true : receipt.status === filter));
  const newCount = receipts.filter((receipt) => receipt.status === "new").length;

  return (
    <div className="rounded-[28px] bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold">Screenshot receipts</h2>
          <p className="text-xs text-muted-foreground">
            {receipts.length} received · {newCount} new · captured from any page or button that opts in
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="flex items-center gap-1.5 rounded-full bg-background px-3 py-2 text-xs font-semibold shadow-soft"
        >
          <RefreshCw className="size-3.5" /> Refresh
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {RECEIPT_FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={
              filter === item.id
                ? "rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground"
                : "rounded-full bg-background px-3 py-1.5 text-xs font-semibold text-muted-foreground shadow-soft"
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}

      {loading ? (
        <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> Loading receipts…
        </p>
      ) : visible.length === 0 ? (
        <p className="mt-6 text-xs text-muted-foreground">
          No receipts yet. Any page or button can send one with a <code>data-screenshot</code> attribute, or by
          calling <code>captureAndSendReceipt()</code>.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {visible.map((receipt) => (
            <li key={receipt.id} className="py-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {receipt.label}
                    {receipt.status === "new" ? (
                      <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">
                        new
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(receipt.createdAt).toLocaleString()} · {receipt.pagePath || "unknown page"}
                    {receipt.orderRef ? ` · order ${receipt.orderRef}` : ""} · {formatBytes(receipt.imageBytes)}
                  </p>
                  {receipt.note ? <p className="mt-1 text-xs">{receipt.note}</p> : null}
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {receipt.masked ? `masked (${receipt.maskedValues} hidden values)` : "not masked"}
                    {receipt.viewport ? ` · ${receipt.viewport}` : ""}
                    {receipt.source ? ` · ${receipt.source}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenId(openId === receipt.id ? null : receipt.id)}
                  className="flex items-center gap-1.5 rounded-full bg-background px-3 py-1.5 text-xs font-semibold shadow-soft"
                >
                  <Eye className="size-3.5" /> {openId === receipt.id ? "Hide" : "View"}
                </button>
                <select
                  value={receipt.status}
                  onChange={(event) => void setStatus(receipt, event.target.value as ReceiptStatus)}
                  className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="new">new</option>
                  <option value="reviewed">reviewed</option>
                  <option value="archived">archived</option>
                </select>
                <button
                  type="button"
                  onClick={() => void remove(receipt)}
                  aria-label="Delete receipt"
                  className="rounded-full bg-background p-2 text-destructive shadow-soft"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
              {openId === receipt.id ? (
                <div className="mt-3 overflow-hidden rounded-2xl border border-border bg-background">
                  <img
                    src={receipt.url}
                    alt={`Receipt ${receipt.label}`}
                    className="w-full"
                    loading="lazy"
                  />
                  {receipt.pageUrl ? (
                    <p className="truncate border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
                      {receipt.pageUrl}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- discounts */

function DiscountsPanel() {
  const listFn = useServerFn(listAdminDiscounts);
  const saveFn = useServerFn(saveAdminDiscount);
  const deleteFn = useServerFn(deleteAdminDiscount);
  const [codes, setCodes] = useState<AdminDiscount[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState({
    code: "",
    percentOff: "10",
    amountOff: "",
    maxUses: "",
    expiresAt: "",
    active: true,
  });

  const load = useCallback(async () => {
    try {
      const result = await listFn();
      if (result.ok) setCodes(result.data);
      else setError(result.error);
    } catch {
      setError("Could not load discount codes.");
    }
  }, [listFn]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    const result = await saveFn({
      data: {
        code: draft.code,
        percentOff: draft.percentOff ? Number(draft.percentOff) : undefined,
        amountOff: draft.amountOff ? Number(draft.amountOff) : undefined,
        maxUses: draft.maxUses ? Number(draft.maxUses) : undefined,
        active: draft.active,
        expiresAt: draft.expiresAt || undefined,
      },
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNotice(`Saved ${draft.code.toUpperCase()}.`);
    setDraft({ code: "", percentOff: "", amountOff: "", maxUses: "", expiresAt: "", active: true });
    await load();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-start">
      <div className="rounded-[28px] bg-card p-5 shadow-soft">
        <h2 className="text-sm font-extrabold">Discount codes</h2>
        <p className="text-xs text-muted-foreground">{codes.length} codes</p>
        {notice ? (
          <p className="mt-2 text-xs font-semibold text-accent-foreground">{notice}</p>
        ) : null}
        {error ? <p className="mt-2 text-xs text-destructive">{error}</p> : null}
        <ul className="mt-4 divide-y divide-border">
          {codes.map((item) => (
            <li key={item.code} className="flex items-center gap-3 py-3">
              <CircleDollarSign className="size-4 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{item.code}</p>
                <p className="text-xs text-muted-foreground">
                  {item.percentOff
                    ? `${item.percentOff}% off`
                    : item.amountOff
                      ? `$${item.amountOff} off`
                      : "no value"}
                  {item.maxUses ? ` · max ${item.maxUses}` : ""} · used {item.usedCount} ·{" "}
                  {item.active ? "active" : "off"}
                  {item.expiresAt ? ` · ends ${new Date(item.expiresAt).toLocaleDateString()}` : ""}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Delete ${item.code}`}
                onClick={async () => {
                  const result = await deleteFn({ data: { code: item.code } });
                  if (result.ok) await load();
                  else setError(result.error);
                }}
                className="flex size-8 items-center justify-center rounded-full bg-background text-destructive shadow-soft"
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
          {codes.length === 0 ? (
            <li className="py-5 text-center text-xs text-muted-foreground">No codes yet.</li>
          ) : null}
        </ul>
      </div>

      <form onSubmit={submit} className="rounded-[28px] bg-card p-5 shadow-soft">
        <h2 className="text-sm font-extrabold">New code</h2>
        <label className="mt-3 block">
          <span className="text-xs font-semibold">Code</span>
          <input
            required
            value={draft.code}
            onChange={(event) => setDraft({ ...draft, code: event.target.value.toUpperCase() })}
            placeholder="KINETIC10"
            className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm uppercase outline-none focus:border-accent"
          />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold">% off</span>
            <input
              value={draft.percentOff}
              onChange={(event) =>
                setDraft({ ...draft, percentOff: event.target.value.replace(/[^0-9]/g, "") })
              }
              className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold">Flat $ off</span>
            <input
              value={draft.amountOff}
              onChange={(event) =>
                setDraft({ ...draft, amountOff: event.target.value.replace(/[^0-9]/g, "") })
              }
              className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold">Max uses</span>
            <input
              value={draft.maxUses}
              onChange={(event) =>
                setDraft({ ...draft, maxUses: event.target.value.replace(/[^0-9]/g, "") })
              }
              className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold">Expires</span>
            <input
              type="date"
              value={draft.expiresAt}
              onChange={(event) => setDraft({ ...draft, expiresAt: event.target.value })}
              className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
            />
          </label>
        </div>
        <label className="mt-3 flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={draft.active}
            onChange={(event) => setDraft({ ...draft, active: event.target.checked })}
          />
          Active
        </label>
        <button
          type="submit"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground"
        >
          <Save className="size-4" /> Save code
        </button>
      </form>
    </div>
  );
}

/* --------------------------------------------------------------- settings */

function SettingsPanel() {
  const getFn = useServerFn(getAdminSettings);
  const saveFn = useServerFn(saveAdminSettings);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        const result = await getFn();
        if (result.ok) setSettings(result.data);
        else setError(result.error);
      } catch {
        setError("Could not load store settings.");
      }
    })();
  }, [getFn]);

  if (!settings) {
    return (
      <div className="rounded-[28px] bg-card p-5 shadow-soft">
        {error ? (
          <p className="text-xs text-destructive">{error}</p>
        ) : (
          <p className="text-xs text-muted-foreground">Loading settings…</p>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setNotice("");
        setError("");
        const result = await saveFn({
          data: {
            storeName: settings.storeName,
            contactEmail: settings.contactEmail,
            announcement: settings.announcement,
            freeShippingAmount: settings.freeShippingAmount,
          },
        });
        if (result.ok) {
          setSettings(result.data);
          setNotice("Store settings saved.");
        } else {
          setError(result.error);
        }
        setBusy(false);
      }}
      className="max-w-xl rounded-[28px] bg-card p-5 shadow-soft"
    >
      <h2 className="text-sm font-extrabold">Store settings</h2>
      <p className="text-xs text-muted-foreground">
        Announcement, support email and free-shipping threshold.
      </p>

      <label className="mt-4 block">
        <span className="text-xs font-semibold">Store name</span>
        <input
          value={settings.storeName}
          onChange={(event) => setSettings({ ...settings, storeName: event.target.value })}
          className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
      </label>
      <label className="mt-3 block">
        <span className="text-xs font-semibold">Support email</span>
        <input
          type="email"
          value={settings.contactEmail}
          onChange={(event) => setSettings({ ...settings, contactEmail: event.target.value })}
          className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
      </label>
      <label className="mt-3 block">
        <span className="text-xs font-semibold">Free shipping over ($)</span>
        <input
          inputMode="numeric"
          value={settings.freeShippingAmount ?? ""}
          onChange={(event) =>
            setSettings({
              ...settings,
              freeShippingAmount: event.target.value
                ? Number(event.target.value.replace(/[^0-9]/g, ""))
                : undefined,
            })
          }
          className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
        />
      </label>
      <label className="mt-3 block">
        <span className="text-xs font-semibold">Announcement bar</span>
        <textarea
          rows={3}
          value={settings.announcement}
          onChange={(event) => setSettings({ ...settings, announcement: event.target.value })}
          className="mt-1 w-full rounded-2xl border border-border bg-background px-3 py-2.5 text-xs outline-none focus:border-accent"
        />
      </label>

      {notice ? (
        <p className="mt-3 text-xs font-semibold text-accent-foreground">{notice}</p>
      ) : null}
      {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}

      <button
        type="submit"
        disabled={busy}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-bold text-accent-foreground disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save
        settings
      </button>
    </form>
  );
}
