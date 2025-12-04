import { Link } from "react-router-dom";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Wifi,
  WifiOff,
  Bell,
  BellDot,
  X,
  Check,
  CheckCheck,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { Alert } from "../types/scan";

interface HeaderProps {
  isConnected: boolean;
  alerts: Alert[];
  unreadCount: number;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onRemoveAlert: (id: string) => void;
  onClearAlerts: () => void;
}

export function Header({
  isConnected,
  alerts,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
  onRemoveAlert,
  onClearAlerts,
}: HeaderProps) {
  const [showAlerts, setShowAlerts] = useState(false);

  const formatTime = (date: Date) => {
    const d = new Date(date);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getAlertColor = (type: Alert["type"]) => {
    switch (type) {
      case "success":
        return "text-green-400 bg-green-400/10";
      case "error":
        return "text-red-400 bg-red-400/10";
      case "warning":
        return "text-yellow-400 bg-yellow-400/10";
      default:
        return "text-blue-400 bg-blue-400/10";
    }
  };

  return (
    <header className="glass border-b border-slate-700/50 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative">
              <Search className="w-8 h-8 text-cyber-accent group-hover:animate-pulse" />
              <div className="absolute inset-0 bg-cyber-accent/20 rounded-full blur-lg group-hover:bg-cyber-accent/30 transition-all" />
            </div>
            <div>
              <h1 className="text-xl font-bold gradient-text">OSINT Scanner</h1>
              <p className="text-xs text-slate-400">
                Domain Intelligence Gathering
              </p>
            </div>
          </Link>

          {/* Right side */}
          <div className="flex items-center gap-4">
            {/* Connection Status */}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm ${
                isConnected
                  ? "bg-green-500/10 text-green-400"
                  : "bg-red-500/10 text-red-400"
              }`}
            >
              {isConnected ? (
                <>
                  <Wifi className="w-4 h-4" />
                  <span className="hidden sm:inline">Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4" />
                  <span className="hidden sm:inline">Disconnected</span>
                </>
              )}
            </div>

            {/* Alerts */}
            <div className="relative">
              <button
                onClick={() => setShowAlerts(!showAlerts)}
                className="relative p-2 rounded-lg hover:bg-slate-700/50 transition-colors"
              >
                {unreadCount > 0 ? (
                  <BellDot className="w-5 h-5 text-cyber-accent" />
                ) : (
                  <Bell className="w-5 h-5 text-slate-400" />
                )}
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-cyber-accent text-cyber-dark text-xs font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {/* Alerts Dropdown */}
              <AnimatePresence>
                {showAlerts && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-80 glass rounded-xl shadow-2xl overflow-hidden"
                  >
                    <div className="p-3 border-b border-slate-700/50 flex items-center justify-between">
                      <h3 className="font-semibold">Notifications</h3>
                      <div className="flex items-center gap-1">
                        {unreadCount > 0 && (
                          <button
                            onClick={onMarkAllAsRead}
                            className="p-1.5 rounded hover:bg-slate-700/50 text-slate-400 hover:text-white transition-colors"
                            title="Mark all as read"
                          >
                            <CheckCheck className="w-4 h-4" />
                          </button>
                        )}
                        {alerts.length > 0 && (
                          <button
                            onClick={onClearAlerts}
                            className="p-1.5 rounded hover:bg-slate-700/50 text-slate-400 hover:text-white transition-colors"
                            title="Clear all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="max-h-80 overflow-y-auto">
                      {alerts.length === 0 ? (
                        <div className="p-6 text-center text-slate-400">
                          <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p>No notifications</p>
                        </div>
                      ) : (
                        alerts.slice(0, 10).map((alert) => (
                          <div
                            key={alert.id}
                            className={`p-3 border-b border-slate-700/30 hover:bg-slate-700/30 transition-colors ${
                              !alert.read ? "bg-slate-700/20" : ""
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className={`mt-0.5 p-1 rounded ${getAlertColor(
                                  alert.type
                                )}`}
                              >
                                <div className="w-2 h-2 rounded-full bg-current" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="font-medium text-sm truncate">
                                    {alert.title}
                                  </h4>
                                  <span className="text-xs text-slate-500 whitespace-nowrap">
                                    {formatTime(alert.timestamp)}
                                  </span>
                                </div>
                                <p className="text-sm text-slate-400 mt-0.5 line-clamp-2">
                                  {alert.message}
                                </p>
                                <div className="flex items-center gap-2 mt-2">
                                  {alert.scanId && (
                                    <Link
                                      to={`/scan/${alert.scanId}`}
                                      onClick={() => setShowAlerts(false)}
                                      className="text-xs text-cyber-accent hover:underline flex items-center gap-1"
                                    >
                                      View scan{" "}
                                      <ExternalLink className="w-3 h-3" />
                                    </Link>
                                  )}
                                  {!alert.read && (
                                    <button
                                      onClick={() => onMarkAsRead(alert.id)}
                                      className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1"
                                    >
                                      <Check className="w-3 h-3" /> Mark read
                                    </button>
                                  )}
                                  <button
                                    onClick={() => onRemoveAlert(alert.id)}
                                    className="text-xs text-slate-500 hover:text-red-400 ml-auto flex items-center gap-1"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
