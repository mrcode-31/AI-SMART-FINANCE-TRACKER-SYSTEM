import { useState, useRef } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import axiosInstance from "../api/axiosInstance.js";
import { toast } from "react-toastify";

const CURRENCIES = [
  { code: "USD", label: "US Dollar ($)" },
  { code: "EUR", label: "Euro (€)" },
  { code: "GBP", label: "British Pound (£)" },
  { code: "INR", label: "Indian Rupee (₹)" },
  { code: "JPY", label: "Japanese Yen (¥)" },
  { code: "CAD", label: "Canadian Dollar (C$)" },
  { code: "AUD", label: "Australian Dollar (A$)" },
];

const Section = ({ title, subtitle, children }) => (
  <div className="card" style={{ marginBottom: "1.5rem" }}>
    <div style={{ marginBottom: "1.5rem" }}>
      <h2
        style={{
          fontSize: "1rem",
          fontWeight: 700,
          color: "#111827",
          margin: "0 0 0.25rem",
        }}
      >
        {title}
      </h2>
      {subtitle && (
        <p style={{ fontSize: "0.8125rem", color: "#6b7280", margin: 0 }}>
          {subtitle}
        </p>
      )}
    </div>
    <div style={{ height: "1px", background: "#f3f4f6", marginBottom: "1.5rem" }} />
    {children}
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
// Delete Account Modal
// ─────────────────────────────────────────────────────────────────────────────
const DeleteModal = ({ onClose, onConfirm, loading }) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setError("Please enter your password.");
      return;
    }
    setError("");
    await onConfirm(password);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box"
        style={{ maxWidth: "420px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: "1.75rem" }}>
          <div style={{ textAlign: "center", marginBottom: "1.25rem" }}>
            <span style={{ fontSize: "3rem" }}>⚠️</span>
            <h3
              style={{
                fontSize: "1.125rem",
                fontWeight: 700,
                color: "#111827",
                margin: "0.75rem 0 0.375rem",
              }}
            >
              Delete Your Account
            </h3>
            <p style={{ fontSize: "0.875rem", color: "#6b7280", margin: 0 }}>
              This will permanently delete your account and all associated data
              (transactions, budgets, etc.). This action{" "}
              <strong style={{ color: "#ef4444" }}>cannot be undone</strong>.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "1.25rem" }}>
              <label className="label" htmlFor="del-password">
                Confirm your password
              </label>
              <input
                id="del-password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Enter your current password"
                className={`input${error ? " input-error" : ""}`}
                disabled={loading}
                autoFocus
              />
              {error && <p className="error-text">{error}</p>}
            </div>

            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={onClose}
                className="btn btn-outline"
                style={{ flex: 1 }}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-danger"
                style={{ flex: 1 }}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Deleting…
                  </>
                ) : (
                  "Delete Account"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main Profile Component
// ─────────────────────────────────────────────────────────────────────────────
const Profile = () => {
  const { user, updateUser, logout, getInitials } = useAuth();

  // ── Profile form state ──────────────────────────────────────────────────
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    currency: user?.currency || "USD",
    emailNotifications: user?.emailNotifications ?? true,
    monthlyBudgetAlerts: user?.monthlyBudgetAlerts ?? true,
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileSaving, setProfileSaving] = useState(false);

  // ── Password form state ─────────────────────────────────────────────────
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    newPw: false,
    confirm: false,
  });

  // ── Avatar state ────────────────────────────────────────────────────────
  const [avatarLoading, setAvatarLoading] = useState(false);
  const avatarInputRef = useRef(null);

  // ── Delete modal ────────────────────────────────────────────────────────
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Profile handlers ────────────────────────────────────────────────────
  const validateProfile = () => {
    const errs = {};
    if (!profileForm.name.trim()) {
      errs.name = "Name is required.";
    } else if (profileForm.name.trim().length < 2) {
      errs.name = "Name must be at least 2 characters.";
    } else if (profileForm.name.trim().length > 50) {
      errs.name = "Name cannot exceed 50 characters.";
    }
    return errs;
  };

  const handleProfileChange = (e) => {
    const { name, value, type, checked } = e.target;
    setProfileForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (profileErrors[name]) {
      setProfileErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    const errs = validateProfile();
    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      return;
    }

    setProfileSaving(true);
    try {
      const { data } = await axiosInstance.put("/user/profile", {
        name: profileForm.name.trim(),
        currency: profileForm.currency,
        emailNotifications: profileForm.emailNotifications,
        monthlyBudgetAlerts: profileForm.monthlyBudgetAlerts,
      });

      if (data.success) {
        updateUser(data.data);
        toast.success("Profile updated successfully!");
      } else {
        toast.error(data.message || "Failed to update profile.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setProfileSaving(false);
    }
  };

  // ── Password handlers ───────────────────────────────────────────────────
  const validatePassword = () => {
    const errs = {};
    if (!passwordForm.currentPassword) {
      errs.currentPassword = "Current password is required.";
    }
    if (!passwordForm.newPassword) {
      errs.newPassword = "New password is required.";
    } else if (passwordForm.newPassword.length < 6) {
      errs.newPassword = "Password must be at least 6 characters.";
    } else if (!/\d/.test(passwordForm.newPassword)) {
      errs.newPassword = "Password must contain at least one number.";
    }
    if (!passwordForm.confirmPassword) {
      errs.confirmPassword = "Please confirm your new password.";
    } else if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      errs.confirmPassword = "Passwords do not match.";
    }
    return errs;
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
    if (passwordErrors[name]) {
      setPasswordErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const errs = validatePassword();
    if (Object.keys(errs).length > 0) {
      setPasswordErrors(errs);
      return;
    }

    setPasswordSaving(true);
    try {
      const { data } = await axiosInstance.put("/user/password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        confirmPassword: passwordForm.confirmPassword,
      });

      if (data.success) {
        setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
        toast.success("Password changed successfully!");
      } else {
        toast.error(data.message || "Failed to change password.");
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to change password.";
      if (msg.toLowerCase().includes("current")) {
        setPasswordErrors({ currentPassword: msg });
      } else {
        toast.error(msg);
      }
    } finally {
      setPasswordSaving(false);
    }
  };

  const toggleShow = (field) => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  // ── Avatar handlers ─────────────────────────────────────────────────────
  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      toast.error("Only JPEG, PNG, or WebP images are supported.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB.");
      return;
    }

    const formData = new FormData();
    formData.append("avatar", file);

    setAvatarLoading(true);
    try {
      const { data } = await axiosInstance.put("/user/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (data.success) {
        updateUser({ profilePicture: data.data.profilePicture });
        toast.success("Profile picture updated!");
      } else {
        toast.error(data.message || "Failed to upload image.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to upload image.");
    } finally {
      setAvatarLoading(false);
      // Reset input so same file can be reselected
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user?.profilePicture) return;
    setAvatarLoading(true);
    try {
      const { data } = await axiosInstance.delete("/user/avatar");
      if (data.success) {
        updateUser({ profilePicture: "" });
        toast.success("Profile picture removed.");
      } else {
        toast.error(data.message || "Failed to remove picture.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove picture.");
    } finally {
      setAvatarLoading(false);
    }
  };

  // ── Delete account handler ──────────────────────────────────────────────
  const handleDeleteAccount = async (password) => {
    setDeleteLoading(true);
    try {
      const { data } = await axiosInstance.delete("/user/account", {
        data: { password },
      });
      if (data.success) {
        toast.success("Account deleted. Goodbye!");
        logout();
      } else {
        toast.error(data.message || "Failed to delete account.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete account.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";

  // ── Password input helper ───────────────────────────────────────────────
  const PasswordInput = ({ id, name, value, onChange, placeholder, error, showKey, label }) => (
    <div style={{ marginBottom: "1.125rem" }}>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div style={{ position: "relative" }}>
        <input
          id={id}
          name={name}
          type={showPasswords[showKey] ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`input${error ? " input-error" : ""}`}
          style={{ paddingRight: "2.75rem" }}
          disabled={passwordSaving}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => toggleShow(showKey)}
          style={{
            position: "absolute",
            right: "0.75rem",
            top: "50%",
            transform: "translateY(-50%)",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontSize: "1rem",
            padding: 0,
            lineHeight: 1,
          }}
          tabIndex={-1}
          aria-label={showPasswords[showKey] ? "Hide" : "Show"}
        >
          {showPasswords[showKey] ? "🙈" : "👁️"}
        </button>
      </div>
      {error && <p className="error-text">{error}</p>}
    </div>
  );

  return (
    <div style={{ maxWidth: "760px", margin: "0 auto" }}>
      {/* ── Avatar & Identity ─────────────────────────────────────────────── */}
      <Section
        title="Profile Picture"
        subtitle="Upload a photo to personalise your account."
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "1.5rem",
            flexWrap: "wrap",
          }}
        >
          {/* Avatar display */}
          <div style={{ position: "relative", flexShrink: 0 }}>
            {user?.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user?.name}
                style={{
                  width: "80px",
                  height: "80px",
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "3px solid #e5e7eb",
                }}
              />
            ) : (
              <div
                style={{
                  width: "80px",
                  height: "80px",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.75rem",
                  fontWeight: 700,
                  color: "#fff",
                  border: "3px solid #e5e7eb",
                  userSelect: "none",
                }}
              >
                {getInitials()}
              </div>
            )}
            {avatarLoading && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  background: "rgba(0,0,0,0.45)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <span
                  className="spinner"
                  style={{ borderTopColor: "#fff", borderColor: "rgba(255,255,255,0.3)" }}
                />
              </div>
            )}
          </div>

          {/* Upload / remove buttons */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: "none" }}
              onChange={handleAvatarChange}
              disabled={avatarLoading}
            />
            <button
              className="btn btn-outline btn-sm"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarLoading}
            >
              📷 Upload Photo
            </button>
            {user?.profilePicture && (
              <button
                className="btn btn-sm"
                onClick={handleRemoveAvatar}
                disabled={avatarLoading}
                style={{
                  background: "#fef2f2",
                  color: "#dc2626",
                  border: "1px solid #fecaca",
                }}
              >
                🗑️ Remove Photo
              </button>
            )}
          </div>

          {/* Identity info */}
          <div style={{ marginLeft: "auto" }}>
            <p
              style={{
                fontSize: "0.75rem",
                color: "#9ca3af",
                margin: "0 0 0.25rem",
              }}
            >
              Member since
            </p>
            <p
              style={{
                fontSize: "0.875rem",
                color: "#374151",
                fontWeight: 500,
                margin: 0,
              }}
            >
              {joinedDate}
            </p>
          </div>
        </div>
      </Section>

      {/* ── Account Info ──────────────────────────────────────────────────── */}
      <Section
        title="Account Details"
        subtitle="Update your name, preferred currency and notification settings."
      >
        <form onSubmit={handleProfileSubmit} noValidate>
          {/* Name */}
          <div style={{ marginBottom: "1.125rem" }}>
            <label className="label" htmlFor="name">
              Full Name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              value={profileForm.name}
              onChange={handleProfileChange}
              placeholder="Your full name"
              className={`input${profileErrors.name ? " input-error" : ""}`}
              disabled={profileSaving}
            />
            {profileErrors.name && (
              <p className="error-text">{profileErrors.name}</p>
            )}
          </div>

          {/* Email (read-only) */}
          <div style={{ marginBottom: "1.125rem" }}>
            <label className="label">Email Address</label>
            <div
              style={{
                padding: "0.5rem 0.875rem",
                border: "1px solid #e5e7eb",
                borderRadius: "0.5rem",
                fontSize: "0.875rem",
                color: "#6b7280",
                background: "#f9fafb",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <span>✉️</span>
              <span>{user?.email || "—"}</span>
              <span
                style={{
                  marginLeft: "auto",
                  fontSize: "0.75rem",
                  color: "#9ca3af",
                  background: "#f3f4f6",
                  padding: "0.125rem 0.5rem",
                  borderRadius: "9999px",
                }}
              >
                Read-only
              </span>
            </div>
          </div>

          {/* Currency */}
          <div style={{ marginBottom: "1.25rem" }}>
            <label className="label" htmlFor="currency">
              Preferred Currency
            </label>
            <select
              id="currency"
              name="currency"
              value={profileForm.currency}
              onChange={handleProfileChange}
              className="input"
              disabled={profileSaving}
              style={{ cursor: "pointer" }}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Notification toggles */}
          <div
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: "0.625rem",
              overflow: "hidden",
              marginBottom: "1.5rem",
            }}
          >
            {[
              {
                key: "emailNotifications",
                label: "Email Notifications",
                desc: "Receive transactional emails for account activity.",
                icon: "📧",
              },
              {
                key: "monthlyBudgetAlerts",
                label: "Monthly Budget Alerts",
                desc: "Get notified when you're close to or exceed a budget.",
                icon: "🔔",
              },
            ].map((item, idx) => (
              <label
                key={item.key}
                htmlFor={item.key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.875rem 1rem",
                  background: "#fff",
                  borderTop: idx > 0 ? "1px solid #f3f4f6" : "none",
                  cursor: "pointer",
                  gap: "1rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flex: 1 }}>
                  <span style={{ fontSize: "1.25rem", flexShrink: 0 }}>{item.icon}</span>
                  <div>
                    <p
                      style={{
                        fontSize: "0.875rem",
                        fontWeight: 600,
                        color: "#111827",
                        margin: "0 0 0.125rem",
                      }}
                    >
                      {item.label}
                    </p>
                    <p style={{ fontSize: "0.8125rem", color: "#6b7280", margin: 0 }}>
                      {item.desc}
                    </p>
                  </div>
                </div>
                <div style={{ position: "relative", flexShrink: 0 }}>
                  <input
                    id={item.key}
                    name={item.key}
                    type="checkbox"
                    checked={profileForm[item.key]}
                    onChange={handleProfileChange}
                    disabled={profileSaving}
                    style={{ display: "none" }}
                  />
                  <div
                    style={{
                      width: "44px",
                      height: "24px",
                      borderRadius: "9999px",
                      background: profileForm[item.key] ? "#4f46e5" : "#d1d5db",
                      transition: "background 0.2s",
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        top: "2px",
                        left: profileForm[item.key] ? "22px" : "2px",
                        width: "20px",
                        height: "20px",
                        borderRadius: "50%",
                        background: "#fff",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                        transition: "left 0.2s",
                      }}
                    />
                  </div>
                </div>
              </label>
            ))}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={profileSaving}
          >
            {profileSaving ? (
              <>
                <span className="spinner" />
                Saving…
              </>
            ) : (
              "💾 Save Changes"
            )}
          </button>
        </form>
      </Section>

      {/* ── Change Password ────────────────────────────────────────────────── */}
      <Section
        title="Change Password"
        subtitle="Use a strong password with at least 6 characters and one number."
      >
        <form onSubmit={handlePasswordSubmit} noValidate>
          <PasswordInput
            id="currentPassword"
            name="currentPassword"
            value={passwordForm.currentPassword}
            onChange={handlePasswordChange}
            placeholder="Enter your current password"
            error={passwordErrors.currentPassword}
            showKey="current"
            label="Current Password"
          />
          <PasswordInput
            id="newPassword"
            name="newPassword"
            value={passwordForm.newPassword}
            onChange={handlePasswordChange}
            placeholder="Enter new password"
            error={passwordErrors.newPassword}
            showKey="newPw"
            label="New Password"
          />
          <PasswordInput
            id="confirmPassword"
            name="confirmPassword"
            value={passwordForm.confirmPassword}
            onChange={handlePasswordChange}
            placeholder="Confirm new password"
            error={passwordErrors.confirmPassword}
            showKey="confirm"
            label="Confirm New Password"
          />

          {/* Password strength indicator */}
          {passwordForm.newPassword && (
            <div style={{ marginBottom: "1.25rem", marginTop: "-0.5rem" }}>
              {(() => {
                const pw = passwordForm.newPassword;
                const hasLen = pw.length >= 8;
                const hasNum = /\d/.test(pw);
                const hasUpper = /[A-Z]/.test(pw);
                const hasSpecial = /[^A-Za-z0-9]/.test(pw);
                const score = [hasLen, hasNum, hasUpper, hasSpecial].filter(Boolean).length;
                const colors = ["#ef4444", "#f59e0b", "#10b981", "#10b981"];
                const labels = ["Weak", "Fair", "Good", "Strong"];
                return (
                  <div>
                    <div
                      style={{
                        display: "flex",
                        gap: "4px",
                        marginBottom: "0.25rem",
                      }}
                    >
                      {[0, 1, 2, 3].map((i) => (
                        <div
                          key={i}
                          style={{
                            flex: 1,
                            height: "4px",
                            borderRadius: "9999px",
                            background: i < score ? colors[score - 1] : "#e5e7eb",
                            transition: "background 0.2s",
                          }}
                        />
                      ))}
                    </div>
                    <p
                      style={{
                        fontSize: "0.75rem",
                        color: score > 0 ? colors[score - 1] : "#9ca3af",
                        margin: 0,
                        fontWeight: 500,
                      }}
                    >
                      {score > 0 ? `${labels[score - 1]} password` : ""}
                    </p>
                  </div>
                );
              })()}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={passwordSaving}
          >
            {passwordSaving ? (
              <>
                <span className="spinner" />
                Updating…
              </>
            ) : (
              "🔒 Update Password"
            )}
          </button>
        </form>
      </Section>

      {/* ── Account Stats ─────────────────────────────────────────────────── */}
      <Section title="Account Overview" subtitle="A quick summary of your account.">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "1rem",
          }}
        >
          {[
            { icon: "👤", label: "Account Name", value: user?.name || "—" },
            { icon: "✉️", label: "Email", value: user?.email || "—" },
            {
              icon: "💱",
              label: "Currency",
              value: CURRENCIES.find((c) => c.code === user?.currency)?.label || user?.currency || "USD",
            },
            {
              icon: "📅",
              label: "Member Since",
              value: joinedDate,
            },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                padding: "1rem",
                borderRadius: "0.625rem",
                background: "#f9fafb",
                border: "1px solid #f3f4f6",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  marginBottom: "0.5rem",
                }}
              >
                <span style={{ fontSize: "1.125rem" }}>{item.icon}</span>
                <p
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    color: "#6b7280",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    margin: 0,
                  }}
                >
                  {item.label}
                </p>
              </div>
              <p
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  color: "#111827",
                  margin: 0,
                  wordBreak: "break-all",
                }}
              >
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </Section>

      {/* ── Danger Zone ───────────────────────────────────────────────────── */}
      <div
        className="card"
        style={{
          borderTop: "3px solid #ef4444",
          marginBottom: "1.5rem",
        }}
      >
        <div style={{ marginBottom: "1.5rem" }}>
          <h2
            style={{
              fontSize: "1rem",
              fontWeight: 700,
              color: "#dc2626",
              margin: "0 0 0.25rem",
            }}
          >
            ⚠️ Danger Zone
          </h2>
          <p style={{ fontSize: "0.8125rem", color: "#6b7280", margin: 0 }}>
            These actions are irreversible. Please proceed with caution.
          </p>
        </div>
        <div style={{ height: "1px", background: "#fee2e2", marginBottom: "1.5rem" }} />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
            padding: "1rem",
            borderRadius: "0.625rem",
            background: "#fff5f5",
            border: "1px solid #fecaca",
          }}
        >
          <div>
            <p
              style={{
                fontSize: "0.875rem",
                fontWeight: 600,
                color: "#991b1b",
                margin: "0 0 0.25rem",
              }}
            >
              Delete Account
            </p>
            <p style={{ fontSize: "0.8125rem", color: "#6b7280", margin: 0 }}>
              Permanently delete your account and all your data. This cannot be undone.
            </p>
          </div>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => setShowDeleteModal(true)}
          >
            🗑️ Delete Account
          </button>
        </div>
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <DeleteModal
          onClose={() => setShowDeleteModal(false)}
          onConfirm={handleDeleteAccount}
          loading={deleteLoading}
        />
      )}
    </div>
  );
};

export default Profile;
