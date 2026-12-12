"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { deleteExpenseAPI, getExpensesAPI, getSplitsAPI } from "@/services/allAPI";
import { authHeader, useUser } from "@/lib/session";
import {
  apiError,
  formatDate,
  formatMoney,
  splitTypeOf,
  toDateInput,
  totalOf,
  type Expense,
  type Split,
} from "@/lib/expenses";
import { dangerButton, primaryButton } from "@/lib/styles";
import { useAlerts } from "@/components/Alerts";
import ExpenseModal from "@/components/ExpenseModal";
import FadeIn, { listItem } from "@/components/FadeIn";
import MButton from "@/components/MButton";
import SplitDetail from "@/components/SplitDetail";

// A payment paid by several people is stored as several spends sharing a paymentId
const paymentCount = (split: Split) =>
  new Set(split.spends.map((spend) => spend.paymentId || spend._id)).size;

type Data = {
  expenses: Expense[];
  splits: Split[];
};

// One screen for all spending: your own expenses and the splits you share with others
export default function Payments() {
  const user = useUser();
  const alerts = useAlerts();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(""); // only for a failed load
  // The Add / Edit expense modal (null = closed)
  const [modal, setModal] = useState<{ expense: Expense | null; today: string } | null>(null);
  // The split being viewed (null = showing the lists)
  const [openSplit, setOpenSplit] = useState<{ id: string; today: string } | null>(null);

  const loadData = useCallback(
    () =>
      Promise.all([getExpensesAPI(authHeader()), getSplitsAPI(authHeader())])
        .then(([expenses, splits]) => {
          setError("");
          setData({ expenses: expenses.data.expenses, splits: splits.data.splits });
        })
        .catch((err) => setError(apiError(err))),
    []
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Next.js keeps this screen's state while you visit another page, so without
  // this it would come back still showing the split that was open. Leaving the
  // page closes the split and the modal, so you always return to the cards.
  useEffect(() => {
    return () => {
      setOpenSplit(null);
      setModal(null);
    };
  }, []);

  const closeModal = useCallback(() => setModal(null), []);

  const viewSplit = (id: string) => {
    setOpenSplit({ id, today: toDateInput(new Date()) });
    window.scrollTo({ top: 0 });
  };

  const handleSaved = async (message: string, newSplitId?: string) => {
    setModal(null);
    alerts.success(message);
    await loadData();
    if (newSplitId) viewSplit(newSplitId);
  };

  const handleDelete = async (expense: Expense) => {
    const confirmed = await alerts.confirm({
      title: `Delete "${expense.title}"?`,
      message: `${formatMoney(expense.amount)} · ${formatDate(expense.date)}. This cannot be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await deleteExpenseAPI(expense._id, authHeader());
      alerts.success("Expense deleted");
      await loadData();
    } catch (err) {
      alerts.error(apiError(err));
    }
  };

  const split = data?.splits.find((item) => item._id === openSplit?.id);

  if (split && openSplit) {
    return (
      <FadeIn key={split._id}>
        <SplitDetail
          split={split}
          today={openSplit.today}
          onBack={() => setOpenSplit(null)}
          onChanged={loadData}
        />
      </FadeIn>
    );
  }

  return (
    <FadeIn key="list">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-fg sm:text-3xl">Payment</h1>
          <p className="mt-1 text-sm text-muted">Your expenses and the splits you share.</p>
        </div>
        <MButton
          onClick={() => setModal({ expense: null, today: toDateInput(new Date()) })}
          className={`${primaryButton} w-full sm:w-auto`}
        >
          Add expense
        </MButton>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {!data && !error && <p className="mt-8 text-sm text-muted">Loading...</p>}

      {data && data.expenses.length === 0 && data.splits.length === 0 && (
        <FadeIn>
          <p className="mt-6 rounded-2xl border border-dashed border-line p-8 text-center text-sm text-muted">
            Nothing here yet. Add your first expense.
          </p>
        </FadeIn>
      )}

      {data && data.splits.length > 0 && (
        <section className="mt-8">
          <h2 className="font-semibold text-fg">Splits</h2>
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <AnimatePresence>
              {data.splits.map((item, index) => (
                <motion.li key={item._id} {...listItem(index)}>
                  <motion.button
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => viewSplit(item._id)}
                    className="w-full rounded-2xl border border-line bg-surface p-4 text-left transition-colors hover:border-accent"
                  >
                    <p className="text-sm text-muted">
                      {splitTypeOf(item).icon} {splitTypeOf(item).label}
                    </p>
                    <p className="mt-1 truncate font-semibold text-fg">{item.name}</p>
                    <p className="mt-1 truncate text-sm text-muted">{item.members.join(", ")}</p>
                    <div className="mt-3 flex items-end justify-between gap-3">
                      <p className="text-xl font-semibold text-fg">
                        {formatMoney(totalOf(item.spends))}
                      </p>
                      <p className="text-sm text-muted">
                        {paymentCount(item)} {paymentCount(item) === 1 ? "payment" : "payments"}
                      </p>
                    </div>
                  </motion.button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}

      {data && data.expenses.length > 0 && (
        <section className="mt-8">
          <h2 className="font-semibold text-fg">Expenses</h2>
          <ul className="mt-3 flex flex-col gap-3">
            <AnimatePresence>
              {data.expenses.map((expense, index) => (
                <motion.li
                  key={expense._id}
                  {...listItem(index)}
                  className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-fg">{expense.title}</p>
                      <p className="text-sm text-muted">
                        {expense.category} · {formatDate(expense.date)}
                      </p>
                      {expense.note && (
                        <p className="mt-1 break-words text-sm text-muted">{expense.note}</p>
                      )}
                    </div>
                    <p className="shrink-0 font-semibold text-fg">{formatMoney(expense.amount)}</p>
                  </div>

                  <div className="flex gap-2">
                    <MButton
                      onClick={() => setModal({ expense, today: toDateInput(new Date()) })}
                      className="h-9 flex-1 rounded-lg border border-line px-4 text-sm font-medium text-fg transition-colors hover:bg-bg sm:flex-none"
                    >
                      Edit
                    </MButton>
                    <MButton
                      onClick={() => handleDelete(expense)}
                      className={`${dangerButton} flex-1 sm:flex-none`}
                    >
                      Delete
                    </MButton>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}

      <AnimatePresence>
        {modal && (
          <ExpenseModal
            expense={modal.expense}
            today={modal.today}
            userName={user?.name ?? ""}
            onClose={closeModal}
            onSaved={handleSaved}
          />
        )}
      </AnimatePresence>
    </FadeIn>
  );
}
