"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { addExpenseAPI, addSplitAPI, updateExpenseAPI } from "@/services/allAPI";
import { authHeader } from "@/lib/session";
import { apiError, CATEGORIES, SPLIT_TYPES, toDateInput, type Expense } from "@/lib/expenses";
import { inputClass, labelClass, plainButton, primaryButton } from "@/lib/styles";
import MButton from "@/components/MButton";

type Props = {
  expense: Expense | null; // set when editing an existing expense
  today: string; // yyyy-mm-dd
  userName: string;
  onClose: () => void;
  onSaved: (message: string, newSplitId?: string) => void; // message for the success alert
};

export default function ExpenseModal({ expense, today, userName, onClose, onSaved }: Props) {
  // The normal fields
  const [title, setTitle] = useState(expense?.title ?? "");
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [category, setCategory] = useState(expense?.category ?? "Food");
  const [date, setDate] = useState(expense ? toDateInput(new Date(expense.date)) : today);
  const [note, setNote] = useState(expense?.note ?? "");

  // A split is a folder for shared spending: only its name, type and people are
  // asked here. The payments are added inside the split after it is created.
  const [isSplit, setIsSplit] = useState(false);
  const [splitName, setSplitName] = useState("");
  const [splitType, setSplitType] = useState("Trip");
  const [members, setMembers] = useState([userName, ""]);

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Close with Escape, and stop the page behind from scrolling
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const setMember = (index: number, value: string) =>
    setMembers(members.map((member, i) => (i === index ? value : member)));

  const removeMember = (index: number) => setMembers(members.filter((_, i) => i !== index));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      if (expense) {
        await updateExpenseAPI(expense._id, { title, amount, category, date, note }, authHeader());
        onSaved("Expense updated");
      } else if (isSplit) {
        const result = await addSplitAPI({ name: splitName, type: splitType, members }, authHeader());
        onSaved("Split created", result.data.split._id);
      } else {
        await addExpenseAPI({ title, amount, category, date, note }, authHeader());
        onSaved("Expense added");
      }
    } catch (err) {
      setError(apiError(err));
      setSaving(false);
    }
  };

  const heading = expense ? "Edit expense" : isSplit ? "New split" : "Add expense";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onClick={onClose}
    >
      {/* Slides up from the bottom */}
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: "spring", stiffness: 350, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-fg">{heading}</h2>
          <MButton
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-muted transition-colors hover:bg-bg hover:text-fg"
          >
            ×
          </MButton>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          {/* The toggle: only when adding, not when editing */}
          {!expense && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
              <div>
                <p id="split-toggle-label" className="text-sm font-medium text-fg">
                  Split with others
                </p>
                <p className="text-sm text-muted">
                  Make a folder for a trip or outing, then add its payments inside.
                </p>
              </div>
              <MButton
                type="button"
                role="switch"
                aria-checked={isSplit}
                aria-labelledby="split-toggle-label"
                onClick={() => setIsSplit(!isSplit)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  isSplit ? "bg-accent" : "bg-line"
                }`}
              >
                <motion.span
                  animate={{ x: isSplit ? 20 : 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="absolute left-1 top-1 h-5 w-5 rounded-full bg-surface shadow"
                />
              </MButton>
            </div>
          )}

          {/* An ordinary expense */}
          {!isSplit && (
            <motion.div
              key="expense-fields"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-4"
            >
              <label className={labelClass}>
                Title
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Groceries"
                  required
                  autoFocus
                  className={inputClass}
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className={labelClass}>
                  Amount (₹)
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    min="0.01"
                    step="0.01"
                    inputMode="decimal"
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

              <label className={labelClass}>
                Category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className={labelClass}>
                Note (optional)
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className={inputClass}
                />
              </label>
            </motion.div>
          )}

          {isSplit && (
            <motion.div
              key="split-fields"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-4"
            >
              <label className={labelClass}>
                Split name
                <input
                  type="text"
                  value={splitName}
                  onChange={(e) => setSplitName(e.target.value)}
                  placeholder="Goa trip"
                  required
                  className={inputClass}
                />
              </label>

              <div>
                <p className="text-sm font-medium text-fg">Type</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {SPLIT_TYPES.map((type) => (
                    <MButton
                      key={type.label}
                      type="button"
                      onClick={() => setSplitType(type.label)}
                      aria-pressed={splitType === type.label}
                      className={`h-9 rounded-full border px-3 text-sm font-medium transition-colors ${
                        splitType === type.label
                          ? "border-primary bg-primary text-primary-fg"
                          : "border-line text-fg hover:bg-bg"
                      }`}
                    >
                      {type.icon} {type.label}
                    </MButton>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-fg">People</p>
                <div className="mt-1.5 flex flex-col gap-2">
                  {members.map((member, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={member}
                        onChange={(e) => setMember(index, e.target.value)}
                        placeholder={`Person ${index + 1}`}
                        aria-label={`Person ${index + 1}`}
                        required
                        className={inputClass}
                      />
                      {members.length > 2 && (
                        <MButton
                          type="button"
                          onClick={() => removeMember(index)}
                          aria-label={`Remove person ${index + 1}`}
                          className="h-11 w-11 shrink-0 rounded-lg border border-line text-xl text-danger transition-colors hover:bg-danger-bg"
                        >
                          ×
                        </MButton>
                      )}
                    </div>
                  ))}
                </div>
                <MButton
                  type="button"
                  onClick={() => setMembers([...members, ""])}
                  className="mt-2 text-sm font-medium text-accent hover:underline"
                >
                  + Add another person
                </MButton>
              </div>

              <p className="text-sm text-muted">
                The name and people cannot be changed after the split is created.
              </p>
            </motion.div>
          )}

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

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <MButton type="button" onClick={onClose} className={plainButton}>
              Cancel
            </MButton>
            <MButton type="submit" disabled={saving} className={primaryButton}>
              {saving ? "Saving..." : expense ? "Save changes" : isSplit ? "Create split" : "Add expense"}
            </MButton>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
