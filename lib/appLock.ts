import { useSyncExternalStore } from "react";

// The 4-digit PIN that guards the app on every device.
//
// The PIN itself lives in the database (hashed) and is checked by the backend:
// see setPinAPI / verifyPinAPI. This file only tracks, for the app that is open
// right now, whether the PIN was already entered. That is kept in memory, so
// every fresh open or reload of the app asks for the PIN again.

export const PIN_LENGTH = 4;

const CHANGE_EVENT = "app-lock-change";
const RESET_KEY = "resetPin";
const HIDDEN_AT_KEY = "hiddenAt";
const RELOCK_AFTER = 60 * 1000; // lock again after a minute in the background

let unlocked = false; // true once the PIN was entered in this open app
let changing = false; // true while the Change PIN screen is open

const emit = () => window.dispatchEvent(new Event(CHANGE_EVENT));

export const unlockApp = () => {
  unlocked = true;
  changing = false;
  emit();
};

export const lockApp = () => {
  unlocked = false;
  changing = false;
  emit();
};

export const startPinChange = () => {
  changing = true;
  emit();
};

export const cancelPinChange = () => {
  changing = false;
  emit();
};

// Forgot PIN: remembered until the next password login, which then asks the
// backend to remove the old PIN so a new one can be created.
export const requestPinReset = () => localStorage.setItem(RESET_KEY, "1");
export const wantsPinReset = () => localStorage.getItem(RESET_KEY) === "1";
export const clearPinReset = () => localStorage.removeItem(RESET_KEY);

// Call once while the app is open: locks again after the app sat in the background
export const watchForRelock = () => {
  const onVisibility = () => {
    if (document.visibilityState === "hidden") {
      sessionStorage.setItem(HIDDEN_AT_KEY, String(Date.now()));
      return;
    }
    const hiddenAt = Number(sessionStorage.getItem(HIDDEN_AT_KEY));
    sessionStorage.removeItem(HIDDEN_AT_KEY);
    if (hiddenAt && Date.now() - hiddenAt > RELOCK_AFTER) lockApp();
  };

  document.addEventListener("visibilitychange", onVisibility);
  return () => document.removeEventListener("visibilitychange", onVisibility);
};

const subscribe = (callback: () => void) => {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
};

export type AppLock = {
  unlocked: boolean; // the PIN was entered since the app was opened
  changing: boolean; // the Change PIN screen is open
};

export const useAppLock = (): AppLock => {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => `${unlocked ? 1 : 0}${changing ? 1 : 0}`,
    () => "00"
  );
  return { unlocked: snapshot[0] === "1", changing: snapshot[1] === "1" };
};
