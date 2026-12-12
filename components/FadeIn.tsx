"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  delay?: number;
  className?: string;
};

// Fades and slides its content in when it first appears
export default function FadeIn({ children, delay = 0, className }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut", delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// Entrance / exit for one item in a list. Items appear one after another.
// Only opacity and position are animated: the graphics chip can do those on its
// own, which keeps scrolling and lists smooth on phones.
export const listItem = (index: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { delay: Math.min(index * 0.04, 0.3) } },
  exit: { opacity: 0, x: -24, transition: { duration: 0.2 } },
});
