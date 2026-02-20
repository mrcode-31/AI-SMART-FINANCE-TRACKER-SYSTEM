import { useAuth } from "../context/AuthContext.jsx";
import { useLocation } from "react-router-dom";

const PAGE_TITLES = {
  "/dashboard":    { title: "Dashboard",    subtitle: "Your financial overview" },
  "/transactions": { title: "Transactions", subtitle: "Track your income & expenses" },
  "/budget":       { title: "Budget",       subtitle: "Manage your spending limits" },
  "/ai-insights":  { title: "AI Insights",  subtitle: "Smart financial predictions" },
  "/profile":      { title: "Profile",      subtitle: "Manage your account" },
};

const Navbar = ({ onMenuToggle }) => {
  const { user, getInitials } = useAuth();
  const location = useLocation();

  const pageInfo = PAGE_TITLES[location.pathname] || {
    title: "Smart Finance Tracker",
    subtitle: "",
  };

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    month:   "long",
    day:     "numeric",
    year:    "numeric",
  });

  return (
    <header
      style={{
        position:        "sticky",
        top:             0,
        zIndex:          30,
        background:      "#ffffff",
        borderBottom:    "1px solid #e5e7eb",
        padding:         "0 1.5rem",
        height:          "64px",
        display:         "flex",
        alignItems:      "center",
        justifyContent:  "space-between",
        gap:             "1rem",
        boxShadow:       "0 1px 3px rgba(0,0,0,0.06)",
      }}
    >
      {/* ── Left: hamburger + page title ─────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.875rem", minWidth: 0 }}>
        {/* Hamburger — only visible on mobile (< 1024px) */}
        <button
          onClick={onMenuToggle}
          aria-label="Toggle navigation menu"
          style={{
            display:        "flex",
            flexDirection:  "column",
            gap:            "5px",
            padding:        "0.375rem",
            borderRadius:   "0.5rem",
            background:     "transparent",
            border:         "none",
            cursor:         "pointer",
            flexShrink:     0,
          }}
          className="lg-hidden"
        >
          <style>{`
            @media (min-width: 1024px) { .lg-hidden { display: none !important; } }
          `}</style>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                display:      "block",
                width:        "20px",
                height:       "2px",
                background:   "#374151",
                borderRadius: "9999px",
                transition:   "background 0.15s",
              }}
            />
          ))}
        </button>

        {/* Page title */}
        <div style={{ minWidth: 0 }}>
          <h1
            style={{
              fontSize:     "1.0625rem",
              fontWeight:   700,
              color:        "#111827",
              margin:       0,
              whiteSpace:   "nowrap",
              overflow:     "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {pageInfo.title}
          </h1>
          {pageInfo.subtitle && (
            <p
              style={{
                fontSize:   "0.75rem",
                color:      "#9ca3af",
                margin:     0,
                whiteSpace: "nowrap",
              }}
            >
              {pageInfo.subtitle}
            </p>
          )}
        </div>
      </div>

      {/* ── Right: date + user avatar ─────────────────────────────── */}
      <div
        style={{
          display:    "flex",
          alignItems: "center",
          gap:        "1rem",
          flexShrink: 0,
        }}
      >
        {/* Date — hidden on small screens */}
        <p
          style={{
            fontSize:  "0.8125rem",
            color:     "#9ca3af",
            margin:    0,
            whiteSpace: "nowrap",
          }}
          className="date-hidden"
        >
          <style>{`
            @media (max-width: 640px) { .date-hidden { display: none !important; } }
          `}</style>
          {dateStr}
        </p>

        {/* Divider */}
        <div
          style={{
            width:      "1px",
            height:     "28px",
            background: "#e5e7eb",
            flexShrink: 0,
          }}
          className="date-hidden"
        />

        {/* Currency badge */}
        <span
          style={{
            display:      "inline-flex",
            alignItems:   "center",
            padding:      "0.2rem 0.625rem",
            borderRadius: "9999px",
            background:   "#ede9fe",
            color:        "#5b21b6",
            fontSize:     "0.75rem",
            fontWeight:   600,
          }}
        >
          {user?.currency || "USD"}
        </span>

        {/* User avatar */}
        <div
          style={{
            display:    "flex",
            alignItems: "center",
            gap:        "0.625rem",
            cursor:     "pointer",
          }}
        >
          {user?.profilePicture ? (
            <img
              src={user.profilePicture}
              alt={user.name}
              style={{
                width:        "2.125rem",
                height:       "2.125rem",
                borderRadius: "50%",
                objectFit:    "cover",
                border:       "2px solid #e5e7eb",
              }}
            />
          ) : (
            <div
              style={{
                width:           "2.125rem",
                height:          "2.125rem",
                borderRadius:    "50%",
                background:      "linear-gradient(135deg, #4f46e5, #7c3aed)",
                display:         "flex",
                alignItems:      "center",
                justifyContent:  "center",
                fontSize:        "0.75rem",
                fontWeight:      700,
                color:           "#ffffff",
                border:          "2px solid #e5e7eb",
                userSelect:      "none",
              }}
            >
              {getInitials()}
            </div>
          )}

          <div className="date-hidden">
            <p
              style={{
                fontSize:     "0.8125rem",
                fontWeight:   600,
                color:        "#111827",
                margin:       0,
                whiteSpace:   "nowrap",
                maxWidth:     "120px",
                overflow:     "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {user?.name || "User"}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
