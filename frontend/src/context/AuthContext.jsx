import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import axiosInstance from "../api/axiosInstance";
import { toast } from "react-toastify";

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true); // true while rehydrating from localStorage

  // ── Rehydrate auth state from localStorage on mount ──────────────────────
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        // Corrupted storage — clean up
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    }

    setLoading(false);
  }, []);

  // ── Persist helpers ───────────────────────────────────────────────────────
  const persistAuth = useCallback((tokenValue, userData) => {
    localStorage.setItem("token", tokenValue);
    localStorage.setItem("user", JSON.stringify(userData));
    setToken(tokenValue);
    setUser(userData);
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  }, []);

  // ── Register ──────────────────────────────────────────────────────────────
  const register = useCallback(
    async ({ name, email, password }) => {
      try {
        const { data } = await axiosInstance.post("/auth/register", {
          name,
          email,
          password,
        });

        if (data.success) {
          persistAuth(data.data.token, data.data.user);
          toast.success(`Welcome, ${data.data.user.name}! 🎉`);
          return { success: true };
        }

        return { success: false, message: data.message };
      } catch (error) {
        // Network error — backend not reachable
        if (!error.response) {
          const message =
            "Cannot connect to the server. Make sure the backend is running on port 5000.";
          toast.error(message);
          return { success: false, message };
        }
        const message =
          error.response?.data?.message ||
          "Registration failed. Please try again.";
        return { success: false, message };
      }
    },
    [persistAuth],
  );

  // ── Login ─────────────────────────────────────────────────────────────────
  const login = useCallback(
    async ({ email, password }) => {
      try {
        const { data } = await axiosInstance.post("/auth/login", {
          email,
          password,
        });

        if (data.success) {
          persistAuth(data.data.token, data.data.user);
          toast.success(`Welcome back, ${data.data.user.name}!`);
          return { success: true };
        }

        return { success: false, message: data.message };
      } catch (error) {
        // Network error — backend not reachable
        if (!error.response) {
          const message =
            "Cannot connect to the server. Make sure the backend is running on port 5000.";
          toast.error(message);
          return { success: false, message };
        }
        const message =
          error.response?.data?.message ||
          "Login failed. Please check your credentials.";
        return { success: false, message };
      }
    },
    [persistAuth],
  );

  // ── Logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
    clearAuth();
    toast.info("You have been logged out.");
  }, [clearAuth]);

  // ── Refresh user from server (after profile update) ───────────────────────
  const refreshUser = useCallback(async () => {
    try {
      const { data } = await axiosInstance.get("/auth/me");
      if (data.success) {
        const updatedUser = data.data;
        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));
        return { success: true, user: updatedUser };
      }
      return { success: false };
    } catch {
      return { success: false };
    }
  }, []);

  // ── Update local user state (after profile edits) ─────────────────────────
  const updateUser = useCallback((updatedFields) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...updatedFields };
      localStorage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ── Computed helpers ──────────────────────────────────────────────────────
  const isAuthenticated = Boolean(token && user);

  const getInitials = useCallback(() => {
    if (!user?.name) return "?";
    return user.name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }, [user]);

  // ── Context value ─────────────────────────────────────────────────────────
  const value = {
    user,
    token,
    loading,
    isAuthenticated,
    register,
    login,
    logout,
    refreshUser,
    updateUser,
    getInitials,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
