import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  ExternalLink,
  Trash2,
  Ban,
  Globe,
  Server,
} from "lucide-react";
import { Scan, ScanStatus } from "../types/scan";

interface ScanCardProps {
  scan: Scan;
  onDelete?: (id: number) => void;
  isDragging?: boolean;
}

export function ScanCard({ scan, onDelete, isDragging }: ScanCardProps) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getDuration = () => {
    if (!scan.endTime) return null;
    const start = new Date(scan.startTime).getTime();
    const end = new Date(scan.endTime).getTime();
    const seconds = Math.floor((end - start) / 1000);
    if (seconds < 60) return `${seconds}s`;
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
          border: "border-green-400/30",
          label: "Completed",
        };
      case "FAILED":
        return {
          icon: XCircle,
          color: "text-red-400",
          bg: "bg-red-400/10",
          border: "border-red-400/30",
          label: "Failed",
        };
      case "CANCELLED":
        return {
          icon: Ban,
          color: "text-yellow-400",
          bg: "bg-yellow-400/10",
          border: "border-yellow-400/30",
          label: "Cancelled",
        };
      case "RUNNING":
        return {
          icon: Loader2,
          color: "text-blue-400",
          bg: "bg-blue-400/10",
          border: "border-blue-400/30 animate-pulse-border",
          label: "Running",
        };
      default:
        return {
          icon: Clock,
          color: "text-slate-400",
          bg: "bg-slate-400/10",
          border: "border-slate-400/30",
          label: "Pending",
        };
    }
  };

  const getToolDisplayName = (tool: string) => {
    switch (tool) {
      case "THE_HARVESTER":
        return "theHarvester";
      case "AMASS":
        return "Amass";
      default:
        return tool;
    }
  };

  const status = getStatusConfig(scan.status);
  const StatusIcon = status.icon;
  const duration = getDuration();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: isDragging ? 1.02 : 1,
        boxShadow: isDragging
          ? "0 20px 40px -10px rgba(0, 255, 136, 0.3)"
          : "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
      }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.2 }}
      className={`glass rounded-xl overflow-hidden card-hover ${
        status.border
      } border ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
    >
      {/* Progress bar for running scans */}
      {scan.status === "RUNNING" && (
        <div className="h-1 bg-slate-700">
          <motion.div
            className="h-full progress-bar"
            initial={{ width: 0 }}
            animate={{ width: `${scan.progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      )}

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${status.bg}`}>
              <StatusIcon
                className={`w-5 h-5 ${status.color} ${
                  scan.status === "RUNNING" ? "animate-spin" : ""
                }`}
              />
            </div>
            <div>
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Globe className="w-4 h-4 text-slate-400" />
                {scan.domain}
              </h3>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${status.bg} ${status.color}`}
              >
                {status.label}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Link
              to={`/scan/${scan.id}`}
              className="p-2 rounded-lg hover:bg-slate-700/50 transition-colors"
              title="View details"
            >
              <ExternalLink className="w-4 h-4 text-slate-400 hover:text-white" />
            </Link>
            {onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(scan.id);
                }}
                className="p-2 rounded-lg hover:bg-red-500/20 transition-colors"
                title="Delete scan"
              >
                <Trash2 className="w-4 h-4 text-slate-400 hover:text-red-400" />
              </button>
            )}
          </div>
        </div>

        {/* Tool badge */}
        <div className="mb-4">
          <span className="text-xs px-2 py-1 bg-slate-700/50 rounded-lg text-slate-300">
            {getToolDisplayName(scan.tool)}
          </span>
        </div>

        {/* Time info */}
        <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
          <div>
            <span className="text-slate-500 block text-xs">Start Time</span>
            <span className="text-slate-300">{formatDate(scan.startTime)}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-xs">End Time</span>
            <span className="text-slate-300">
              {scan.endTime ? formatDate(scan.endTime) : "—"}
            </span>
          </div>
        </div>

        {/* Duration and results */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-700/50">
          {duration && (
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Duration: {duration}
            </span>
          )}

          {scan.status === "RUNNING" && (
            <span className="text-xs text-blue-400">
              Progress: {scan.progress}%
            </span>
          )}

          {scan.status === "COMPLETED" && scan.resultCount > 0 && (
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Server className="w-3 h-3" />
                {scan.resultCount} results
              </span>
            </div>
          )}

          {scan.status === "COMPLETED" && scan.resultCount === 0 && (
            <span className="text-xs text-slate-500">No results found</span>
          )}

          {scan.status === "FAILED" && scan.errorMessage && (
            <span
              className="text-xs text-red-400 truncate max-w-[200px]"
              title={scan.errorMessage}
            >
              {scan.errorMessage}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
