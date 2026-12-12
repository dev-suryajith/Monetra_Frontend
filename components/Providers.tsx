"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { AlertsProvider } from "@/components/Alerts";

// App-wide providers: animations (switched off for people who ask for reduced motion) and alerts
export default function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AlertsProvider>{children}</AlertsProvider>
    </MotionConfig>
  );
}
