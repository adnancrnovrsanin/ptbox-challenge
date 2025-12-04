import { Routes, Route } from "react-router-dom";
import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Scan, ScanUpdateMessage } from "./types/scan";
import { api } from "./services/api";
import { useWebSocket } from "./hooks/useWebSocket";
import { useAlerts } from "./hooks/useAlerts";
import { Header } from "./components/Header";
import { HomePage } from "./pages/HomePage";
import { ScanDetailPage } from "./pages/ScanDetailPage";
import toast from "react-hot-toast";

function App() {
  const [scans, setScans] = useState<Scan[]>([]);
  const [loading, setLoading] = useState(true);
  const {
    alerts,
    unreadCount,
    addAlert,
    markAsRead,
    markAllAsRead,
    removeAlert,
    clearAll,
  } = useAlerts();

  const handleScanUpdate = useCallback(
    (update: ScanUpdateMessage) => {
      setScans((prev) =>
        prev.map((scan) =>
          scan.id === update.scanId
            ? {
                ...scan,
                status: update.status,
                progress: update.progress,
                resultCount: update.resultCount || scan.resultCount,
              }
            : scan
        )
      );

      // Show toast and add to alerts
      if (update.status === "COMPLETED") {
        toast.success(`Scan completed: Found ${update.resultCount} results`);
        addAlert(
          "success",
          "Scan Completed",
          update.message || `Found ${update.resultCount} results`,
          update.scanId
        );
      } else if (update.status === "FAILED") {
        toast.error(`Scan failed: ${update.message || "Unknown error"}`);
        addAlert(
          "error",
          "Scan Failed",
          update.message || "Unknown error",
          update.scanId
        );
      } else if (update.status === "CANCELLED") {
        toast.error("Scan cancelled");
        addAlert(
          "warning",
          "Scan Cancelled",
          "Scan was cancelled by user",
          update.scanId
        );
      }
    },
    [addAlert]
  );

  const { isConnected } = useWebSocket({ onScanUpdate: handleScanUpdate });

  const fetchScans = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getAllScans();
      setScans(data);
    } catch (error) {
      console.error("Failed to fetch scans:", error);
      toast.error("Failed to load scans");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScans();
  }, [fetchScans]);

  const handleNewScan = useCallback(
    (scan: Scan) => {
      setScans((prev) => [scan, ...prev]);
      toast.success("Scan started!");
      addAlert(
        "info",
        "Scan Started",
        `Started scanning ${scan.domain}`,
        scan.id
      );
    },
    [addAlert]
  );

  const handleDeleteScan = useCallback(async (id: number) => {
    try {
      await api.deleteScan(id);
      setScans((prev) => prev.filter((s) => s.id !== id));
      toast.success("Scan deleted");
    } catch (error) {
      console.error("Failed to delete scan:", error);
      toast.error("Failed to delete scan");
    }
  }, []);

  return (
    <div className="min-h-screen bg-cyber-dark">
      <Header
        isConnected={isConnected}
        alerts={alerts}
        unreadCount={unreadCount}
        onMarkAsRead={markAsRead}
        onMarkAllAsRead={markAllAsRead}
        onRemoveAlert={removeAlert}
        onClearAlerts={clearAll}
      />

      <main className="container mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          <Routes>
            <Route
              path="/"
              element={
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <HomePage
                    scans={scans}
                    loading={loading}
                    onNewScan={handleNewScan}
                    onDeleteScan={handleDeleteScan}
                    onRefresh={fetchScans}
                  />
                </motion.div>
              }
            />
            <Route
              path="/scan/:id"
              element={
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <ScanDetailPage />
                </motion.div>
              }
            />
          </Routes>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;
