import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Globe,
  Mail,
  Server,
  Link as LinkIcon,
  ExternalLink,
  Network,
  Copy,
  CheckCircle2,
} from "lucide-react";
import { ScanDetail, ScanResult, ResultType } from "../types/scan";
import { useState } from "react";

interface ResultsModalProps {
  isOpen: boolean;
  onClose: () => void;
  scan: ScanDetail | null;
}

export function ResultsModal({ isOpen, onClose, scan }: ResultsModalProps) {
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<ResultType | "ALL">("ALL");

  if (!isOpen || !scan) return null;

  const copyToClipboard = async (text: string, id: number) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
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
    activeTab === "ALL"
      ? allResults
      : allResults.filter((r) => r.type === activeTab);

  const tabs = [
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
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-4xl max-h-[85vh] glass rounded-2xl overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-700/50">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Globe className="w-5 h-5 text-cyber-accent" />
                  {scan.domain}
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  {scan.results.totalCount} results found
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-slate-700/50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    activeTab === tab.id
                      ? "bg-cyber-accent text-cyber-dark"
                      : "bg-slate-700/50 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`ml-1.5 px-1.5 py-0.5 rounded text-xs ${
                      activeTab === tab.id ? "bg-cyber-dark/30" : "bg-slate-600"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Results */}
          <div className="flex-1 overflow-y-auto p-6">
            {filteredResults.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Globe className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No results found</p>
              </div>
            ) : (
              <div className="grid gap-2">
                {filteredResults.map((result) => {
                  const Icon = getResultIcon(result.type);
                  const colorClass = getResultColor(result.type);

                  return (
                    <motion.div
                      key={result.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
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
                          onClick={() =>
                            copyToClipboard(result.value, result.id)
                          }
                          className="p-1.5 rounded hover:bg-slate-700 transition-colors"
                          title="Copy to clipboard"
                        >
                          {copiedId === result.id ? (
                            <CheckCircle2 className="w-4 h-4 text-green-400" />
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
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
