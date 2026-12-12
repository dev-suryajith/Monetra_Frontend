"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { motion } from "framer-motion";
import { loginUserAPI, registerUserAPI } from "@/services/allAPI";
import { saveSession } from "@/lib/session";
import { clearPinReset, unlockApp, wantsPinReset } from "@/lib/appLock";
import { useAlerts } from "@/components/Alerts";
import Version from "@/components/Version";
import ThemeToggle from "@/components/ThemeToggle";
import MButton from "@/components/MButton";

type Props = {
  mode: "login" | "signup";
};

const inputClass =
  "h-11 w-full rounded-lg border border-line bg-bg px-3 text-base text-fg outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function AuthForm({ mode }: Props) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const alerts = useAlerts();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = isSignup
        ? await registerUserAPI({ name, email, password })
        : await loginUserAPI({ email, password, resetPin: wantsPinReset() });
      saveSession(result.data.token, result.data.user);
      clearPinReset();
      // The password was just typed, so there is no need to ask for the PIN as well.
      // An account without a PIN is asked to create one next.
      if (result.data.user.hasPin) unlockApp();
      alerts.success(
        isSignup ? `Welcome, ${result.data.user.name}` : `Welcome back, ${result.data.user.name}`
      );
      router.replace("/");
    } catch (err) {
      if (isAxiosError(err)) {
        setError(err.response?.data?.message || "Cannot reach the server. Please try again.");
      } else {
        setError("Something went wrong");
      }
      setLoading(false);
    }
  };

  return (
    <main className="relative flex flex-1 items-center justify-center bg-bg px-4 py-16">
      <ThemeToggle className="absolute right-4 top-4 sm:right-6 sm:top-6" />
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
      >
        <p className="text-lg font-bold text-accent">Monetra</p>
        <h1 className="mt-4 text-2xl font-semibold text-fg">
          {isSignup ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {isSignup ? "Sign up to get started." : "Log in to continue."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          {isSignup && (
            <label className="flex flex-col gap-1.5 text-sm font-medium text-fg">
              Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
                className={inputClass}
              />
            </label>
          )}

          <label className="flex flex-col gap-1.5 text-sm font-medium text-fg">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              className={inputClass}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-fg">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignup ? "new-password" : "current-password"}
              minLength={isSignup ? 6 : undefined}
              required
              className={inputClass}
            />
          </label>

          {error && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger"
            >
              {error}
            </motion.p>
          )}

          <MButton
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-lg bg-primary font-medium text-primary-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Please wait..." : isSignup ? "Sign up" : "Log in"}
          </MButton>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          {isSignup ? "Already have an account? " : "Don't have an account? "}
          <Link
            href={isSignup ? "/login" : "/signup"}
            className="font-medium text-accent hover:underline"
          >
            {isSignup ? "Log in" : "Sign up"}
          </Link>
        </p>

        <Version className="mt-6 text-center" />
      </motion.div>
    </main>
  );
}
