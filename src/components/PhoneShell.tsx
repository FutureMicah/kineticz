import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Compass, Heart, User, ShoppingBag } from "lucide-react";
import type { ReactNode } from "react";
import { useShop } from "@/lib/store";

const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/wishlist", label: "Wishlist", icon: Heart },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function CartButton() {
  const { count } = useShop();
  return (
    <Link
      to="/cart"
      aria-label="Cart"
      className="relative flex size-11 items-center justify-center rounded-full bg-card shadow-soft"
    >
      <ShoppingBag className="size-5" />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}

function TabBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="pointer-events-auto sticky bottom-3 z-20 mx-4 mt-4 flex h-[66px] items-center justify-around rounded-[24px] bg-card px-2 shadow-float md:hidden">
      {tabs.map(({ to, label, icon: Icon }) => {
        const active = pathname === to;
        return (
          <Link
            key={to}
            to={to}
            aria-label={label}
            className={
              active
                ? "flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground"
                : "flex items-center rounded-full px-4 py-2.5 text-muted-foreground"
            }
          >
            <Icon className="size-5" />
            {active && <span>{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function DesktopNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <header className="sticky top-0 z-30 hidden border-b border-border bg-background/90 backdrop-blur md:block">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-8 px-8 py-4">
        <Link to="/" className="text-lg font-extrabold tracking-tight">
          KINETIC
        </Link>
        <nav className="flex items-center gap-1">
          {tabs.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={
                pathname === to
                  ? "rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground"
                  : "rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
              }
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto">
          <CartButton />
        </div>
      </div>
    </header>
  );
}

export function PhoneShell({
  children,
  hideTabs,
  narrow,
}: {
  children: ReactNode;
  hideTabs?: boolean;
  narrow?: boolean;
}) {
  return (
    <div className="min-h-screen bg-background">
      <DesktopNav />
      <div className="flex justify-center">
        <div
          className={
            narrow
              ? "flex w-full max-w-[520px] flex-col md:px-8 md:py-8"
              : "flex w-full max-w-[420px] flex-col md:max-w-6xl md:px-8 md:py-8"
          }
        >
          <div className="flex flex-1 flex-col">
            <div className="flex-1 pb-2">{children}</div>
            {!hideTabs && <TabBar />}
            {hideTabs && <div className="md:hidden" />}
          </div>
        </div>
      </div>
    </div>
  );
}
