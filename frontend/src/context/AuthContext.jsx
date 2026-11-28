
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    setUser(null);
  };

  const saveSession = async (data) => {
    localStorage.setItem("access_token", data.access);
    localStorage.setItem("refresh_token", data.refresh);

    // Get the actual username and role from Django.
    const response = await api.get("auth/profile/");
    const profile = response.data;

    if (!["customer", "admin"].includes(profile.role)) {
      clearSession();
      throw new Error("Unable to verify your account.");
    }

    localStorage.setItem("user_role", profile.role);
    setUser(profile);

    return profile;
  };

  const customerLogin = async (credentials) => {
    const { data } = await api.post("auth/login/", credentials);
    return await saveSession(data);
  };

  const adminLogin = async (credentials) => {
    const { data } = await api.post("auth/admin/login/", credentials);
    return await saveSession(data);
  };

  const register = async (formData) => {
    const { data } = await api.post("auth/register/", formData);
    return data;
  };

  const logout = () => {
    clearSession();
  };

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem("access_token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await api.get("auth/profile/");

        if (!["customer", "admin"].includes(data.role)) {
          throw new Error("Invalid account role");
        }

        setUser(data);
        localStorage.setItem("user_role", data.role);
      } catch {
        clearSession();
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        customerLogin,
        adminLogin,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
