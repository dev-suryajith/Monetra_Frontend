import { isAxiosError } from "axios";

export type Expense = {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  note: string;
};

export const CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Entertainment",
  "Health",
  "Other",
];

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export const formatMoney = (amount: number) => money.format(amount);

export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

// Message to show when an API call fails
export const apiError = (err: unknown) =>
  isAxiosError(err)
    ? err.response?.data?.message || "Cannot reach the server. Please try again."
    : "Something went wrong";

// ----- splits: spending shared between people -----

export type Spend = {
  _id: string;
  paymentId?: string; // shared by the spends of one payment
  member: string;
  title: string;
  amount: number;
  date: string;
};

export type Split = {
  _id: string;
  name: string;
  type?: string;
  members: string[];
  spends: Spend[];
};

// Kinds of split, each with a small icon
export const SPLIT_TYPES = [
  { label: "Trip", icon: "✈️" },
  { label: "Cafe hopping", icon: "☕" },
  { label: "Dining out", icon: "🍽️" },
  { label: "Party", icon: "🎉" },
  { label: "Movie night", icon: "🎬" },
  { label: "Shopping", icon: "🛍️" },
  { label: "Roommates", icon: "🏠" },
  { label: "Other", icon: "📌" },
];

export const splitTypeOf = (split: Split) =>
  SPLIT_TYPES.find((type) => type.label === split.type) || SPLIT_TYPES[SPLIT_TYPES.length - 1];

export const totalOf = (spends: Spend[]) => spends.reduce((total, spend) => total + spend.amount, 0);

// yyyy-mm-dd in local time, the format <input type="date"> uses
export const toDateInput = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
