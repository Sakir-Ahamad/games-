import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [linkedProfile, setLinkedProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLinkedProfile(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.me();
      setUser(data.user);
      setLinkedProfile(data.linkedProfile || null);
    } catch {
      setToken(null);
      setUser(null);
      setLinkedProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = useCallback(async (username, password, role) => {
    const data = await api.login(username, password, role);
    setToken(data.token);
    setUser(data.user);
    try {
      const meData = await api.me();
      setLinkedProfile(meData.linkedProfile || null);
    } catch {
      setLinkedProfile(null);
    }
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setLinkedProfile(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, linkedProfile, loading, login, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
