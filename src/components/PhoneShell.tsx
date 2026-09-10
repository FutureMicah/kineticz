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
    <nav className="pointer-events-auto sticky bottom-3 z-20 mx-4 mt-4 flex h-[66px] items-center justify-around rounded-[24px] bg-card px-2 shadow-float">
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

export function PhoneShell({ children, hideTabs }: { children: ReactNode; hideTabs?: boolean }) {
  return (
    <div className="flex min-h-screen justify-center bg-shell py-0 md:py-8">
      <div className="relative flex w-full max-w-[420px] flex-col bg-background md:min-h-[860px] md:rounded-[44px] md:border-[10px] md:border-frame md:shadow-float">
        <div className="flex flex-1 flex-col overflow-hidden md:rounded-[34px]">
          <div className="flex-1 overflow-y-auto pb-2">{children}</div>
          {!hideTabs && <TabBar />}
        </div>
      </div>
    </div>
  );
}
