import { useState } from "react";
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from "react-beautiful-dnd";
import { motion } from "framer-motion";
import { Plus, RefreshCw, Search, Loader2, Info } from "lucide-react";
import { Scan, ScanRequest } from "../types/scan";
import { api } from "../services/api";
import { ScanCard } from "../components/ScanCard";
import { ScanFormModal } from "../components/ScanFormModal";
import { useCardOrder } from "../hooks/useCardOrder";

interface HomePageProps {
  scans: Scan[];
  loading: boolean;
  onNewScan: (scan: Scan) => void;
  onDeleteScan: (id: number) => void;
  onRefresh: () => void;
}

export function HomePage({
  scans,
  loading,
  onNewScan,
  onDeleteScan,
  onRefresh,
}: HomePageProps) {
  const [showScanModal, setShowScanModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const scanIds = scans.map((s) => s.id);
  const { orderedIds, reorder } = useCardOrder(scanIds);

  // Order scans based on saved order
  const orderedScans = orderedIds
    .map((id) => scans.find((s) => s.id === id))
    .filter((s): s is Scan => s !== undefined);

  // Add any new scans that aren't in the order yet
  const newScans = scans.filter((s) => !orderedIds.includes(s.id));
  const displayScans = [...newScans, ...orderedScans];

  const handleNewScan = async (request: ScanRequest) => {
    const scan = await api.createScan(request);
    onNewScan(scan);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    reorder(result.source.index, result.destination.index);
  };

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Dashboard</h1>
          <p className="text-slate-400 mt-1">
            Manage and monitor your OSINT scans
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-2 rounded-lg hover:bg-slate-700/50 transition-colors disabled:opacity-50"
            title="Refresh scans"
          >
            <RefreshCw
              className={`w-5 h-5 text-slate-400 ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
          </button>
          <button
            onClick={() => setShowScanModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-cyber-accent text-cyber-dark font-semibold rounded-xl hover:bg-cyber-accent/90 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>New Scan</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Scans", value: scans.length, color: "text-blue-400" },
          {
            label: "Running",
            value: scans.filter((s) => s.status === "RUNNING").length,
            color: "text-yellow-400",
          },
          {
            label: "Completed",
            value: scans.filter((s) => s.status === "COMPLETED").length,
            color: "text-green-400",
          },
          {
            label: "Failed",
            value: scans.filter((s) => s.status === "FAILED").length,
            color: "text-red-400",
          },
        ].map((stat) => (
          <div key={stat.label} className="glass rounded-xl p-4">
            <p className="text-sm text-slate-400">{stat.label}</p>
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Info Box */}
      <div className="glass rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-slate-400">
          <p className="font-medium text-slate-300 mb-1">
            Tip: Drag to reorder
          </p>
          <p>
            You can drag and drop scan cards to reorder them. Your custom order
            will be saved and persisted across page refreshes.
          </p>
        </div>
      </div>

      {/* Scans Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-cyber-accent animate-spin" />
        </div>
      ) : displayScans.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-20"
        >
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-slate-800/50 flex items-center justify-center">
            <Search className="w-10 h-10 text-slate-600" />
          </div>
          <h2 className="text-xl font-semibold mb-2">No scans yet</h2>
          <p className="text-slate-400 mb-6">
            Start your first OSINT scan to gather intelligence about a domain
          </p>
          <button
            onClick={() => setShowScanModal(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-cyber-accent text-cyber-dark font-semibold rounded-xl hover:bg-cyber-accent/90 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Start Your First Scan
          </button>
        </motion.div>
      ) : (
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="scans">
            {(provided) => (
              <div
                {...provided.droppableProps}
                ref={provided.innerRef}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {displayScans.map((scan, index) => (
                  <Draggable
                    key={scan.id}
                    draggableId={scan.id.toString()}
                    index={index}
                  >
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                      >
                        <ScanCard
                          scan={scan}
                          onDelete={onDeleteScan}
                          isDragging={snapshot.isDragging}
                        />
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}

      {/* Scan Form Modal */}
      <ScanFormModal
        isOpen={showScanModal}
        onClose={() => setShowScanModal(false)}
        onSubmit={handleNewScan}
      />
    </div>
  );
}
