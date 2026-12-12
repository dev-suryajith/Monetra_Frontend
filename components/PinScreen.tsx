"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { isAxiosError } from "axios";
import { setPinAPI, verifyPinAPI } from "@/services/allAPI";
import { PIN_LENGTH, unlockApp } from "@/lib/appLock";
import { apiError } from "@/lib/expenses";
import { authHeader, saveUser } from "@/lib/session";
import MButton from "@/components/MButton";

// setup  = choose a PIN (right after logging in)
// unlock = enter the PIN (every time the app opens)
// change = current PIN, then a new one (from Settings)
export type PinMode = "setup" | "unlock" | "change";

type Step = "current" | "new" | "confirm";

const STEPS: Record<PinMode, Step[]> = {
  setup: ["new", "confirm"],
  unlock: ["current"],
  change: ["current", "new", "confirm"],
};

const HEADINGS: Record<PinMode, Record<Step, string>> = {
  setup: { current: "", new: "Create your PIN", confirm: "Enter it once more" },
  unlock: { current: "Enter your PIN", new: "", confirm: "" },
  change: { current: "Enter your current PIN", new: "Choose a new PIN", confirm: "Enter it once more" },
};

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

type Props = {
  mode: PinMode;
  userName: string;
  onLogout: (reason?: string) => void; // forget the session and go back to the password
  onDone?: (message: string) => void; // a PIN was saved
  onCancel?: () => void; // only for "change"
};

// Full-screen PIN pad. Covers the whole app until the right PIN is entered.
export default function PinScreen({ mode, userName, onLogout, onDone, onCancel }: Props) {
  const steps = STEPS[mode];
  const [stepIndex, setStepIndex] = useState(0);
  const [entered, setEntered] = useState("");
  const [currentPin, setCurrentPin] = useState(""); // checked by the server, needed to change the PIN
  const [firstPin, setFirstPin] = useState(""); // the new PIN, waiting to be confirmed
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [checking, setChecking] = useState(false); // waiting for the server
  const step = steps[stepIndex];

  const retry = (message: string, backTo = stepIndex) => {
    setError(message);
    setEntered("");
    setStepIndex(backTo);
  };

  // The server answered with an error. 429 = too many wrong PINs: back to the password.
  const handleFailure = (err: unknown, backTo = stepIndex) => {
    if (isAxiosError(err) && err.response?.status === 429) {
      onLogout(apiError(err));
      return;
    }
    setAttempts(attempts + 1);
    retry(apiError(err), backTo);
  };

  // Runs when the fourth digit is entered
  const submit = async (pin: string) => {
    if (step === "current") {
      setChecking(true);
      try {
        await verifyPinAPI({ pin }, authHeader());
      } catch (err) {
        handleFailure(err);
        return;
      } finally {
        setChecking(false);
      }
      if (mode === "unlock") {
        unlockApp();
        return;
      }
      setCurrentPin(pin);
    }

    if (step === "new") setFirstPin(pin);

    if (step === "confirm") {
      if (pin !== firstPin) {
        setAttempts(attempts + 1);
        retry("The two PINs did not match. Start again.", steps.indexOf("new"));
        return;
      }
      setChecking(true);
      try {
        const result = await setPinAPI({ pin, currentPin }, authHeader());
        saveUser(result.data.user);
        unlockApp();
        onDone?.(mode === "setup" ? "PIN created" : "PIN changed");
      } catch (err) {
        handleFailure(err, 0);
      } finally {
        setChecking(false);
      }
      return;
    }

    setError("");
    setEntered("");
    setStepIndex(stepIndex + 1);
  };

  const press = (digit: string) => {
    if (checking || entered.length >= PIN_LENGTH) return;
    const next = entered + digit;
    setEntered(next);
    setError("");
    if (next.length === PIN_LENGTH) submit(next);
  };

  const erase = () => {
    if (!checking) setEntered(entered.slice(0, -1));
  };

  // Typing on a real keyboard works too
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") erase();
      else if (e.key === "Escape") onCancel?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const keyClass =
    "flex h-16 w-16 items-center justify-center rounded-full border border-line bg-surface text-2xl font-medium text-fg transition-colors hover:bg-line/40";

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={HEADINGS[mode][step]}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="visible fixed inset-0 z-[35] flex overflow-y-auto bg-bg p-6 text-center"
    >
      {/* m-auto centers the pad, and lets it scroll instead of being cut off on short screens */}
      <div className="m-auto flex flex-col items-center">
      <p className="text-lg font-bold text-accent">Monetra</p>

      <motion.div
        key={step}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-4"
      >
        <h1 className="text-2xl font-semibold text-fg">{HEADINGS[mode][step]}</h1>
        <p className="mx-auto mt-2 max-w-xs break-words text-sm text-muted">
          {mode === "setup" && step === "new"
            ? `Hi ${userName}. Choose a ${PIN_LENGTH}-digit PIN. You will enter it every time you open Monetra.`
            : mode === "unlock"
              ? `Welcome back, ${userName}.`
              : `${PIN_LENGTH} digits.`}
        </p>
      </motion.div>

      {/* One dot per digit; it shakes after a wrong PIN */}
      <motion.div
        key={`${stepIndex}-${attempts}-${error}`}
        animate={error ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        aria-hidden="true"
        className="mt-6 flex gap-4"
      >
        {Array.from({ length: PIN_LENGTH }, (_, index) => (
          <motion.span
            key={index}
            animate={{ scale: index < entered.length ? 1.15 : 1 }}
            className={`h-3.5 w-3.5 rounded-full border-2 ${
              index < entered.length ? "border-accent bg-accent" : "border-line"
            }`}
          />
        ))}
      </motion.div>

      <p role="alert" className="mt-3 min-h-5 text-sm text-danger">
        {error}
      </p>
      <p aria-live="polite" className="sr-only">
        {entered.length} of {PIN_LENGTH} digits entered
      </p>

      <div className="mt-3 grid grid-cols-3 gap-4">
        {KEYS.map((digit) => (
          <MButton key={digit} type="button" onClick={() => press(digit)} className={keyClass}>
            {digit}
          </MButton>
        ))}
        <span />
        <MButton type="button" onClick={() => press("0")} className={keyClass}>
          0
        </MButton>
        <MButton
          type="button"
          onClick={erase}
          aria-label="Delete last digit"
          className="flex h-16 w-16 items-center justify-center rounded-full text-xl text-muted transition-colors hover:text-fg"
        >
          ⌫
        </MButton>
      </div>

      {mode === "change" ? (
        <MButton
          type="button"
          onClick={onCancel}
          className="mt-6 text-sm text-muted hover:text-fg hover:underline"
        >
          Cancel
        </MButton>
      ) : (
        <MButton
          type="button"
          onClick={() => onLogout()}
          className="mt-6 text-sm text-muted hover:text-fg hover:underline"
        >
          {mode === "unlock" ? "Forgot PIN? Log out and use my password" : "Log out"}
        </MButton>
      )}
      </div>
    </motion.div>
  );
}
