import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";

import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Transactions from "./pages/Transactions.jsx";
import Budget from "./pages/Budget.jsx";
import AIInsights from "./pages/AIInsights.jsx";
import Profile from "./pages/Profile.jsx";
import Layout from "./components/Layout.jsx";

// Redirects authenticated users away from auth pages
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <FullPageSpinner />;
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
};

// Redirects unauthenticated users to login
const PrivateRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <FullPageSpinner />;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const FullPageSpinner = () => (
  <div
    style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#f9fafb",
    }}
  >
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "1rem",
      }}
    >
      <div
        style={{
          width: "2.5rem",
          height: "2.5rem",
          borderRadius: "50%",
          border: "3px solid #e5e7eb",
          borderTopColor: "#4f46e5",
          animation: "spin 0.7s linear infinite",
        }}
      />
      <p style={{ color: "#6b7280", fontSize: "0.875rem" }}>Loading…</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  </div>
);

export default function App() {
  return (
    <Routes>
      {/* ── Public routes ───────────────────────────────────── */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* ── Protected routes (inside shared Layout) ─────────── */}
      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        {/* Default → Dashboard */}
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="budget" element={<Budget />} />
        <Route path="ai-insights" element={<AIInsights />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* ── 404 catch-all ───────────────────────────────────── */}
      <Route
        path="*"
        element={
          <div
            style={{
              minHeight: "100vh",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: "#f9fafb",
              gap: "1rem",
            }}
          >
            <p style={{ fontSize: "4rem", margin: 0 }}>🔍</p>
            <h1 style={{ fontSize: "1.5rem", color: "#111827", margin: 0 }}>
              Page Not Found
            </h1>
            <p style={{ color: "#6b7280", fontSize: "0.875rem" }}>
              The page you're looking for doesn't exist.
            </p>
            <a
              href="/dashboard"
              style={{
                marginTop: "0.5rem",
                padding: "0.5rem 1.5rem",
                background: "#4f46e5",
                color: "#fff",
                borderRadius: "0.5rem",
                textDecoration: "none",
                fontSize: "0.875rem",
                fontWeight: 500,
              }}
            >
              Go to Dashboard
            </a>
          </div>
        }
      />
    </Routes>
  );
}
