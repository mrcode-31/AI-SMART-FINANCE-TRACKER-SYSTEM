import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import axiosInstance from "../api/axiosInstance.js";
import { toast } from "react-toastify";

// ── Constants ──────────────────────────────────────────────────────────────────
const EXPENSE_CATEGORIES = [
  "Food & Dining", "Transportation", "Housing", "Entertainment", "Healthcare",
  "Shopping", "Education", "Bills & Utilities", "Travel", "Personal Care",
  "Subscriptions", "Insurance", "Savings", "Other",
];

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// ── Helpers ────────────────────────────────────────────────────────────────────
const fmt = (value, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value ?? 0);

const getProgressColor = (percentage) => {
  if (percentage >= 100) return "#ef4444";
  if (percentage >= 80)  return "#f59e0b";
  return "#10b981";
};

const getProgressFillClass = (percentage) => {
  if (percentage >= 100) return "progress-fill-red";
  if (percentage >= 80)  return "progress-fill-yellow";
  return "progress-fill-green";
};

// ── Budget Form Modal ──────────────────────────────────────────────────────────
const BudgetModal = ({ isOpen, onClose, onSave, editData, currency }) => {
  const now = new Date();
  const [form, setForm] = useState({
    category: "",
    amount: "",
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    alertThreshold: 80,
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editData) {
        setForm({
          category: editData.category || "",
          amount: String(editData.amount ?? ""),
          month: editData.month ?? now.getMonth() + 1,
          year: editData.year ?? now.getFullYear(),
          alertThreshold: editData.alertThreshold ?? 80,
          notes: editData.notes || "",
        });
      } else {
        setForm({
          category: "",
          amount: "",
          month: now.getMonth() + 1,
          year: now.getFullYear(),
          alertThreshold: 80,
          notes: "",
        });
      }
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editData]);

  const validate = () => {
    const errs = {};
    if (!form.category.trim()) errs.category = "Category is required.";
    if (!form.amount || isNaN(form.amount) || parseFloat(form.amount) < 1)
      errs.amount = "Amount must be at least 1.";
    if (!form.month || form.month < 1 || form.month > 12)
      errs.month = "Select a valid month.";
    if (!form.year || form.year < 2000)
      errs.year = "Enter a valid year.";
    if (form.alertThreshold < 1 || form.alertThreshold > 100)
      errs.alertThreshold = "Threshold must be between 1 and 100.";
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setSaving(true);
    try {
      const payload = {
        category: form.category.trim(),
        amount: parseFloat(form.amount),
        month: parseInt(form.month),
        year: parseInt(form.year),
        alertThreshold: parseInt(form.alertThreshold),
        notes: form.notes.trim(),
      };

      let res;
      if (editData) {
        res = await axiosInstance.put(`/budget/${editData._id}`, payload);
      } else {
        res = await axiosInstance.post("/budget", payload);
      }

      if (res.data.success) {
        toast.success(editData ? "Budget updated!" : "Budget created!");
        onSave();
        onClose();
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to save budget.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const yearOptions = [];
  const currentYear = new Date().getFullYear();
  for (let y = currentYear - 1; y <= currentYear + 2; y++) yearOptions.push(y);

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" style={{ maxWidth: "480px" }}>
        {/* Header */}
        <div
          style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "1.25rem 1.5rem", borderBottom: "1px solid #e5e7eb",
          }}
        >
          <h2 style={{ fontSize: "1.0625rem", fontWeight: 700, color: "#111827", margin: 0 }}>
            {editData ? "Edit Budget" : "Create Budget"}
          </h2>
          <button
            onClick={onClose}
            style={{
              width: "2rem", height: "2rem", borderRadius: "50%",
              background: "#f3f4f6", border: "none", cursor: "pointer",
              fontSize: "1rem", display: "flex", alignItems: "center", justifyContent: "center",
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: "1.5rem" }}>
          {/* Category */}
          <div style={{ marginBottom: "1rem" }}>
            <label className="label" htmlFor="category">
              Expense Category
            </label>
            <select
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className={`input${errors.category ? " input-error" : ""}`}
              style={{ cursor: "pointer" }}
              disabled={!!editData}
            >
              <option value="">Select a category</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {errors.category && <p className="error-text">{errors.category}</p>}
            {editData && (
              <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: "0.25rem 0 0" }}>
                Category cannot be changed — delete and recreate to change category.
              </p>
            )}
          </div>

          {/* Amount */}
          <div style={{ marginBottom: "1rem" }}>
            <label className="label" htmlFor="amount">
              Monthly Budget Limit ({currency})
            </label>
            <input
              id="amount"
              name="amount"
              type="number"
              step="1"
              min="1"
              value={form.amount}
              onChange={handleChange}
              placeholder="e.g. 500"
              className={`input${errors.amount ? " input-error" : ""}`}
            />
            {errors.amount && <p className="error-text">{errors.amount}</p>}
          </div>

          {/* Month + Year */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
            <div>
              <label className="label" htmlFor="month">Month</label>
              <select
                id="month"
                name="month"
                value={form.month}
                onChange={handleChange}
                className={`input${errors.month ? " input-error" : ""}`}
                style={{ cursor: "pointer" }}
                disabled={!!editData}
              >
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </select>
              {errors.month && <p className="error-text">{errors.month}</p>}
            </div>
            <div>
              <label className="label" htmlFor="year">Year</label>
              <select
                id="year"
                name="year"
                value={form.year}
                onChange={handleChange}
                className={`input${errors.year ? " input-error" : ""}`}
                style={{ cursor: "pointer" }}
                disabled={!!editData}
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              {errors.year && <p className="error-text">{errors.year}</p>}
            </div>
          </div>

          {/* Alert Threshold */}
          <div style={{ marginBottom: "1rem" }}>
            <label className="label" htmlFor="alertThreshold">
              Alert Threshold ({form.alertThreshold}%)
              <span style={{ fontWeight: 400, color: "#9ca3af", marginLeft: "0.5rem" }}>
                — email alert when spending reaches this %
              </span>
            </label>
            <input
              id="alertThreshold"
              name="alertThreshold"
              type="range"
              min="10"
              max="100"
              step="5"
              value={form.alertThreshold}
              onChange={handleChange}
              style={{ width: "100%", accentColor: "#4f46e5", cursor: "pointer" }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.25rem" }}>
              <span style={{ fontSize: "0.6875rem", color: "#9ca3af" }}>10%</span>
              <span
                style={{
                  fontSize: "0.75rem", fontWeight: 700,
                  color: form.alertThreshold >= 90 ? "#ef4444" : form.alertThreshold >= 70 ? "#f59e0b" : "#10b981",
                }}
              >
                {form.alertThreshold}%
              </span>
              <span style={{ fontSize: "0.6875rem", color: "#9ca3af" }}>100%</span>
            </div>
            {errors.alertThreshold && <p className="error-text">{errors.alertThreshold}</p>}
          </div>

          {/* Notes */}
          <div style={{ marginBottom: "1.5rem" }}>
            <label className="label" htmlFor="notes">
              Notes <span style={{ fontWeight: 400, color: "#9ca3af" }}>(optional)</span>
            </label>
            <input
              id="notes"
              name="notes"
              type="text"
              value={form.notes}
              onChange={handleChange}
              placeholder="e.g. Includes subscriptions and takeout"
              className="input"
              maxLength={200}
            />
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
            <button type="button" onClick={onClose} className="btn btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving} style={{ minWidth: "130px" }}>
              {saving ? (
                <><span className="spinner" /> Saving…</>
              ) : editData ? "Save Changes" : "Create Budget"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── Delete Confirm Modal ───────────────────────────────────────────────────────
const DeleteModal = ({ isOpen, onClose, onConfirm, budget, currency, deleting }) => {
  if (!isOpen || !budget) return null;
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" style={{ maxWidth: "400px" }}>
        <div style={{ padding: "2rem", textAlign: "center" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🗑️</div>
          <h2 style={{ fontSize: "1.125rem", fontWeight: 700, color: "#111827", margin: "0 0 0.5rem" }}>
            Delete Budget?
          </h2>
          <p style={{ fontSize: "0.875rem", color: "#6b7280", margin: "0 0 1rem" }}>
            This will remove your{" "}
            <strong>{budget.category}</strong> budget of{" "}
            <strong>{fmt(budget.amount, currency)}</strong> for{" "}
            <strong>{MONTHS[(budget.month ?? 1) - 1]} {budget.year}</strong>.
          </p>
          <p style={{ fontSize: "0.8125rem", color: "#ef4444", margin: "0 0 1.5rem" }}>
            This action cannot be undone.
          </p>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button onClick={onClose} className="btn btn-secondary" style={{ flex: 1 }} disabled={deleting}>
              Cancel
            </button>
            <button onClick={onConfirm} className="btn btn-danger" style={{ flex: 1 }} disabled={deleting}>
              {deleting ? <><span className="spinner" /> Deleting…</> : "Delete"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Budget Card ────────────────────────────────────────────────────────────────
const BudgetCard = ({ budget, currency, onEdit, onDelete }) => {
  const pct = Math.min(budget.percentage ?? 0, 100);
  const color = getProgressColor(budget.percentage ?? 0);
  const fillClass = getProgressFillClass(budget.percentage ?? 0);
  const isOver = budget.isOverBudget;

  return (
    <div
      className="card"
      style={{
        borderTop: `3px solid ${color}`,
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
        transition: "box-shadow 0.15s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.1)")}
      onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.08)")}
    >
      {/* Header row */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.75rem" }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <h3
              style={{
                fontSize: "0.9375rem", fontWeight: 700, color: "#111827", margin: 0,
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              }}
            >
              {budget.category}
            </h3>
            {isOver && (
              <span className="badge badge-expense" style={{ flexShrink: 0 }}>
                Over Budget
              </span>
            )}
            {!isOver && budget.percentage >= budget.alertThreshold && (
              <span className="badge badge-warning" style={{ flexShrink: 0 }}>
                Near Limit
              </span>
            )}
          </div>
          <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: "0.25rem 0 0" }}>
            {MONTHS[(budget.month ?? 1) - 1]} {budget.year}
          </p>
        </div>

        {/* Action buttons */}
        <div style={{ display: "flex", gap: "0.375rem", flexShrink: 0 }}>
          <button
            onClick={() => onEdit(budget)}
            className="btn btn-icon btn-outline btn-sm"
            title="Edit budget"
            style={{ padding: "0.375rem", fontSize: "0.875rem" }}
          >
            ✏️
          </button>
          <button
            onClick={() => onDelete(budget)}
            title="Delete budget"
            style={{
              padding: "0.375rem", fontSize: "0.875rem",
              background: "#fee2e2", color: "#dc2626",
              borderRadius: "0.375rem", border: "none", cursor: "pointer",
            }}
          >
            🗑️
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.375rem" }}>
          <span style={{ fontSize: "0.75rem", color: "#6b7280", fontWeight: 500 }}>
            {fmt(budget.spent ?? 0, currency)} spent
          </span>
          <span style={{ fontSize: "0.75rem", fontWeight: 700, color }}>
            {(budget.percentage ?? 0).toFixed(1)}%
          </span>
        </div>
        <div className="progress-bar">
          <div
            className={`progress-fill ${fillClass}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.375rem" }}>
          <span style={{ fontSize: "0.6875rem", color: "#9ca3af" }}>
            {fmt(budget.remaining ?? budget.amount, currency)} remaining
          </span>
          <span style={{ fontSize: "0.6875rem", color: "#9ca3af" }}>
            Budget: {fmt(budget.amount, currency)}
          </span>
        </div>
      </div>

      {/* Over budget warning */}
      {isOver && (
        <div
          style={{
            background: "#fef2f2", border: "1px solid #fecaca",
            borderRadius: "0.5rem", padding: "0.625rem 0.875rem",
            display: "flex", alignItems: "center", gap: "0.5rem",
          }}
        >
          <span style={{ fontSize: "0.875rem", flexShrink: 0 }}>⚠️</span>
          <p style={{ fontSize: "0.75rem", color: "#dc2626", margin: 0, fontWeight: 500 }}>
            Overspent by {fmt((budget.spent ?? 0) - budget.amount, currency)}
          </p>
        </div>
      )}

      {/* Alert threshold info */}
      {!isOver && (
        <p style={{ fontSize: "0.6875rem", color: "#9ca3af", margin: 0 }}>
          🔔 Alert at {budget.alertThreshold}%
          {budget.alertSent ? " · Alert sent ✓" : ""}
        </p>
      )}

      {/* Notes */}
      {budget.notes && (
        <p
          style={{
            fontSize: "0.75rem", color: "#6b7280", margin: 0,
            padding: "0.5rem 0.75rem", background: "#f9fafb",
            borderRadius: "0.375rem", fontStyle: "italic",
          }}
        >
          {budget.notes}
        </p>
      )}
    </div>
  );
};

// ── Main Budget Page ───────────────────────────────────────────────────────────
const Budget = () => {
  const { user } = useAuth();
  const currency = user?.currency || "USD";

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [unbudgeted, setUnbudgeted] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, budget: null });
  const [deleting, setDeleting] = useState(false);

  // ── Fetch budgets ────────────────────────────────────────────────────────────
  const fetchBudgets = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [budgetRes, unbudgetedRes] = await Promise.all([
        axiosInstance.get(`/budget?month=${selectedMonth}&year=${selectedYear}`),
        axiosInstance.get(`/budget/unbudgeted?month=${selectedMonth}&year=${selectedYear}`),
      ]);

      if (budgetRes.data.success) {
        setBudgets(budgetRes.data.data.budgets || []);
        setSummary(budgetRes.data.data.summary || null);
      }
      if (unbudgetedRes.data.success) {
        setUnbudgeted(unbudgetedRes.data.data.unbudgeted || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load budgets.");
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const openAdd = () => { setEditData(null); setModalOpen(true); };
  const openEdit = (b) => { setEditData(b); setModalOpen(true); };

  const handleDelete = async () => {
    if (!deleteModal.budget) return;
    setDeleting(true);
    try {
      await axiosInstance.delete(`/budget/${deleteModal.budget._id}`);
      toast.success("Budget deleted.");
      setDeleteModal({ open: false, budget: null });
      fetchBudgets();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete budget.");
    } finally {
      setDeleting(false);
    }
  };

  // Month navigation
  const goToPrevMonth = () => {
    if (selectedMonth === 1) { setSelectedMonth(12); setSelectedYear((y) => y - 1); }
    else setSelectedMonth((m) => m - 1);
  };
  const goToNextMonth = () => {
    if (selectedMonth === 12) { setSelectedMonth(1); setSelectedYear((y) => y + 1); }
    else setSelectedMonth((m) => m + 1);
  };

  const isCurrentMonth =
    selectedMonth === now.getMonth() + 1 && selectedYear === now.getFullYear();

  // Sort budgets: over-budget first, then near-limit, then on-track
  const sortedBudgets = [...budgets].sort((a, b) => {
    const scoreA = a.isOverBudget ? 2 : a.percentage >= a.alertThreshold ? 1 : 0;
    const scoreB = b.isOverBudget ? 2 : b.percentage >= b.alertThreshold ? 1 : 0;
    return scoreB - scoreA;
  });

  const overCount  = budgets.filter((b) => b.isOverBudget).length;
  const nearCount  = budgets.filter((b) => !b.isOverBudget && b.percentage >= b.alertThreshold).length;
  const okCount    = budgets.filter((b) => !b.isOverBudget && b.percentage < b.alertThreshold).length;

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
        {/* ── Page header ──────────────────────────────────────────── */}
        <div
          style={{
            display: "flex", alignItems: "center",
            justifyContent: "space-between", gap: "1rem", flexWrap: "wrap",
          }}
        >
          {/* Month navigator */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <button
              onClick={goToPrevMonth}
              className="btn btn-outline btn-sm"
              style={{ padding: "0.375rem 0.75rem" }}
              title="Previous month"
            >
              ‹
            </button>
            <div style={{ textAlign: "center", minWidth: "140px" }}>
              <p style={{ fontSize: "1.0625rem", fontWeight: 700, color: "#111827", margin: 0 }}>
                {MONTHS[selectedMonth - 1]} {selectedYear}
              </p>
              {isCurrentMonth && (
                <p style={{ fontSize: "0.6875rem", color: "#4f46e5", fontWeight: 600, margin: 0 }}>
                  Current month
                </p>
              )}
            </div>
            <button
              onClick={goToNextMonth}
              className="btn btn-outline btn-sm"
              style={{ padding: "0.375rem 0.75rem" }}
              title="Next month"
            >
              ›
            </button>
          </div>

          <button onClick={openAdd} className="btn btn-primary">
            + Add Budget
          </button>
        </div>

        {/* ── Summary bar ──────────────────────────────────────────── */}
        {!loading && summary && budgets.length > 0 && (
          <div
            style={{
              background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
              borderRadius: "1rem",
              padding: "1.5rem 2rem",
              color: "#ffffff",
              display: "flex",
              gap: "2rem",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <p style={{ fontSize: "0.75rem", opacity: 0.75, margin: "0 0 0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Total Budget
              </p>
              <p style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0 }}>
                {fmt(summary.totalBudgeted, currency)}
              </p>
            </div>
            <div>
              <p style={{ fontSize: "0.75rem", opacity: 0.75, margin: "0 0 0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Total Spent
              </p>
              <p style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0, color: "#fca5a5" }}>
                {fmt(summary.totalSpent, currency)}
              </p>
            </div>
            <div>
              <p style={{ fontSize: "0.75rem", opacity: 0.75, margin: "0 0 0.25rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Remaining
              </p>
              <p style={{ fontSize: "1.75rem", fontWeight: 800, margin: 0, color: "#a7f3d0" }}>
                {fmt(summary.totalRemaining, currency)}
              </p>
            </div>
            <div style={{ minWidth: "200px", flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                <span style={{ fontSize: "0.75rem", opacity: 0.75 }}>Overall usage</span>
                <span style={{ fontSize: "0.875rem", fontWeight: 700 }}>
                  {summary.overallPercentage}%
                </span>
              </div>
              <div
                style={{
                  height: "10px", background: "rgba(255,255,255,0.2)",
                  borderRadius: "9999px", overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${summary.overallPercentage}%`,
                    background: summary.overallPercentage >= 90 ? "#fca5a5" : summary.overallPercentage >= 70 ? "#fde68a" : "#a7f3d0",
                    borderRadius: "9999px",
                    transition: "width 0.4s ease",
                  }}
                />
              </div>
              <div style={{ display: "flex", gap: "1rem", marginTop: "0.75rem", flexWrap: "wrap" }}>
                {overCount > 0 && (
                  <span style={{ fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#fca5a5", display: "inline-block" }} />
                    {overCount} over budget
                  </span>
                )}
                {nearCount > 0 && (
                  <span style={{ fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#fde68a", display: "inline-block" }} />
                    {nearCount} near limit
                  </span>
                )}
                {okCount > 0 && (
                  <span style={{ fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.3rem" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#a7f3d0", display: "inline-block" }} />
                    {okCount} on track
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Error state ───────────────────────────────────────────── */}
        {error && (
          <div
            style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", padding: "3rem", gap: "1rem", textAlign: "center",
              background: "#fff", borderRadius: "0.875rem", border: "1px solid #e5e7eb",
            }}
          >
            <span style={{ fontSize: "2.5rem" }}>⚠️</span>
            <p style={{ fontSize: "0.9375rem", fontWeight: 600, color: "#111827", margin: 0 }}>{error}</p>
            <button className="btn btn-primary btn-sm" onClick={fetchBudgets}>Retry</button>
          </div>
        )}

        {/* ── Budget cards grid ─────────────────────────────────────── */}
        {!error && (
          <>
            {loading ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: "1.25rem",
                }}
              >
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <div style={{ flex: 1 }}>
                        <div className="skeleton" style={{ height: "1rem", width: "60%", marginBottom: "0.5rem" }} />
                        <div className="skeleton" style={{ height: "0.75rem", width: "40%" }} />
                      </div>
                      <div style={{ display: "flex", gap: "0.375rem" }}>
                        <div className="skeleton" style={{ width: "2rem", height: "2rem", borderRadius: "0.375rem" }} />
                        <div className="skeleton" style={{ width: "2rem", height: "2rem", borderRadius: "0.375rem" }} />
                      </div>
                    </div>
                    <div>
                      <div className="skeleton" style={{ height: "0.625rem", width: "100%", borderRadius: "9999px", marginBottom: "0.5rem" }} />
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <div className="skeleton" style={{ height: "0.625rem", width: "40%" }} />
                        <div className="skeleton" style={{ height: "0.625rem", width: "35%" }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : sortedBudgets.length === 0 ? (
              <div className="card">
                <div className="empty-state">
                  <div className="empty-state-icon">🎯</div>
                  <p className="empty-state-title">No budgets set for {MONTHS[selectedMonth - 1]} {selectedYear}</p>
                  <p className="empty-state-text">
                    Create spending limits to track your finances and receive alerts when you&apos;re close to the limit.
                  </p>
                  <button onClick={openAdd} className="btn btn-primary btn-sm" style={{ marginTop: "1rem" }}>
                    + Create your first budget
                  </button>
                </div>
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                  gap: "1.25rem",
                }}
              >
                {sortedBudgets.map((b) => (
                  <BudgetCard
                    key={b._id}
                    budget={b}
                    currency={currency}
                    onEdit={openEdit}
                    onDelete={(budget) => setDeleteModal({ open: true, budget })}
                  />
                ))}
              </div>
            )}

            {/* ── Unbudgeted categories ─────────────────────────────── */}
            {!loading && unbudgeted.length > 0 && (
              <div className="card" style={{ borderTop: "3px solid #f59e0b" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
                  <div
                    style={{
                      width: "2.25rem", height: "2.25rem", borderRadius: "0.5rem",
                      background: "#fef3c7", display: "flex", alignItems: "center",
                      justifyContent: "center", fontSize: "1.125rem", flexShrink: 0,
                    }}
                  >
                    💡
                  </div>
                  <div>
                    <h3 style={{ fontSize: "0.9375rem", fontWeight: 700, color: "#111827", margin: "0 0 0.125rem" }}>
                      Unbudgeted Categories
                    </h3>
                    <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
                      You have spending in these categories without a budget set
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                    gap: "0.75rem",
                  }}
                >
                  {unbudgeted.map((cat) => (
                    <div
                      key={cat.category}
                      style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        padding: "0.75rem 1rem", borderRadius: "0.625rem",
                        background: "#fffbeb", border: "1px solid #fde68a", gap: "0.75rem",
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: "0.8125rem", fontWeight: 600, color: "#111827", margin: "0 0 0.125rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {cat.category}
                        </p>
                        <p style={{ fontSize: "0.6875rem", color: "#9ca3af", margin: 0 }}>
                          {cat.count} transaction{cat.count !== 1 ? "s" : ""}
                        </p>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <p style={{ fontSize: "0.875rem", fontWeight: 700, color: "#b45309", margin: "0 0 0.25rem" }}>
                          {fmt(cat.spent, currency)}
                        </p>
                        <button
                          onClick={() => {
                            setEditData(null);
                            setModalOpen(true);
                            // Pre-fill category via a small trick
                            setTimeout(() => {
                              const catSelect = document.getElementById("category");
                              if (catSelect) {
                                catSelect.value = cat.category;
                                catSelect.dispatchEvent(new Event("change", { bubbles: true }));
                              }
                            }, 100);
                          }}
                          style={{
                            fontSize: "0.6875rem", fontWeight: 600, color: "#d97706",
                            background: "none", border: "none", cursor: "pointer", padding: 0,
                            textDecoration: "underline",
                          }}
                        >
                          Set budget →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Modals ─────────────────────────────────────────────────── */}
      <BudgetModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={fetchBudgets}
        editData={editData}
        currency={currency}
      />

      <DeleteModal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, budget: null })}
        onConfirm={handleDelete}
        budget={deleteModal.budget}
        currency={currency}
        deleting={deleting}
      />
    </>
  );
};

export default Budget;
