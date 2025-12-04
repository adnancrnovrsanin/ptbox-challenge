import { useEffect, useState, useCallback } from "react";
import { Alert } from "../types/scan";

const STORAGE_KEY = "osint_alerts";
const MAX_ALERTS = 50;

export function useAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    setUnreadCount(alerts.filter((a) => !a.read).length);
  }, [alerts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
    } catch (e) {
      console.error("Failed to save alerts:", e);
    }
  }, [alerts]);

  const addAlert = useCallback(
    (type: Alert["type"], title: string, message: string, scanId?: number) => {
      const newAlert: Alert = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type,
        title,
        message,
        timestamp: new Date(),
        read: false,
        scanId,
      };

      setAlerts((prev) => [newAlert, ...prev].slice(0, MAX_ALERTS));
      return newAlert;
    },
    []
  );

  const markAsRead = useCallback((id: string) => {
    setAlerts((prev) =>
      prev.map((alert) => (alert.id === id ? { ...alert, read: true } : alert))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setAlerts((prev) => prev.map((alert) => ({ ...alert, read: true })));
  }, []);

  const removeAlert = useCallback((id: string) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setAlerts([]);
  }, []);

  return {
    alerts,
    unreadCount,
    addAlert,
    markAsRead,
    markAllAsRead,
    removeAlert,
    clearAll,
  };
}
