import { useMemo, useSyncExternalStore } from "react";
import { lockApp } from "@/lib/appLock";

// The logged-in user and token are kept in localStorage under these keys
const TOKEN_KEY = "token";
const USER_KEY = "user";
const CHANGE_EVENT = "session-change";

export type User = {
  id: string;
  name: string;
  email: string;
  hasPin?: boolean; // the account has a PIN saved in the database
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);

// Header for APIs that need a logged-in user
export const authHeader = () => ({ Authorization: `Bearer ${getToken()}` });

export const saveUser = (user: User) => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

export const saveSession = (token: string, user: User) => {
  localStorage.setItem(TOKEN_KEY, token);
  saveUser(user);
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  lockApp();
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

const subscribe = (callback: () => void) => {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
};

// Returns the stored user (null until loaded or when logged out) and re-renders when it changes
export const useUser = (): User | null => {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(USER_KEY),
    () => null
  );

  return useMemo(() => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }, [raw]);
};
