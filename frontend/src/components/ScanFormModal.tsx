import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, Settings2, Info, Zap, ChevronDown } from "lucide-react";
import { OsintTool, ScanRequest, ToolInfo } from "../types/scan";
import { api } from "../services/api";

interface ScanFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (request: ScanRequest) => Promise<void>;
}

export function ScanFormModal({
  isOpen,
  onClose,
  onSubmit,
}: ScanFormModalProps) {
  const [domain, setDomain] = useState("");
  const [tool, setTool] = useState<OsintTool>("THE_HARVESTER");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [tools, setTools] = useState<ToolInfo[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // theHarvester options
  const [sources, setSources] = useState("");
  const [limit, setLimit] = useState(500);

  // Amass options
  const [passive, setPassive] = useState(true);
  const [timeout, setTimeout] = useState(600);

  useEffect(() => {
    api.getTools().then(setTools).catch(console.error);
  }, []);

  const selectedTool = tools.find((t) => t.id === tool);

  const validateDomain = (value: string): boolean => {
    const domainRegex =
      /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z]{2,})+$/;
    return domainRegex.test(value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanDomain = domain.trim().toLowerCase();
    if (!validateDomain(cleanDomain)) {
      setError("Please enter a valid domain (e.g., example.com)");
      return;
    }

    setIsSubmitting(true);
    try {
      const request: ScanRequest = {
        domain: cleanDomain,
        tool,
        ...(tool === "THE_HARVESTER" && {
          sources: sources || undefined,
          limit,
        }),
        ...(tool === "AMASS" && {
          passive,
          timeout,
        }),
      };
      await onSubmit(request);
      // Reset form
      setDomain("");
      setShowAdvanced(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start scan");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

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
          className="w-full max-w-2xl glass rounded-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-700/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-cyber-accent/10 rounded-lg">
                  <Search className="w-6 h-6 text-cyber-accent" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">New Scan</h2>
                  <p className="text-sm text-slate-400">
                    Configure and start a new OSINT scan
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-slate-700/50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Domain Input */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Target Domain
              </label>
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="example.com"
                className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-xl focus:ring-2 focus:ring-cyber-accent focus:border-transparent outline-none transition-all"
                required
              />
              {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
            </div>

            {/* Tool Selection */}
            <div>
              <label className="block text-sm font-medium mb-3">
                Select Tool
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {tools.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTool(t.id as OsintTool)}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      tool === t.id
                        ? "border-cyber-accent bg-cyber-accent/10"
                        : "border-slate-700 hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <Zap
                        className={`w-5 h-5 ${
                          tool === t.id ? "text-cyber-accent" : "text-slate-400"
                        }`}
                      />
                      <span className="font-semibold">{t.name}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2">
                      {t.description.slice(0, 100)}...
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Tool Info */}
            {selectedTool && (
              <div className="p-4 bg-slate-800/30 rounded-xl">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium text-sm mb-2">Use Cases</h4>
                    <ul className="text-xs text-slate-400 space-y-1">
                      {selectedTool.useCases.slice(0, 3).map((uc, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <span className="w-1 h-1 bg-cyber-accent rounded-full" />
                          {uc}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Advanced Options */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
              >
                <Settings2 className="w-4 h-4" />
                Advanced Options
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    showAdvanced ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {showAdvanced && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-4 space-y-4">
                      {tool === "THE_HARVESTER" && (
                        <>
                          <div>
                            <label className="block text-sm font-medium mb-2">
                              Data Sources
                              <span className="text-slate-400 font-normal ml-2">
                                (comma-separated)
                              </span>
                            </label>
                            <input
                              type="text"
                              value={sources}
                              onChange={(e) => setSources(e.target.value)}
                              placeholder="bing,crtsh,dnsdumpster (leave empty for default)"
                              className="w-full px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg focus:ring-2 focus:ring-cyber-accent focus:border-transparent outline-none text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2">
                              Result Limit
                            </label>
                            <input
                              type="number"
                              value={limit}
                              onChange={(e) =>
                                setLimit(parseInt(e.target.value) || 500)
                              }
                              min={1}
                              max={5000}
                              className="w-full px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg focus:ring-2 focus:ring-cyber-accent focus:border-transparent outline-none text-sm"
                            />
                          </div>
                        </>
                      )}

                      {tool === "AMASS" && (
                        <>
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              id="passive"
                              checked={passive}
                              onChange={(e) => setPassive(e.target.checked)}
                              className="w-4 h-4 rounded border-slate-700 text-cyber-accent focus:ring-cyber-accent"
                            />
                            <label htmlFor="passive" className="text-sm">
                              Passive mode only
                              <span className="text-slate-400 ml-2">
                                (no direct queries to target)
                              </span>
                            </label>
                          </div>
                          <div>
                            <label className="block text-sm font-medium mb-2">
                              Timeout (seconds)
                            </label>
                            <input
                              type="number"
                              value={timeout}
                              onChange={(e) =>
                                setTimeout(parseInt(e.target.value) || 600)
                              }
                              min={60}
                              max={3600}
                              className="w-full px-4 py-2 bg-slate-800/50 border border-slate-700 rounded-lg focus:ring-2 focus:ring-cyber-accent focus:border-transparent outline-none text-sm"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Submit */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-700/50">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg hover:bg-slate-700/50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2 bg-cyber-accent text-cyber-dark font-semibold rounded-lg hover:bg-cyber-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-cyber-dark border-t-transparent rounded-full animate-spin" />
                    Starting...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    Start Scan
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
