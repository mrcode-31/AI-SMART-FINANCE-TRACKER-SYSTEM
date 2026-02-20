import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");

  const validate = () => {
    const errs = {};
    if (!form.email.trim()) {
      errs.email = "Email is required.";
    } else if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      errs.email = "Please enter a valid email address.";
    }
    if (!form.password) {
      errs.password = "Password is required.";
    }
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    if (serverError) setServerError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    setServerError("");

    const result = await login({ email: form.email, password: form.password });

    if (result.success) {
      navigate("/dashboard");
    } else {
      setServerError(result.message || "Login failed. Please try again.");
    }

    setLoading(false);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4c1d95 100%)",
      }}
    >
      {/* ── Left panel (branding) — hidden on small screens ── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "3rem",
          color: "#ffffff",
        }}
        className="auth-left-panel"
      >
        <style>{`
          @media (max-width: 767px) { .auth-left-panel { display: none !important; } }
        `}</style>

        <div style={{ maxWidth: "400px", textAlign: "center" }}>
          <div
            style={{
              width: "5rem",
              height: "5rem",
              borderRadius: "1.25rem",
              background: "rgba(255,255,255,0.12)",
              backdropFilter: "blur(10px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "2.5rem",
              margin: "0 auto 1.75rem",
              border: "1px solid rgba(255,255,255,0.2)",
            }}
          >
            💰
          </div>
          <h1
            style={{
              fontSize: "2rem",
              fontWeight: 800,
              marginBottom: "0.75rem",
              lineHeight: 1.2,
            }}
          >
            Smart Finance Tracker
          </h1>
          <p
            style={{
              fontSize: "1rem",
              opacity: 0.7,
              lineHeight: 1.6,
              marginBottom: "2.5rem",
            }}
          >
            Take control of your money with AI-powered insights, smart budgeting,
            and real-time spending analytics.
          </p>

          {/* Feature pills */}
          {[
            { icon: "📊", text: "Visual spending analytics" },
            { icon: "🎯", text: "Smart monthly budgets" },
            { icon: "🤖", text: "AI-powered predictions" },
            { icon: "📧", text: "Budget alert emails" },
          ].map(({ icon, text }) => (
            <div
              key={text}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.875rem",
                padding: "0.75rem 1rem",
                borderRadius: "0.75rem",
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.12)",
                marginBottom: "0.625rem",
                textAlign: "left",
              }}
            >
              <span style={{ fontSize: "1.25rem", flexShrink: 0 }}>{icon}</span>
              <span style={{ fontSize: "0.9rem", opacity: 0.85 }}>{text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right panel (form) ────────────────────────────── */}
      <div
        style={{
          width: "100%",
          maxWidth: "480px",
          background: "#ffffff",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "2.5rem 2rem",
          overflowY: "auto",
        }}
      >
        <div style={{ width: "100%", maxWidth: "380px" }}>
          {/* Header */}
          <div style={{ marginBottom: "2rem" }}>
            <div
              style={{
                width: "2.75rem",
                height: "2.75rem",
                borderRadius: "0.75rem",
                background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.375rem",
                marginBottom: "1.25rem",
              }}
            >
              💰
            </div>
            <h2
              style={{
                fontSize: "1.5rem",
                fontWeight: 700,
                color: "#111827",
                marginBottom: "0.375rem",
              }}
            >
              Welcome back
            </h2>
            <p style={{ fontSize: "0.875rem", color: "#6b7280" }}>
              Sign in to your account to continue
            </p>
          </div>

          {/* Server error */}
          {serverError && (
            <div
              style={{
                padding: "0.75rem 1rem",
                borderRadius: "0.5rem",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#dc2626",
                fontSize: "0.875rem",
                marginBottom: "1.25rem",
                display: "flex",
                alignItems: "flex-start",
                gap: "0.5rem",
              }}
            >
              <span style={{ flexShrink: 0 }}>⚠️</span>
              <span>{serverError}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate>
            {/* Email */}
            <div style={{ marginBottom: "1.125rem" }}>
              <label className="label" htmlFor="email">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className={`input${errors.email ? " input-error" : ""}`}
                disabled={loading}
              />
              {errors.email && (
                <p className="error-text">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            <div style={{ marginBottom: "1.5rem" }}>
              <label className="label" htmlFor="password">
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className={`input${errors.password ? " input-error" : ""}`}
                  style={{ paddingRight: "2.75rem" }}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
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
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
              {errors.password && (
                <p className="error-text">{errors.password}</p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-lg"
              style={{ width: "100%", marginBottom: "1.25rem" }}
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          {/* Divider */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              marginBottom: "1.25rem",
            }}
          >
            <div style={{ flex: 1, height: "1px", background: "#e5e7eb" }} />
            <span style={{ fontSize: "0.75rem", color: "#9ca3af" }}>
              Don't have an account?
            </span>
            <div style={{ flex: 1, height: "1px", background: "#e5e7eb" }} />
          </div>

          {/* Register link */}
          <Link
            to="/register"
            style={{
              display: "block",
              textAlign: "center",
              padding: "0.625rem 1.25rem",
              borderRadius: "0.5rem",
              border: "1px solid #d1d5db",
              fontSize: "0.875rem",
              fontWeight: 500,
              color: "#374151",
              textDecoration: "none",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#f9fafb";
              e.currentTarget.style.borderColor = "#9ca3af";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.borderColor = "#d1d5db";
            }}
          >
            Create a new account
          </Link>

          <p
            style={{
              textAlign: "center",
              fontSize: "0.75rem",
              color: "#9ca3af",
              marginTop: "2rem",
            }}
          >
            © {new Date().getFullYear()} Smart Finance Tracker
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
