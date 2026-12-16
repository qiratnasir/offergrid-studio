import { MARKETS } from "./marketPresets";
import type { DealInputs, Snapshot } from "./types";

export const SNAPSHOT_KEY = "offergrid.snapshots.v1";
export const MAX_SNAPSHOTS = 6;

const STRUCTURES = ["eor", "b2b", "1099"];
const NUMBER_FIELDS: (keyof DealInputs)[] = [
  "billRateUsd",
  "targetMarginUsd",
  "fxPerUsd",
  "employerTaxPct",
  "ptoPct",
  "holidayPct",
  "rebatePct",
  "vmsPct",
  "kitMonthlyUsd",
];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export function isDealInputs(v: unknown): v is DealInputs {
  if (!isRecord(v)) return false;
  if (!MARKETS.some((m) => m.id === v.marketId)) return false;
  if (typeof v.structure !== "string" || !STRUCTURES.includes(v.structure)) return false;
  if (typeof v.kitEnabled !== "boolean") return false;
  if (!NUMBER_FIELDS.every((f) => typeof v[f] === "number" && Number.isFinite(v[f]))) return false;
  return (v.fxPerUsd as number) > 0;
}

function isSnapshot(v: unknown): v is Snapshot {
  return (
    isRecord(v) &&
    typeof v.id === "string" &&
    typeof v.name === "string" &&
    typeof v.savedAt === "string" &&
    isDealInputs(v.inputs)
  );
}

/** Reads snapshots defensively: corrupt or foreign data yields an empty list, never a crash. */
export function parseSnapshots(raw: string | null): Snapshot[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isSnapshot).slice(0, MAX_SNAPSHOTS);
  } catch {
    return [];
  }
}

export const serializeSnapshots = (list: Snapshot[]): string => JSON.stringify(list.slice(0, MAX_SNAPSHOTS));
