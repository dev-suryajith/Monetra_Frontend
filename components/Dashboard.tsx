"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { getExpensesAPI } from "@/services/allAPI";
import { authHeader, useUser } from "@/lib/session";
import { apiError, formatDate, formatMoney, type Expense } from "@/lib/expenses";
import FadeIn from "@/components/FadeIn";

type Loaded = {
  expenses: Expense[];
  loadedAt: number;
};

export default function Dashboard() {
  const user = useUser();
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getExpensesAPI(authHeader())
      .then((result) => setData({ expenses: result.data.expenses, loadedAt: Date.now() }))
      .catch((err) => setError(apiError(err)));
  }, []);

  const expenses = data?.expenses ?? [];
  const now = new Date(data?.loadedAt ?? 0);

  const thisMonth = expenses.filter((expense) => {
    const date = new Date(expense.date);
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  });

  const sum = (list: Expense[]) => list.reduce((total, expense) => total + expense.amount, 0);
  const monthTotal = sum(thisMonth);

  // This month's spending per category, biggest first
  const byCategory = Object.entries(
    thisMonth.reduce<Record<string, number>>((totals, expense) => {
      totals[expense.category] = (totals[expense.category] || 0) + expense.amount;
      return totals;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  const stats = [
    { label: "Spent this month", value: formatMoney(monthTotal) },
    { label: "Spent in total", value: formatMoney(sum(expenses)) },
    { label: "Expenses", value: String(expenses.length) },
  ];

  return (
    <FadeIn>
      <h1 className="text-2xl font-semibold text-fg sm:text-3xl">Hi, {user?.name}</h1>
      <p className="mt-1 text-sm text-muted">Here is where your money went.</p>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {!data && !error && <p className="mt-8 text-sm text-muted">Loading...</p>}

      {data && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.07 }}
                whileHover={{ y: -3 }}
                className="rounded-2xl border border-line bg-surface p-4"
              >
                <p className="text-sm text-muted">{stat.label}</p>
                <p className="mt-1 truncate text-2xl font-semibold text-fg">{stat.value}</p>
              </motion.div>
            ))}
          </div>

          <FadeIn delay={0.2} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
              <h2 className="font-semibold text-fg">This month by category</h2>
              {byCategory.length === 0 ? (
                <p className="mt-3 text-sm text-muted">No expenses this month.</p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3">
                  {byCategory.map(([category, amount]) => (
                    <li key={category}>
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-fg">{category}</span>
                        <span className="text-muted">{formatMoney(amount)}</span>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-bg">
                        <motion.div
                          className="h-2 rounded-full bg-accent"
                          initial={{ width: 0 }}
                          animate={{ width: `${(amount / monthTotal) * 100}%` }}
                          transition={{ duration: 0.6, ease: "easeOut", delay: 0.3 }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold text-fg">Recent expenses</h2>
                <Link href="/payments" className="text-sm font-medium text-accent hover:underline">
                  View all
                </Link>
              </div>
              {expenses.length === 0 ? (
                <p className="mt-3 text-sm text-muted">
                  Nothing yet. Add your first expense from the Payment screen.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-line">
                  {expenses.slice(0, 5).map((expense) => (
                    <li key={expense._id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-fg">{expense.title}</p>
                        <p className="text-xs text-muted">
                          {expense.category} · {formatDate(expense.date)}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-fg">
                        {formatMoney(expense.amount)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </FadeIn>
        </>
      )}
    </FadeIn>
  );
}
