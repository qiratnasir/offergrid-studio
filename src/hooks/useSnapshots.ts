import { useCallback, useEffect, useState } from "react";
import { MAX_SNAPSHOTS, SNAPSHOT_KEY, parseSnapshots, serializeSnapshots } from "../lib/storage";
import type { DealInputs, Snapshot } from "../lib/types";

function read(): Snapshot[] {
  try {
    return parseSnapshots(localStorage.getItem(SNAPSHOT_KEY));
  } catch {
    return [];
  }
}

const newId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s-${Date.now().toString(36)}`;

export function useSnapshots() {
  const [snapshots, setSnapshots] = useState<Snapshot[]>(read);

  useEffect(() => {
    try {
      localStorage.setItem(SNAPSHOT_KEY, serializeSnapshots(snapshots));
    } catch {
      /* storage unavailable */
    }
  }, [snapshots]);

  const isFull = snapshots.length >= MAX_SNAPSHOTS;

  /** Returns false (and saves nothing) when the tray already holds six snapshots. */
  const save = useCallback(
    (name: string, inputs: DealInputs): boolean => {
      if (isFull) return false;
      const entry: Snapshot = { id: newId(), name: name.trim(), savedAt: new Date().toISOString(), inputs };
      setSnapshots((prev) => [entry, ...prev].slice(0, MAX_SNAPSHOTS));
      return true;
    },
    [isFull],
  );

  const remove = useCallback((id: string) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== id));
  }, []);

  return { snapshots, isFull, save, remove };
}
