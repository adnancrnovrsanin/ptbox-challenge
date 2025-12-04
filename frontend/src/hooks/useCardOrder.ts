import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "osint_card_order";

export function useCardOrder(scanIds: number[]) {
  const [orderedIds, setOrderedIds] = useState<number[]>([]);

  // Initialize order from storage or use default
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const storedOrder: number[] = JSON.parse(stored);
        // Merge stored order with current scan IDs
        // Keep stored order for existing IDs, add new IDs at the beginning
        const newIds = scanIds.filter((id) => !storedOrder.includes(id));
        const validStoredIds = storedOrder.filter((id) => scanIds.includes(id));
        setOrderedIds([...newIds, ...validStoredIds]);
      } catch {
        setOrderedIds(scanIds);
      }
    } else {
      setOrderedIds(scanIds);
    }
  }, [scanIds]);

  // Save order to storage whenever it changes
  useEffect(() => {
    if (orderedIds.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orderedIds));
    }
  }, [orderedIds]);

  const reorder = useCallback((startIndex: number, endIndex: number) => {
    setOrderedIds((prev) => {
      const result = Array.from(prev);
      const [removed] = result.splice(startIndex, 1);
      result.splice(endIndex, 0, removed);
      return result;
    });
  }, []);

  const addToStart = useCallback((id: number) => {
    setOrderedIds((prev) => {
      if (prev.includes(id)) return prev;
      return [id, ...prev];
    });
  }, []);

  const remove = useCallback((id: number) => {
    setOrderedIds((prev) => prev.filter((i) => i !== id));
  }, []);

  return {
    orderedIds,
    reorder,
    addToStart,
    remove,
  };
}
