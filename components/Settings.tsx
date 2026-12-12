"use client";

import { useRouter } from "next/navigation";
import { clearSession, useUser } from "@/lib/session";
import { startPinChange } from "@/lib/appLock";
import { useAlerts } from "@/components/Alerts";
import FadeIn from "@/components/FadeIn";
import ThemeToggle from "@/components/ThemeToggle";
import MButton from "@/components/MButton";
import Version from "@/components/Version";

export default function Settings() {
  const router = useRouter();
  const user = useUser();
  const alerts = useAlerts();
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

  return (
    <FadeIn>
      <h1 className="text-2xl font-semibold text-fg sm:text-3xl">Settings</h1>
      <p className="mt-1 text-sm text-muted">Your account and app preferences.</p>

      <section className="mt-6 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="font-semibold text-fg">Account</h2>
        <dl className="mt-3 flex flex-col gap-3 text-sm">
          <div>
            <dt className="text-muted">Name</dt>
            <dd className="break-words font-medium text-fg">{user?.name}</dd>
          </div>
          <div>
            <dt className="text-muted">Email</dt>
            <dd className="break-all font-medium text-fg">{user?.email}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div>
          <h2 className="font-semibold text-fg">Theme</h2>
          <p className="text-sm text-muted">Switch between light and dark.</p>
        </div>
        <ThemeToggle />
      </section>

      <section className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div>
          <h2 className="font-semibold text-fg">PIN</h2>
          <p className="text-sm text-muted">Asked every time you open Monetra.</p>
        </div>
        <MButton
          onClick={startPinChange}
          className="h-9 shrink-0 rounded-lg border border-line px-4 text-sm font-medium text-fg transition-colors hover:bg-bg"
        >
          Change PIN
        </MButton>
      </section>

      <MButton
        onClick={handleLogout}
        className="mt-6 h-11 w-full rounded-lg border border-line px-5 font-medium text-danger transition-colors hover:bg-danger-bg sm:w-auto"
      >
        Log out
      </MButton>

      <Version className="mt-8" />
    </FadeIn>
  );
}
