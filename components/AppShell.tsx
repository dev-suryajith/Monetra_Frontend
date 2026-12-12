"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { isAxiosError } from "axios";
import { AnimatePresence, motion } from "framer-motion";
import { getUserAPI } from "@/services/allAPI";
import { authHeader, clearSession, getToken, saveUser, useUser } from "@/lib/session";
import { cancelPinChange, requestPinReset, useAppLock, watchForRelock } from "@/lib/appLock";
import { useAlerts } from "@/components/Alerts";
import PinScreen, { type PinMode } from "@/components/PinScreen";
import ThemeToggle from "@/components/ThemeToggle";
import MButton from "@/components/MButton";

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  className: "h-5 w-5 shrink-0",
};

const NAV_ITEMS = [
  {
    href: "/",
    label: "Home",
    icon: (
      <svg {...iconProps}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
      </svg>
    ),
  },
  {
    href: "/payments",
    label: "Payment",
    icon: (
      <svg {...iconProps}>
        <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
        <path d="M2.5 10h19M6.5 15h3" />
      </svg>
    ),
  },
  {
    href: "/settings",
    label: "Settings",
    icon: (
      <svg {...iconProps}>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
      </svg>
    ),
  },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useUser();
  const alerts = useAlerts();
  const appLock = useAppLock();

  // A user saved by an older version has no hasPin yet; wait for the refresh from the server
  const pinKnown = typeof user?.hasPin === "boolean";

  // Everyone must have a PIN: no PIN yet -> create one, otherwise enter it when the app opens
  const pinMode: PinMode | null = !user || !pinKnown
    ? null
    : !user.hasPin
      ? "setup"
      : !appLock.unlocked
        ? "unlock"
        : appLock.changing
          ? "change"
          : null;

  // Lock again after the app sat in the background for a while
  useEffect(() => watchForRelock(), []);

  // Send logged-out visitors to /login, and refresh the stored user from the server
  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }

    getUserAPI(authHeader())
      .then((result) => saveUser(result.data.user))
      .catch((err) => {
        // Only log out when the server rejects the token, not when it is unreachable
        if (isAxiosError(err) && err.response?.status === 401) {
          clearSession();
          router.replace("/login");
        }
      });
  }, [router]);

  const handleLogout = async () => {
    const confirmed = await alerts.confirm({
      title: "Log out?",
      message: "You will need your password to log in again.",
      confirmLabel: "Log out",
    });
    if (!confirmed) return;

    clearSession();
    alerts.success("Logged out");
    router.replace("/login");
  };

  // From the PIN screen: forget the session and go back to the password
  const logoutFromPin = (reason?: string) => {
    requestPinReset(); // the next password login removes the old PIN
    clearSession();
    if (reason) alerts.error(reason);
    router.replace("/login");
  };

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  // The screen is always rendered (so navigation stays instant) but kept hidden
  // until the stored user is known, which avoids a flash for logged-out visitors.
  // While a PIN screen is showing, everything behind it stays hidden too.
  return (
    <div className={`flex flex-1 bg-bg ${user && pinKnown && !pinMode ? "" : "invisible"}`}>
      <AnimatePresence>
        {user && pinMode && (
          <PinScreen
            key={pinMode}
            mode={pinMode}
            userName={user.name}
            onLogout={logoutFromPin}
            onDone={alerts.success}
            onCancel={cancelPinChange}
          />
        )}
      </AnimatePresence>

      {/* Sidebar: tablets and larger */}
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line bg-surface p-4 md:flex lg:w-64">
        <p className="px-3 py-2 text-xl font-bold text-accent">Monetra</p>

        <nav aria-label="Main" className="mt-6 flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`relative flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                isActive(item.href) ? "text-primary-fg" : "text-muted hover:bg-bg hover:text-fg"
              }`}
            >
              {/* The highlight slides from the old page to the new one */}
              {isActive(item.href) && (
                <motion.span
                  layoutId="sidebar-active"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-primary"
                />
              )}
              <span className="relative z-10 flex items-center gap-3">
                {item.icon}
                {item.label}
              </span>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 border-t border-line pt-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-fg">{user?.name}</p>
            <MButton
              onClick={handleLogout}
              className="text-xs text-muted hover:text-fg hover:underline"
            >
              Log out
            </MButton>
          </div>
          <ThemeToggle />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar: phones only */}
        <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 md:hidden">
          <p className="text-lg font-bold text-accent">Monetra</p>
          <ThemeToggle />
        </header>

        {/* Bottom padding keeps content clear of the action bar on phones */}
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-28 pt-6 sm:px-6 md:px-8 md:py-10">
          {children}
        </main>
      </div>

      {/* Bottom action bar: phones only */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={`relative flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
              isActive(item.href) ? "text-accent" : "text-muted"
            }`}
          >
            {/* A small bar slides along the top to the current page */}
            {isActive(item.href) && (
              <motion.span
                layoutId="bottom-active"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
                className="absolute top-0 h-0.5 w-10 rounded-full bg-accent"
              />
            )}
            <motion.span
              animate={{ y: isActive(item.href) ? -2 : 0, scale: isActive(item.href) ? 1.1 : 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
            >
              {item.icon}
            </motion.span>
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
