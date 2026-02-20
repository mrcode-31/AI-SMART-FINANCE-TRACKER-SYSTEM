import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import axiosInstance from "../api/axiosInstance.js";
import { toast } from "react-toastify";

// ── Constants ──────────────────────────────────────────────────────────────────
const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Investment",
  "Business",
  "Gift",
  "Bonus",
  "Rental",
  "Other",
];
const EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Transportation",
  "Housing",
  "Entertainment",
  "Healthcare",
  "Shopping",
  "Education",
  "Bills & Utilities",
  "Travel",
  "Personal Care",
  "Subscriptions",
  "Insurance",
  "Savings",
  "Other",
];
const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "upi", label: "UPI" },
  { value: "other", label: "Other" },
];

// ── Helpers ────────────────────────────────────────────────────────────────────
const fmt = (value, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value ?? 0);

const fmtDate = (dateStr) =>
  new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const toInputDate = (dateStr) => {
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
};

const todayISO = () => {
  const d = new Date();
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  );
};

const INITIAL_FORM = {
  type: "expense",
  category: "",
  amount: "",
  description: "",
  date: todayISO(),
  paymentMethod: "other",
  tags: "",
  isRecurring: false,
  recurringFrequency: "",
};

// ── Transaction Form Modal ────────────────────────────────────────────────────
const TransactionModal = ({ isOpen, onClose, onSave, editData, currency }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editData) {
        setForm({
          type: editData.type || "expense",
          category: editData.category || "",
          amount: String(editData.amount ?? ""),
          description: editData.description || "",
          date: editData.date ? toInputDate(editData.date) : todayISO(),
          paymentMethod: editData.paymentMethod || "other",
          tags: Array.isArray(editData.tags) ? editData.tags.join(", ") : "",
          isRecurring: editData.isRecurring || false,
          recurringFrequency: editData.recurringFrequency || "",
        });
      } else {
        setForm(INITIAL_FORM);
      }
      setErrors({});
    }
  }, [isOpen, editData]);

  const categories =
    form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const validate = () => {
    const errs = {};
    if (!form.type) errs.type = "Type is required.";
    if (!form.category.trim()) errs.category = "Category is required.";
    if (!form.amount || isNaN(form.amount) || parseFloat(form.amount) <= 0)
      errs.amount = "Amount must be a positive number.";
    if (!form.date) errs.date = "Date is required.";
    return errs;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === "checkbox" ? checked : value;
    setForm((prev) => {
      const next = { ...prev, [name]: val };
      // Reset category when type changes
      if (name === "type") next.category = "";
      // Clear frequency if not recurring
      if (name === "isRecurring" && !checked) next.recurringFrequency = "";
      return next;
    });
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type: form.type,
        category: form.category.trim(),
        amount: parseFloat(form.amount),
        description: form.description.trim(),
        date: form.date,
        paymentMethod: form.paymentMethod,
        tags: form.tags
          ? form.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        isRecurring: form.isRecurring,
        recurringFrequency: form.isRecurring
          ? form.recurringFrequency || null
          : null,
      };

      let res;
      if (editData) {
        res = await axiosInstance.put(`/transactions/${editData._id}`, payload);
      } else {
        res = await axiosInstance.post("/transactions", payload);
      }

      if (res.data.success) {
        toast.success(editData ? "Transaction updated!" : "Transaction added!");
        onSave(res.data.data, !!editData);
        onClose();
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to save transaction.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box" style={{ maxWidth: "540px" }}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "1.25rem 1.5rem",
            borderBottom: "1px solid #e5e7eb",
          }}
        >
          <h2
            style={{
              fontSize: "1.0625rem",
              fontWeight: 700,
              color: "#111827",
              margin: 0,
            }}
          >
            {editData ? "Edit Transaction" : "Add Transaction"}
          </h2>
          <button
            onClick={onClose}
            style={{
              width: "2rem",
              height: "2rem",
              borderRadius: "50%",
              background: "#f3f4f6",
              border: "none",
              cursor: "pointer",
              fontSize: "1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: "1.5rem" }}>
          {/* Type toggle */}
          <div style={{ marginBottom: "1.125rem" }}>
            <label className="label">Transaction Type</label>
            <div style={{ display: "flex", gap: "0.625rem" }}>
              {["income", "expense"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    handleChange({ target: { name: "type", value: t } })
                  }
                  style={{
                    flex: 1,
                    padding: "0.5rem",
                    borderRadius: "0.5rem",
                    border: `2px solid ${form.type === t ? (t === "income" ? "#10b981" : "#ef4444") : "#e5e7eb"}`,
                    background:
                      form.type === t
                        ? t === "income"
                          ? "#d1fae5"
                          : "#fee2e2"
                        : "#ffffff",
                    color:
                      form.type === t
                        ? t === "income"
                          ? "#065f46"
                          : "#991b1b"
                        : "#6b7280",
                    fontWeight: form.type === t ? 700 : 500,
                    fontSize: "0.875rem",
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                >
                  {t === "income" ? "💚 Income" : "🔴 Expense"}
                </button>
              ))}
            </div>
          </div>

          {/* Grid: Category + Amount */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
            <div>
              <label className="label" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                name="category"
                value={form.category}
                onChange={handleChange}
                className={`input${errors.category ? " input-error" : ""}`}
                style={{ cursor: "pointer" }}
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="error-text">{errors.category}</p>
              )}
            </div>

            <div>
              <label className="label" htmlFor="amount">
                Amount ({currency})
              </label>
              <input
                id="amount"
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                value={form.amount}
                onChange={handleChange}
                placeholder="0.00"
                className={`input${errors.amount ? " input-error" : ""}`}
              />
              {errors.amount && <p className="error-text">{errors.amount}</p>}
            </div>
          </div>

          {/* Grid: Date + Payment Method */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
            <div>
              <label className="label" htmlFor="date">
                Date
              </label>
              <input
                id="date"
                name="date"
                type="date"
                value={form.date}
                onChange={handleChange}
                className={`input${errors.date ? " input-error" : ""}`}
                max={todayISO()}
              />
              {errors.date && <p className="error-text">{errors.date}</p>}
            </div>

            <div>
              <label className="label" htmlFor="paymentMethod">
                Payment Method
              </label>
              <select
                id="paymentMethod"
                name="paymentMethod"
                value={form.paymentMethod}
                onChange={handleChange}
                className="input"
                style={{ cursor: "pointer" }}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div style={{ marginBottom: "1rem" }}>
            <label className="label" htmlFor="description">
              Description{" "}
              <span style={{ color: "#9ca3af", fontWeight: 400 }}>
                (optional)
              </span>
            </label>
            <input
              id="description"
              name="description"
              type="text"
              value={form.description}
              onChange={handleChange}
              placeholder="e.g. Grocery shopping at Walmart"
              className="input"
              maxLength={200}
            />
          </div>

          {/* Tags */}
          <div style={{ marginBottom: "1rem" }}>
            <label className="label" htmlFor="tags">
              Tags{" "}
              <span style={{ color: "#9ca3af", fontWeight: 400 }}>
                (comma-separated)
              </span>
            </label>
            <input
              id="tags"
              name="tags"
              type="text"
              value={form.tags}
              onChange={handleChange}
              placeholder="e.g. groceries, weekly, essentials"
              className="input"
            />
          </div>

          {/* Recurring */}
          <div style={{ marginBottom: "1.5rem" }}>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.625rem",
                cursor: "pointer",
                userSelect: "none",
              }}
            >
              <input
                type="checkbox"
                name="isRecurring"
                checked={form.isRecurring}
                onChange={handleChange}
                style={{
                  width: "1rem",
                  height: "1rem",
                  accentColor: "#4f46e5",
                  cursor: "pointer",
                }}
              />
              <span
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 500,
                  color: "#374151",
                }}
              >
                Recurring transaction
              </span>
            </label>

            {form.isRecurring && (
              <div style={{ marginTop: "0.75rem" }}>
                <label className="label" htmlFor="recurringFrequency">
                  Frequency
                </label>
                <select
                  id="recurringFrequency"
                  name="recurringFrequency"
                  value={form.recurringFrequency}
                  onChange={handleChange}
                  className="input"
                  style={{ cursor: "pointer" }}
                >
                  <option value="">Select frequency</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            )}
          </div>

          {/* Actions */}
          <div
            style={{
              display: "flex",
              gap: "0.75rem",
              justifyContent: "flex-end",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary"
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
              style={{ minWidth: "120px" }}
            >
              {saving ? (
                <>
                  <span className="spinner" /> Saving…
                </>
              ) : editData ? (
                "Save Changes"
              ) : (
                "Add Transaction"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── Delete Confirm Modal ───────────────────────────────────────────────────────
const DeleteModal = ({
  isOpen,
  onClose,
  onConfirm,
  transaction,
  currency,
  deleting,
}) => {
  if (!isOpen || !transaction) return null;
  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-box" style={{ maxWidth: "420px" }}>
        <div style={{ padding: "2rem", textAlign: "center" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🗑️</div>
          <h2
            style={{
              fontSize: "1.125rem",
              fontWeight: 700,
              color: "#111827",
              margin: "0 0 0.5rem",
            }}
          >
            Delete Transaction?
          </h2>
          <p
            style={{
              fontSize: "0.875rem",
              color: "#6b7280",
              margin: "0 0 0.5rem",
            }}
          >
            Are you sure you want to delete this transaction?
          </p>
          <div
            style={{
              background: "#f9fafb",
              borderRadius: "0.625rem",
              padding: "0.875rem 1rem",
              margin: "1rem 0 1.5rem",
              textAlign: "left",
            }}
          >
            <p
              style={{
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "#111827",
                margin: "0 0 0.25rem",
              }}
            >
              {transaction.category}
            </p>
            <p style={{ fontSize: "0.75rem", color: "#9ca3af", margin: 0 }}>
              {fmt(transaction.amount, currency)} · {fmtDate(transaction.date)}
            </p>
          </div>
          <p
            style={{
              fontSize: "0.8125rem",
              color: "#ef4444",
              margin: "0 0 1.5rem",
            }}
          >
            This action cannot be undone.
          </p>
          <div style={{ display: "flex", gap: "0.75rem" }}>
            <button
              onClick={onClose}
              className="btn btn-secondary"
              style={{ flex: 1 }}
              disabled={deleting}
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="btn btn-danger"
              style={{ flex: 1 }}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <span className="spinner" /> Deleting…
                </>
              ) : (
                "Delete"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Main Transactions Page ─────────────────────────────────────────────────────
const Transactions = () => {
  const { user } = useAuth();
  const currency = user?.currency || "USD";

  // Data state
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    pages: 1,
    limit: 15,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // UI state
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, tx: null });
  const [deleting, setDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [filters, setFilters] = useState({
    type: "",
    category: "",
    startDate: "",
    endDate: "",
    search: "",
    paymentMethod: "",
    sort: "-date",
  });
  const [page, setPage] = useState(1);

  // Debounce search
  const searchTimer = useRef(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(filters.search);
      setPage(1);
    }, 400);
    return () => clearTimeout(searchTimer.current);
  }, [filters.search]);

  // ── Fetch transactions ─────────────────────────────────────────────────────
  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSelectedIds(new Set());

      const params = new URLSearchParams();
      params.set("page", page);
      params.set("limit", 15);
      if (filters.type) params.set("type", filters.type);
      if (filters.category) params.set("category", filters.category);
      if (filters.startDate) params.set("startDate", filters.startDate);
      if (filters.endDate) params.set("endDate", filters.endDate);
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (filters.paymentMethod)
        params.set("paymentMethod", filters.paymentMethod);
      if (filters.sort) params.set("sort", filters.sort);

      const { data } = await axiosInstance.get(`/transactions?${params}`);
      if (data.success) {
        setTransactions(data.data);
        setPagination(data.pagination);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load transactions.");
    } finally {
      setLoading(false);
    }
  }, [
    page,
    filters.type,
    filters.category,
    filters.startDate,
    filters.endDate,
    debouncedSearch,
    filters.paymentMethod,
    filters.sort,
  ]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    if (name !== "search") setPage(1);
  };

  const clearFilters = () => {
    setFilters({
      type: "",
      category: "",
      startDate: "",
      endDate: "",
      search: "",
      paymentMethod: "",
      sort: "-date",
    });
    setPage(1);
  };

  const openAdd = () => {
    setEditData(null);
    setModalOpen(true);
  };
  const openEdit = (tx) => {
    setEditData(tx);
    setModalOpen(true);
  };

  const handleSave = (savedTx, isEdit) => {
    if (isEdit) {
      setTransactions((prev) =>
        prev.map((t) => (t._id === savedTx._id ? savedTx : t)),
      );
    } else {
      fetchTransactions(); // Refresh to maintain sort/page
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.tx) return;
    setDeleting(true);
    try {
      await axiosInstance.delete(`/transactions/${deleteModal.tx._id}`);
      toast.success("Transaction deleted.");
      setDeleteModal({ open: false, tx: null });
      fetchTransactions();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to delete transaction.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleting(true);
    try {
      await axiosInstance.delete("/transactions", {
        data: { ids: Array.from(selectedIds) },
      });
      toast.success(`${selectedIds.size} transaction(s) deleted.`);
      setSelectedIds(new Set());
      fetchTransactions();
    } catch (err) {
      toast.error(err.response?.data?.message || "Bulk delete failed.");
    } finally {
      setBulkDeleting(false);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === transactions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(transactions.map((t) => t._id)));
    }
  };

  // Active filter count
  const activeFilters = [
    filters.type,
    filters.category,
    filters.startDate,
    filters.endDate,
    filters.search,
    filters.paymentMethod,
  ].filter(Boolean).length;

  const allCategories = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES].sort();
  const categoryOptions =
    filters.type === "income"
      ? INCOME_CATEGORIES
      : filters.type === "expense"
        ? EXPENSE_CATEGORIES
        : allCategories;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {/* ── Page header ────────────────────────────────────────── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <div>
            <p
              style={{
                fontSize: "0.8125rem",
                color: "#9ca3af",
                margin: "0 0 0.125rem",
              }}
            >
              {pagination.total} total transaction
              {pagination.total !== 1 ? "s" : ""}
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              onClick={() => setShowFilters((v) => !v)}
              className="btn btn-outline"
              style={{ position: "relative" }}
            >
              🔍 Filters
              {activeFilters > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: "-6px",
                    right: "-6px",
                    width: "18px",
                    height: "18px",
                    borderRadius: "50%",
                    background: "#4f46e5",
                    color: "#fff",
                    fontSize: "0.6875rem",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {activeFilters}
                </span>
              )}
            </button>
            <button onClick={openAdd} className="btn btn-primary">
              + Add Transaction
            </button>
          </div>
        </div>

        {/* ── Filters panel ──────────────────────────────────────── */}
        {showFilters && (
          <div
            className="card"
            style={{ padding: "1.25rem", borderTop: "3px solid #4f46e5" }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
                gap: "0.875rem",
                marginBottom: "1rem",
              }}
            >
              {/* Search */}
              <div style={{ gridColumn: "span 2" }}>
                <label className="label">Search</label>
                <input
                  name="search"
                  type="text"
                  value={filters.search}
                  onChange={handleFilterChange}
                  placeholder="Search by description, category, tag…"
                  className="input"
                />
              </div>

              {/* Type */}
              <div>
                <label className="label">Type</label>
                <select
                  name="type"
                  value={filters.type}
                  onChange={handleFilterChange}
                  className="input"
                  style={{ cursor: "pointer" }}
                >
                  <option value="">All types</option>
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
              </div>

              {/* Category */}
              <div>
                <label className="label">Category</label>
                <select
                  name="category"
                  value={filters.category}
                  onChange={handleFilterChange}
                  className="input"
                  style={{ cursor: "pointer" }}
                >
                  <option value="">All categories</option>
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Payment method */}
              <div>
                <label className="label">Payment Method</label>
                <select
                  name="paymentMethod"
                  value={filters.paymentMethod}
                  onChange={handleFilterChange}
                  className="input"
                  style={{ cursor: "pointer" }}
                >
                  <option value="">All methods</option>
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort */}
              <div>
                <label className="label">Sort by</label>
                <select
                  name="sort"
                  value={filters.sort}
                  onChange={handleFilterChange}
                  className="input"
                  style={{ cursor: "pointer" }}
                >
                  <option value="-date">Date (newest first)</option>
                  <option value="date">Date (oldest first)</option>
                  <option value="-amount">Amount (highest)</option>
                  <option value="amount">Amount (lowest)</option>
                  <option value="category">Category (A–Z)</option>
                </select>
              </div>

              {/* Start date */}
              <div>
                <label className="label">From date</label>
                <input
                  name="startDate"
                  type="date"
                  value={filters.startDate}
                  onChange={handleFilterChange}
                  className="input"
                  max={filters.endDate || todayISO()}
                />
              </div>

              {/* End date */}
              <div>
                <label className="label">To date</label>
                <input
                  name="endDate"
                  type="date"
                  value={filters.endDate}
                  onChange={handleFilterChange}
                  className="input"
                  min={filters.startDate}
                  max={todayISO()}
                />
              </div>
            </div>

            {activeFilters > 0 && (
              <button
                onClick={clearFilters}
                className="btn btn-sm btn-outline"
                style={{ color: "#ef4444", borderColor: "#fecaca" }}
              >
                ✕ Clear all filters
              </button>
            )}
          </div>
        )}

        {/* ── Bulk action bar ─────────────────────────────────────── */}
        {selectedIds.size > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              padding: "0.875rem 1.25rem",
              borderRadius: "0.625rem",
              background: "#ede9fe",
              border: "1px solid #c4b5fd",
              flexWrap: "wrap",
            }}
          >
            <p
              style={{
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "#5b21b6",
                margin: 0,
              }}
            >
              {selectedIds.size} transaction{selectedIds.size !== 1 ? "s" : ""}{" "}
              selected
            </p>
            <div
              style={{ display: "flex", gap: "0.625rem", marginLeft: "auto" }}
            >
              <button
                onClick={() => setSelectedIds(new Set())}
                className="btn btn-sm btn-outline"
              >
                Deselect all
              </button>
              <button
                onClick={handleBulkDelete}
                className="btn btn-sm btn-danger"
                disabled={bulkDeleting}
              >
                {bulkDeleting ? (
                  <>
                    <span className="spinner" /> Deleting…
                  </>
                ) : (
                  "🗑️ Delete selected"
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── Transactions table ──────────────────────────────────── */}
        {error ? (
          <div
            style={{
              textAlign: "center",
              padding: "3rem 1rem",
              background: "#fff",
              borderRadius: "0.875rem",
              border: "1px solid #e5e7eb",
            }}
          >
            <p style={{ fontSize: "2rem", marginBottom: "0.75rem" }}>⚠️</p>
            <p
              style={{
                fontSize: "0.9375rem",
                fontWeight: 600,
                color: "#111827",
                marginBottom: "0.5rem",
              }}
            >
              {error}
            </p>
            <button
              className="btn btn-primary btn-sm"
              onClick={fetchTransactions}
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: "3rem" }}></th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Date</th>
                  <th>Method</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th style={{ textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j}>
                        <div
                          className="skeleton"
                          style={{
                            height: "0.875rem",
                            width: j === 6 ? "70px" : "80%",
                            borderRadius: "0.25rem",
                          }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : transactions.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-state-icon">💸</div>
              <p className="empty-state-title">
                {activeFilters > 0
                  ? "No transactions match your filters"
                  : "No transactions yet"}
              </p>
              <p className="empty-state-text">
                {activeFilters > 0
                  ? "Try adjusting or clearing your filters."
                  : "Start tracking your income and expenses."}
              </p>
              {activeFilters > 0 ? (
                <button
                  onClick={clearFilters}
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: "1rem" }}
                >
                  Clear filters
                </button>
              ) : (
                <button
                  onClick={openAdd}
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: "1rem" }}
                >
                  + Add your first transaction
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: "3rem" }}>
                    <input
                      type="checkbox"
                      checked={
                        selectedIds.size === transactions.length &&
                        transactions.length > 0
                      }
                      onChange={toggleSelectAll}
                      style={{ accentColor: "#4f46e5", cursor: "pointer" }}
                      title="Select all"
                    />
                  </th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Date</th>
                  <th>Method</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th style={{ textAlign: "center", width: "80px" }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => {
                  const isIncome = tx.type === "income";
                  const isSelected = selectedIds.has(tx._id);
                  return (
                    <tr
                      key={tx._id}
                      style={{ background: isSelected ? "#f5f3ff" : undefined }}
                    >
                      {/* Checkbox */}
                      <td>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(tx._id)}
                          style={{ accentColor: "#4f46e5", cursor: "pointer" }}
                        />
                      </td>

                      {/* Type badge */}
                      <td>
                        <span
                          className={`badge ${isIncome ? "badge-income" : "badge-expense"}`}
                        >
                          {isIncome ? "↑ Income" : "↓ Expense"}
                        </span>
                      </td>

                      {/* Category */}
                      <td style={{ fontWeight: 600, color: "#111827" }}>
                        {tx.category}
                      </td>

                      {/* Description */}
                      <td style={{ color: "#6b7280", maxWidth: "200px" }}>
                        <span
                          style={{
                            display: "block",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                          title={tx.description}
                        >
                          {tx.description || (
                            <span
                              style={{ color: "#d1d5db", fontStyle: "italic" }}
                            >
                              —
                            </span>
                          )}
                        </span>
                        {tx.tags?.length > 0 && (
                          <div
                            style={{
                              display: "flex",
                              gap: "4px",
                              flexWrap: "wrap",
                              marginTop: "4px",
                            }}
                          >
                            {tx.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                style={{
                                  fontSize: "0.6875rem",
                                  padding: "1px 6px",
                                  borderRadius: "9999px",
                                  background: "#ede9fe",
                                  color: "#5b21b6",
                                  fontWeight: 500,
                                }}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Date */}
                      <td style={{ whiteSpace: "nowrap", color: "#6b7280" }}>
                        {fmtDate(tx.date)}
                        {tx.isRecurring && (
                          <span
                            style={{
                              display: "block",
                              fontSize: "0.6875rem",
                              color: "#4f46e5",
                              fontWeight: 500,
                              marginTop: "2px",
                            }}
                          >
                            🔄 {tx.recurringFrequency}
                          </span>
                        )}
                      </td>

                      {/* Payment method */}
                      <td>
                        <span
                          className="badge badge-neutral"
                          style={{ textTransform: "capitalize" }}
                        >
                          {tx.paymentMethod?.replace("_", " ") || "—"}
                        </span>
                      </td>

                      {/* Amount */}
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: "0.9375rem",
                            color: isIncome ? "#10b981" : "#ef4444",
                          }}
                        >
                          {isIncome ? "+" : "-"}
                          {fmt(tx.amount, currency)}
                        </span>
                      </td>

                      {/* Actions */}
                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "0.375rem",
                          }}
                        >
                          <button
                            onClick={() => openEdit(tx)}
                            className="btn btn-icon btn-outline btn-sm"
                            title="Edit"
                            style={{
                              padding: "0.375rem",
                              fontSize: "0.875rem",
                            }}
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => setDeleteModal({ open: true, tx })}
                            className="btn btn-icon btn-sm"
                            title="Delete"
                            style={{
                              padding: "0.375rem",
                              fontSize: "0.875rem",
                              background: "#fee2e2",
                              color: "#dc2626",
                              borderRadius: "0.375rem",
                            }}
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ──────────────────────────────────────────── */}
        {!loading && pagination.pages > 1 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
              padding: "0.875rem 1.25rem",
              background: "#ffffff",
              borderRadius: "0.75rem",
              border: "1px solid #e5e7eb",
              flexWrap: "wrap",
            }}
          >
            <p style={{ fontSize: "0.8125rem", color: "#6b7280", margin: 0 }}>
              Showing <strong>{(page - 1) * pagination.limit + 1}</strong> –{" "}
              <strong>
                {Math.min(page * pagination.limit, pagination.total)}
              </strong>{" "}
              of <strong>{pagination.total}</strong> results
            </p>

            <div
              style={{ display: "flex", gap: "0.375rem", alignItems: "center" }}
            >
              <button
                onClick={() => setPage(1)}
                disabled={page === 1}
                className="btn btn-outline btn-sm"
                title="First page"
                style={{ padding: "0.375rem 0.625rem" }}
              >
                «
              </button>
              <button
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="btn btn-outline btn-sm"
              >
                ‹ Prev
              </button>

              {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => {
                let pageNum;
                if (pagination.pages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= pagination.pages - 2) {
                  pageNum = pagination.pages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className="btn btn-sm"
                    style={{
                      padding: "0.375rem 0.625rem",
                      minWidth: "2rem",
                      background: page === pageNum ? "#4f46e5" : "#f9fafb",
                      color: page === pageNum ? "#ffffff" : "#374151",
                      border: `1px solid ${page === pageNum ? "#4f46e5" : "#e5e7eb"}`,
                      fontWeight: page === pageNum ? 700 : 400,
                    }}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                onClick={() =>
                  setPage((p) => Math.min(p + 1, pagination.pages))
                }
                disabled={page === pagination.pages}
                className="btn btn-outline btn-sm"
              >
                Next ›
              </button>
              <button
                onClick={() => setPage(pagination.pages)}
                disabled={page === pagination.pages}
                className="btn btn-outline btn-sm"
                title="Last page"
                style={{ padding: "0.375rem 0.625rem" }}
              >
                »
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ────────────────────────────────────────────────── */}
      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        editData={editData}
        currency={currency}
      />

      <DeleteModal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, tx: null })}
        onConfirm={handleDelete}
        transaction={deleteModal.tx}
        currency={currency}
        deleting={deleting}
      />
    </>
  );
};

export default Transactions;
