"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { addSplitSpendAPI, deleteSplitAPI, deleteSplitSpendAPI } from "@/services/allAPI";
import { authHeader } from "@/lib/session";
import {
  apiError,
  formatDate,
  formatMoney,
  splitTypeOf,
  totalOf,
  type Split,
} from "@/lib/expenses";
import { dangerButton, inputClass, labelClass, primaryButton } from "@/lib/styles";
import { useAlerts } from "@/components/Alerts";
import MButton from "@/components/MButton";

type Props = {
  split: Split;
  today: string; // yyyy-mm-dd
  onBack: () => void;
  onChanged: () => Promise<unknown>; // reload the data
};

// One row of the table: a payment, and how much each person paid towards it
type Payment = {
  id: string;
  title: string;
  date: string;
  paid: Record<string, number>; // person -> amount
  total: number;
};

const cellInput =
  "h-10 w-full min-w-0 rounded-lg border border-line bg-bg px-2.5 text-sm text-fg outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20";
const th = "px-3 py-3 text-left text-xs font-medium text-muted";
const td = "px-3 py-3 text-sm";

// One split: a table of its payments, with a column for each person
export default function SplitDetail({ split, today, onBack, onChanged }: Props) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today);
  const [amounts, setAmounts] = useState<Record<string, string>>({}); // person -> typed amount
  const [saving, setSaving] = useState(false);
  const alerts = useAlerts();

  const total = totalOf(split.spends);
  const share = total / split.members.length;
  const type = splitTypeOf(split);

  // Spends with the same paymentId are one payment (one row)
  const payments: Payment[] = [];
  for (const spend of split.spends) {
    const id = spend.paymentId || spend._id;
    let payment = payments.find((item) => item.id === id);
    if (!payment) {
      payment = { id, title: spend.title, date: spend.date, paid: {}, total: 0 };
      payments.push(payment);
    }
    payment.paid[spend.member] = (payment.paid[spend.member] || 0) + spend.amount;
    payment.total += spend.amount;
  }
  payments.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const spentBy = (name: string) =>
    totalOf(split.spends.filter((spend) => spend.member === name));

  const newTotal = split.members.reduce((sum, name) => sum + (Number(amounts[name]) || 0), 0);

  const handleAdd = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const payers = split.members
      .filter((name) => amounts[name])
      .map((name) => ({ member: name, amount: amounts[name] }));
    if (payers.length === 0) {
      alerts.error("Enter the amount at least one person paid.");
      return;
    }

    setSaving(true);
    try {
      await addSplitSpendAPI(split._id, { title, date, payers }, authHeader());
      setTitle("");
      setAmounts({});
      alerts.success("Payment added");
      await onChanged();
    } catch (err) {
      alerts.error(apiError(err));
    }
    setSaving(false);
  };

  const handleDeletePayment = async (payment: Payment) => {
    const label = payment.title || "this payment";
    const confirmed = await alerts.confirm({
      title: `Delete "${label}"?`,
      message: `${formatMoney(payment.total)} · ${formatDate(payment.date)}. This removes everyone's part of the payment.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await deleteSplitSpendAPI(split._id, payment.id, authHeader());
      alerts.success("Payment deleted");
      await onChanged();
    } catch (err) {
      alerts.error(apiError(err));
    }
  };

  const handleDeleteSplit = async () => {
    const confirmed = await alerts.confirm({
      title: `Delete the split "${split.name}"?`,
      message: "All of its payments will be deleted too. This cannot be undone.",
      confirmLabel: "Delete split",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await deleteSplitAPI(split._id, authHeader());
      alerts.success("Split deleted");
      onBack();
      await onChanged();
    } catch (err) {
      alerts.error(apiError(err));
    }
  };

  return (
    <>
      <MButton onClick={onBack} className="text-sm font-medium text-accent hover:underline">
        ← Back to Payment
      </MButton>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted">
            {type.icon} {type.label}
          </p>
          <h1 className="mt-1 break-words text-2xl font-semibold text-fg sm:text-3xl">
            {split.name}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {formatMoney(total)} spent in total · {formatMoney(share)} each if shared equally
          </p>
        </div>
        <MButton onClick={handleDeleteSplit} className={dangerButton}>
          Delete split
        </MButton>
      </div>

      {/* How much each person spent */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {split.members.map((name, index) => {
          const spent = spentBy(name);
          const balance = spent - share;

          return (
            <motion.div
              key={name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.05, 0.3) }}
              className="rounded-2xl border border-line bg-surface p-4"
            >
              <p className="truncate text-sm text-muted">{name}</p>
              <p className="mt-1 truncate text-2xl font-semibold text-fg">{formatMoney(spent)}</p>
              <div className="mt-3 h-2 rounded-full bg-bg">
                <motion.div
                  className="h-2 rounded-full bg-accent"
                  initial={{ width: 0 }}
                  animate={{ width: `${total ? (spent / total) * 100 : 0}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
              </div>
              <p className="mt-2 text-sm text-muted">
                {Math.abs(balance) < 0.005
                  ? "All settled"
                  : balance > 0
                    ? `Gets back ${formatMoney(balance)}`
                    : `Owes ${formatMoney(-balance)}`}
              </p>
            </motion.div>
          );
        })}
      </div>

      <h2 className="mt-8 font-semibold text-fg">Payments</h2>
      <p className="mt-1 text-sm text-muted">
        If more than one person paid for the same thing, enter an amount for each of them.
      </p>

      {/* Phones and tablets: a table would need sideways scrolling, so each payment is a card */}
      <div className="mt-4 flex flex-col gap-3 lg:hidden">
        <form onSubmit={handleAdd} className="rounded-2xl border border-line bg-surface p-4">
          <h3 className="font-semibold text-fg">Add a payment</h3>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className={labelClass}>
              Paid for
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Hotel, dinner..."
                required
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Date
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={inputClass}
              />
            </label>
          </div>

          <p className="mt-4 text-sm font-medium text-fg">Paid by</p>
          <div className="mt-1.5 flex flex-col gap-2">
            {split.members.map((name) => (
              <label key={name} className="flex items-center gap-3">
                <span className="min-w-0 flex-1 truncate text-sm text-fg">{name}</span>
                <span className="w-32 shrink-0">
                  <input
                    type="number"
                    value={amounts[name] ?? ""}
                    onChange={(e) => setAmounts({ ...amounts, [name]: e.target.value })}
                    placeholder="0"
                    min="0.01"
                    step="0.01"
                    inputMode="decimal"
                    className={`${inputClass} text-right`}
                  />
                </span>
              </label>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-sm text-muted">
              Amount <span className="ml-1 font-semibold text-fg">{formatMoney(newTotal)}</span>
            </p>
            <MButton type="submit" disabled={saving} className={primaryButton}>
              {saving ? "Adding..." : "Add"}
            </MButton>
          </div>
        </form>

        {/* The payments made so far, as a compact table that fits a phone:
            the people who paid are stacked inside one cell instead of a column each */}
        <div className="rounded-2xl border border-line bg-surface">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className={`${th} w-[28%]`}>
                  Paid for
                </th>
                <th scope="col" className={th}>
                  Paid by
                </th>
                <th scope="col" className={`${th} w-[34%] text-right`}>
                  Amount
                </th>
                <th scope="col" className="w-10">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody>
              {payments.length === 0 && (
                <tr>
                  <td colSpan={4} className={`${td} py-6 text-center text-muted`}>
                    No payments yet. Add the first one above.
                  </td>
                </tr>
              )}

              {/* Newest first, so a payment you just added is at the top */}
              {/* A new row fades in, a deleted row fades out */}
              <AnimatePresence initial={false}>
                {[...payments].reverse().map((payment) => (
                  <motion.tr
                    key={payment.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="border-b border-line align-top last:border-b-0"
                  >
                  <td className={td}>
                    <p className="break-words font-medium text-fg">{payment.title || "—"}</p>
                    <p className="mt-0.5 text-xs text-muted">{formatDate(payment.date)}</p>
                  </td>
                  <td className={td}>
                    <ul className="flex flex-col gap-1">
                      {split.members
                        .filter((name) => payment.paid[name])
                        .map((name) => (
                          <li key={name}>
                            <span className="block truncate text-fg">{name}</span>
                            <span className="block text-xs text-muted">
                              {formatMoney(payment.paid[name])}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </td>
                  <td className={`${td} whitespace-nowrap pl-0 text-right font-semibold text-fg`}>
                    {formatMoney(payment.total)}
                  </td>
                  <td className="py-2 pr-2 text-right">
                    <MButton
                      type="button"
                      onClick={() => handleDeletePayment(payment)}
                      aria-label={`Delete ${payment.title || "payment"}`}
                      className="h-8 w-8 rounded-lg text-lg text-danger transition-colors hover:bg-danger-bg"
                    >
                      ×
                    </MButton>
                  </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>

            {payments.length > 0 && (
              <tfoot>
                <tr className="border-t border-line">
                  <th scope="row" colSpan={2} className={`${td} text-left font-semibold text-fg`}>
                    Total
                  </th>
                  <td className={`${td} whitespace-nowrap pl-0 text-right font-semibold text-fg`}>
                    {formatMoney(total)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Large screens: the table. The form wraps it so the last row can be submitted with Enter */}
      <form
        onSubmit={handleAdd}
        className="relative mt-4 hidden overflow-x-auto rounded-2xl border border-line bg-surface lg:block"
      >
        {/* Wide enough for every person's column; scrolls sideways on small screens */}
        <table
          className="w-full border-collapse"
          style={{ minWidth: `${28 + split.members.length * 7.5}rem` }}
        >
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className={`${th} min-w-40`}>
                Paid for
              </th>
              {split.members.map((name) => (
                <th key={name} scope="col" className={`${th} min-w-28 text-right`}>
                  <span className="block">Paid by</span>
                  <span className="block max-w-32 truncate text-sm font-semibold text-fg">
                    {name}
                  </span>
                </th>
              ))}
              <th scope="col" className={th}>
                Date
              </th>
              <th scope="col" className={`${th} text-right`}>
                Amount
              </th>
              <th scope="col" className={th}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>

          <tbody>
            {payments.length === 0 && (
              <tr className="border-b border-line">
                <td colSpan={split.members.length + 4} className={`${td} py-6 text-center text-muted`}>
                  No payments yet. Add the first one below.
                </td>
              </tr>
            )}

            <AnimatePresence initial={false}>
              {payments.map((payment) => (
                <motion.tr
                  key={payment.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="border-b border-line"
                >
                <td className={`${td} max-w-48 break-words font-medium text-fg`}>
                  {payment.title || "—"}
                </td>
                {split.members.map((name) => (
                  <td key={name} className={`${td} whitespace-nowrap text-right text-fg`}>
                    {payment.paid[name] ? (
                      formatMoney(payment.paid[name])
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                ))}
                <td className={`${td} whitespace-nowrap text-muted`}>{formatDate(payment.date)}</td>
                <td className={`${td} whitespace-nowrap text-right font-semibold text-fg`}>
                  {formatMoney(payment.total)}
                </td>
                <td className={`${td} text-right`}>
                  <MButton
                    type="button"
                    onClick={() => handleDeletePayment(payment)}
                    aria-label={`Delete ${payment.title || "payment"}`}
                    className={dangerButton}
                  >
                    Delete
                  </MButton>
                </td>
                </motion.tr>
              ))}
            </AnimatePresence>

            {/* The row for adding a new payment */}
            <tr className="border-b border-line bg-bg/60 align-middle">
              <td className="px-3 py-3">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Hotel, dinner..."
                  aria-label="Paid for"
                  required
                  className={cellInput}
                />
              </td>
              {split.members.map((name) => (
                <td key={name} className="px-3 py-3">
                  <input
                    type="number"
                    value={amounts[name] ?? ""}
                    onChange={(e) => setAmounts({ ...amounts, [name]: e.target.value })}
                    placeholder="0"
                    min="0.01"
                    step="0.01"
                    inputMode="decimal"
                    aria-label={`Amount paid by ${name}`}
                    className={`${cellInput} text-right`}
                  />
                </td>
              ))}
              <td className="px-3 py-3">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  aria-label="Date"
                  required
                  className={cellInput}
                />
              </td>
              <td className={`${td} whitespace-nowrap text-right font-semibold text-fg`}>
                {formatMoney(newTotal)}
              </td>
              <td className="px-3 py-3 text-right">
                <MButton type="submit" disabled={saving} className={`${primaryButton} h-10 px-4 text-sm`}>
                  {saving ? "Adding..." : "Add"}
                </MButton>
              </td>
            </tr>
          </tbody>

          <tfoot>
            <tr>
              <th scope="row" className={`${td} text-left font-semibold text-fg`}>
                Total
              </th>
              {split.members.map((name) => (
                <td key={name} className={`${td} whitespace-nowrap text-right font-semibold text-fg`}>
                  {formatMoney(spentBy(name))}
                </td>
              ))}
              <td />
              <td className={`${td} whitespace-nowrap text-right font-semibold text-fg`}>
                {formatMoney(total)}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </form>
    </>
  );
}
