"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

// A normal button that presses in slightly when tapped
export default function MButton(props: HTMLMotionProps<"button">) {
  return <motion.button whileTap={{ scale: 0.95 }} {...props} />;
}
