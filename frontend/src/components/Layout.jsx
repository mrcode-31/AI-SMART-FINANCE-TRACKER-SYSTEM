import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import Navbar from "./Navbar.jsx";

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="main-layout">
      {/* ── Sidebar ───────────────────────────────────────────── */}
      <Sidebar open={sidebarOpen} onClose={closeSidebar} />

      {/* ── Main content area ─────────────────────────────────── */}
      <div className="main-content">
        {/* Sticky top navbar */}
        <Navbar onMenuToggle={toggleSidebar} />

        {/* Page content */}
        <main
          style={{
            flex: 1,
            padding: "1.75rem 1.5rem",
            maxWidth: "1400px",
            width: "100%",
            margin: "0 auto",
          }}
        >
          <div className="page-enter">
            <Outlet />
          </div>
        </main>

        {/* Footer */}
        <footer
          style={{
            padding: "1rem 1.5rem",
            borderTop: "1px solid #e5e7eb",
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontSize: "0.75rem",
              color: "#9ca3af",
              margin: 0,
            }}
          >
            © {new Date().getFullYear()} Smart Finance Tracker — Built with ❤️
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Layout;
