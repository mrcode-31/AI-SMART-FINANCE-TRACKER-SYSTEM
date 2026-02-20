import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const NAV_ITEMS = [
  { path: "/dashboard",    label: "Dashboard",     icon: "📊" },
  { path: "/transactions", label: "Transactions",  icon: "💸" },
  { path: "/budget",       label: "Budget",        icon: "🎯" },
  { path: "/ai-insights",  label: "AI Insights",   icon: "🤖" },
  { path: "/profile",      label: "Profile",       icon: "👤" },
];

const Sidebar = ({ open, onClose }) => {
  const { user, logout, getInitials } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      {/* Mobile overlay */}
      <div
        className={`sidebar-overlay${open ? " active" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sidebar panel */}
      <aside className={`sidebar${open ? "" : " sidebar-collapsed"}`}>
        {/* ── Logo / Brand ─────────────────────────────────────── */}
        <div
          style={{
            padding: "1.5rem 1.25rem 1rem",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}
          >
            <div
              style={{
                width: "2.25rem",
                height: "2.25rem",
                borderRadius: "0.625rem",
                background: "linear-gradient(135deg, #818cf8, #a78bfa)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.1rem",
                flexShrink: 0,
              }}
            >
              💰
            </div>
            <div>
              <p
                style={{
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "0.9375rem",
                  lineHeight: 1.2,
                  margin: 0,
                }}
              >
                Finance Tracker
              </p>
              <p
                style={{
                  color: "rgba(255,255,255,0.45)",
                  fontSize: "0.7rem",
                  margin: 0,
                }}
              >
                Smart Money Manager
              </p>
            </div>
          </div>
        </div>

        {/* ── Nav links ────────────────────────────────────────── */}
        <nav
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "0.75rem 0.75rem",
          }}
        >
          <p
            style={{
              color: "rgba(255,255,255,0.3)",
              fontSize: "0.6875rem",
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              padding: "0.25rem 0.5rem 0.625rem",
              margin: 0,
            }}
          >
            Main Menu
          </p>

          {NAV_ITEMS.map(({ path, label, icon }) => (
            <NavLink
              key={path}
              to={path}
              onClick={onClose}
              style={({ isActive }) => ({
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.625rem 0.875rem",
                borderRadius: "0.625rem",
                marginBottom: "0.125rem",
                color: isActive ? "#ffffff" : "rgba(255,255,255,0.55)",
                background: isActive
                  ? "rgba(129,140,248,0.22)"
                  : "transparent",
                fontWeight: isActive ? 600 : 400,
                fontSize: "0.875rem",
                textDecoration: "none",
                transition: "all 0.15s ease",
                borderLeft: isActive
                  ? "3px solid #818cf8"
                  : "3px solid transparent",
              })}
            >
              <span style={{ fontSize: "1.1rem", lineHeight: 1 }}>{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* ── User card + Logout ───────────────────────────────── */}
        <div
          style={{
            padding: "0.875rem 1rem",
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {/* User info */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              padding: "0.625rem 0.75rem",
              borderRadius: "0.625rem",
              background: "rgba(255,255,255,0.06)",
              marginBottom: "0.5rem",
            }}
          >
            {/* Avatar */}
            {user?.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user.name}
                style={{
                  width: "2rem",
                  height: "2rem",
                  borderRadius: "50%",
                  objectFit: "cover",
                  flexShrink: 0,
                }}
              />
            ) : (
              <div
                style={{
                  width: "2rem",
                  height: "2rem",
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #818cf8, #a78bfa)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: "#fff",
                  flexShrink: 0,
                }}
              >
                {getInitials()}
              </div>
            )}

            {/* Name / email */}
            <div style={{ overflow: "hidden", flex: 1 }}>
              <p
                style={{
                  color: "#ffffff",
                  fontSize: "0.8125rem",
                  fontWeight: 600,
                  margin: 0,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {user?.name || "User"}
              </p>
              <p
                style={{
                  color: "rgba(255,255,255,0.4)",
                  fontSize: "0.6875rem",
                  margin: 0,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {user?.email || ""}
              </p>
            </div>
          </div>

          {/* Logout button */}
          <button
            onClick={handleLogout}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: "0.625rem",
              padding: "0.5rem 0.875rem",
              borderRadius: "0.5rem",
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "rgba(255,255,255,0.55)",
              fontSize: "0.8125rem",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(239,68,68,0.15)";
              e.currentTarget.style.borderColor = "rgba(239,68,68,0.4)";
              e.currentTarget.style.color = "#fca5a5";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)";
              e.currentTarget.style.color = "rgba(255,255,255,0.55)";
            }}
          >
            <span>🚪</span>
            <span>Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
