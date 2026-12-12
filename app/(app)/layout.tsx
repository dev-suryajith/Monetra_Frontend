import AppShell from "@/components/AppShell";

// Screens for logged-in users share the sidebar / bottom action bar
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
