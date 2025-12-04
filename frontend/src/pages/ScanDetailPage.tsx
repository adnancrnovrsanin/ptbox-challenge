import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Globe,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Ban,
  RefreshCw,
  Copy,
  CheckCheck,
  Terminal,
  ChevronDown,
  Mail,
  Server,
  Link as LinkIcon,
  ExternalLink,
  Network,
} from "lucide-react";
import { api } from "../services/api";
import {
  ScanDetail,
  ScanStatus,
  ResultType,
  ScanResult,
  ScanUpdateMessage,
} from "../types/scan";
import { useWebSocket } from "../hooks/useWebSocket";
import toast from "react-hot-toast";

export function ScanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [scan, setScan] = useState<ScanDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRawOutput, setShowRawOutput] = useState(false);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const [activeResultTab, setActiveResultTab] = useState<ResultType | "ALL">(
    "ALL"
  );

  const handleScanUpdate = useCallback(
    (update: ScanUpdateMessage) => {
      if (update.scanId === Number(id)) {
        setScan((prev) =>
          prev
            ? {
                ...prev,
                status: update.status,
                progress: update.progress,
              }
            : null
        );

        if (update.status === "COMPLETED" || update.status === "FAILED") {
          // Refresh to get full results
          fetchScan();
        }
      }
    },
    [id]
  );

  useWebSocket({ onScanUpdate: handleScanUpdate, scanId: Number(id) });

  const fetchScan = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await api.getScanById(Number(id));
      setScan(data);
    } catch (error) {
      console.error("Failed to fetch scan:", error);
      toast.error("Failed to load scan details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchScan();
  }, [fetchScan]);

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedValue(text);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedValue(null), 2000);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const getDuration = () => {
    if (!scan?.endTime) return null;
    const start = new Date(scan.startTime).getTime();
    const end = new Date(scan.endTime).getTime();
    const seconds = Math.floor((end - start) / 1000);
    if (seconds < 60) return `${seconds} seconds`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const getStatusConfig = (status: ScanStatus) => {
    switch (status) {
      case "COMPLETED":
        return {
          icon: CheckCircle2,
          color: "text-green-400",
          bg: "bg-green-400/10",
          label: "Completed",
        };
      case "FAILED":
        return {
          icon: XCircle,
          color: "text-red-400",
          bg: "bg-red-400/10",
          label: "Failed",
        };
      case "CANCELLED":
        return {
          icon: Ban,
          color: "text-yellow-400",
          bg: "bg-yellow-400/10",
          label: "Cancelled",
        };
      case "RUNNING":
        return {
          icon: Loader2,
          color: "text-blue-400",
          bg: "bg-blue-400/10",
          label: "Running",
        };
      default:
        return {
          icon: Clock,
          color: "text-slate-400",
          bg: "bg-slate-400/10",
          label: "Pending",
        };
    }
  };

  const getResultIcon = (type: ResultType) => {
    switch (type) {
      case "SUBDOMAIN":
        return Globe;
      case "EMAIL":
        return Mail;
      case "IP_ADDRESS":
        return Server;
      case "URL":
        return LinkIcon;
      case "LINKEDIN":
        return ExternalLink;
      case "ASN":
        return Network;
      default:
        return Globe;
    }
  };

  const getResultColor = (type: ResultType) => {
    switch (type) {
      case "SUBDOMAIN":
        return "text-blue-400 bg-blue-400/10";
      case "EMAIL":
        return "text-purple-400 bg-purple-400/10";
      case "IP_ADDRESS":
        return "text-green-400 bg-green-400/10";
      case "URL":
        return "text-yellow-400 bg-yellow-400/10";
      case "LINKEDIN":
        return "text-cyan-400 bg-cyan-400/10";
      case "ASN":
        return "text-orange-400 bg-orange-400/10";
      default:
        return "text-slate-400 bg-slate-400/10";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-cyber-accent animate-spin" />
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="text-center py-20">
        <XCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Scan not found</h2>
        <p className="text-slate-400 mb-6">
          The scan you're looking for doesn't exist.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const status = getStatusConfig(scan.status);
  const StatusIcon = status.icon;
  const duration = getDuration();

  const allResults: ScanResult[] = [
    ...scan.results.subdomains,
    ...scan.results.emails,
    ...scan.results.ipAddresses,
    ...scan.results.urls,
    ...scan.results.asns,
    ...scan.results.linkedinProfiles,
    ...scan.results.other,
  ];

  const filteredResults =
    activeResultTab === "ALL"
      ? allResults
      : allResults.filter((r) => r.type === activeResultTab);

  const resultTabs = [
    { id: "ALL" as const, label: "All", count: allResults.length },
    {
      id: "SUBDOMAIN" as const,
      label: "Subdomains",
      count: scan.results.subdomains.length,
    },
    {
      id: "EMAIL" as const,
      label: "Emails",
      count: scan.results.emails.length,
    },
    {
      id: "IP_ADDRESS" as const,
      label: "IPs",
      count: scan.results.ipAddresses.length,
    },
    { id: "URL" as const, label: "URLs", count: scan.results.urls.length },
    {
      id: "LINKEDIN" as const,
      label: "LinkedIn",
      count: scan.results.linkedinProfiles.length,
    },
    { id: "ASN" as const, label: "ASNs", count: scan.results.asns.length },
  ].filter((t) => t.id === "ALL" || t.count > 0);

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-2xl p-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-xl ${status.bg}`}>
              <StatusIcon
                className={`w-8 h-8 ${status.color} ${
                  scan.status === "RUNNING" ? "animate-spin" : ""
                }`}
              />
            </div>
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Globe className="w-6 h-6 text-slate-400" />
                {scan.domain}
              </h1>
              <div className="flex items-center gap-3 mt-1">
                <span
                  className={`text-sm px-3 py-1 rounded-full ${status.bg} ${status.color}`}
                >
                  {status.label}
                </span>
                <span className="text-sm text-slate-400">
                  {scan.tool === "THE_HARVESTER" ? "theHarvester" : "Amass"}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={fetchScan}
            className="p-2 rounded-lg hover:bg-slate-700/50 transition-colors self-start"
            title="Refresh"
          >
            <RefreshCw className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* Progress bar for running scans */}
        {scan.status === "RUNNING" && (
          <div className="mt-6">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-slate-400">Progress</span>
              <span className="text-cyber-accent font-medium">
                {scan.progress}%
              </span>
            </div>
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full progress-bar"
                initial={{ width: 0 }}
                animate={{ width: `${scan.progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        )}

        {/* Time Info */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-700/50">
          <div>
            <span className="text-xs text-slate-500 block">Start Time</span>
            <span className="text-sm">{formatDate(scan.startTime)}</span>
          </div>
          <div>
            <span className="text-xs text-slate-500 block">End Time</span>
            <span className="text-sm">
              {scan.endTime ? formatDate(scan.endTime) : "—"}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-500 block">Duration</span>
            <span className="text-sm">{duration || "—"}</span>
          </div>
          <div>
            <span className="text-xs text-slate-500 block">Results Found</span>
            <span className="text-sm font-semibold text-cyber-accent">
              {scan.results.totalCount}
            </span>
          </div>
        </div>

        {/* Error Message */}
        {scan.errorMessage && (
          <div className="mt-4 p-4 bg-red-400/10 border border-red-400/30 rounded-xl">
            <p className="text-sm text-red-400">{scan.errorMessage}</p>
          </div>
        )}
      </motion.div>

      {/* Results */}
      {scan.results.totalCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-2xl overflow-hidden"
        >
          <div className="p-6 border-b border-slate-700/50">
            <h2 className="text-lg font-semibold">Results</h2>

            {/* Tabs */}
            <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
              {resultTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveResultTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeResultTab === tab.id
                      ? "bg-cyber-accent text-cyber-dark"
                      : "bg-slate-700/50 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`ml-1.5 px-1.5 py-0.5 rounded text-xs ${
                      activeResultTab === tab.id
                        ? "bg-cyber-dark/30"
                        : "bg-slate-600"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 max-h-[500px] overflow-y-auto">
            <div className="grid gap-2">
              {filteredResults.map((result) => {
                const Icon = getResultIcon(result.type);
                const colorClass = getResultColor(result.type);

                return (
                  <div
                    key={result.id}
                    className="flex items-center gap-3 p-3 bg-slate-800/30 rounded-lg hover:bg-slate-800/50 transition-colors group"
                  >
                    <div className={`p-2 rounded-lg ${colorClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-mono truncate">
                        {result.value}
                      </p>
                      {result.source && (
                        <p className="text-xs text-slate-500">
                          Source: {result.source}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => copyToClipboard(result.value)}
                        className="p-1.5 rounded hover:bg-slate-700 transition-colors"
                        title="Copy to clipboard"
                      >
                        {copiedValue === result.value ? (
                          <CheckCheck className="w-4 h-4 text-green-400" />
                        ) : (
                          <Copy className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      {(result.type === "URL" ||
                        result.type === "LINKEDIN") && (
                        <a
                          href={result.value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded hover:bg-slate-700 transition-colors"
                          title="Open in new tab"
                        >
                          <ExternalLink className="w-4 h-4 text-slate-400" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}

      {/* Raw Output */}
      {scan.rawOutput && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-2xl overflow-hidden"
        >
          <button
            onClick={() => setShowRawOutput(!showRawOutput)}
            className="w-full p-4 flex items-center justify-between hover:bg-slate-700/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Terminal className="w-5 h-5 text-slate-400" />
              <span className="font-medium">Raw Output</span>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-slate-400 transition-transform ${
                showRawOutput ? "rotate-180" : ""
              }`}
            />
          </button>

          {showRawOutput && (
            <div className="p-4 border-t border-slate-700/50">
              <pre className="text-xs text-slate-300 bg-slate-900/50 p-4 rounded-lg overflow-x-auto max-h-96 overflow-y-auto font-mono">
                {scan.rawOutput}
              </pre>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
