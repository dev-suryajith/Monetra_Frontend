"use client";

import type { MouseEvent } from "react";

const applyTheme = (theme: "light" | "dark") => {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("theme", theme);
};

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduceMotion) {
      applyTheme(next);
      return;
    }

    // Ripple starts at the centre of the button and grows to the farthest corner
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // While the ripple runs, the page underneath must not change at all. Every
    // element normally fades its colors (transition-colors), and hundreds of
    // those fades at once make the browser redraw the whole page on every frame,
    // which is what stutters on phones. This attribute switches them off (see
    // globals.css) so the new theme appears in one step and only the circle moves.
    const root = document.documentElement;
    root.dataset.themeSwitching = "";

    const transition = document.startViewTransition(() => applyTheme(next));
    const done = () => delete root.dataset.themeSwitching;
    transition.finished.finally(done);
    window.setTimeout(done, 1000); // safety net in case the browser never reports the end
    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 450,
            easing: "ease-out",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {});
  };

  return (
    // A plain button on purpose: a press animation here would keep changing the
    // page while the ripple is being drawn
    <button
      type="button"
      onClick={handleClick}
      aria-label="Switch between light and dark theme"
      title="Switch theme"
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-fg transition-colors hover:bg-bg ${className}`}
    >
      {/* Moon in light theme, sun in dark theme */}
      <svg
        className="h-[18px] w-[18px] dark:hidden"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <svg
        className="hidden h-[18px] w-[18px] dark:block"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
