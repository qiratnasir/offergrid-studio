import { useCallback, useMemo, useRef, useState } from "react";
import { AllocationBar } from "./components/AllocationBar";
import { ControlDrawer } from "./components/ControlDrawer";
import { CostLedger } from "./components/CostLedger";
import { HeaderBar } from "./components/HeaderBar";
import { KpiRibbon } from "./components/KpiRibbon";
import { ReverseCalculator } from "./components/ReverseCalculator";
import { SaveSnapshotDialog } from "./components/SaveSnapshotDialog";
import { ScenarioCompare } from "./components/ScenarioCompare";
import { SensitivityMatrix } from "./components/SensitivityMatrix";
import { SnapshotTray } from "./components/SnapshotTray";
import { Toast, type ToastState } from "./components/ui/Toast";
import { useSnapshots } from "./hooks/useSnapshots";
import { useTheme } from "./hooks/useTheme";
import { formatMoney, formatSigned } from "./lib/format";
import { STRUCTURE_LABELS, applyMarket, defaultInputs, getMarket } from "./lib/marketPresets";
import { buildLadder, requiredBillUsd, summarize } from "./lib/pricingEngine";
import { buildClientQuote } from "./lib/quote";
import { MAX_SNAPSHOTS } from "./lib/storage";
import type { ContractStructure, DealInputs, MarketId, ViewId } from "./lib/types";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older mobile browsers: fall back to a hidden textarea.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  }
}

export default function App() {
  const [inputs, setInputs] = useState<DealInputs>(() => defaultInputs("DE"));
  const [view, setView] = useState<ViewId>("planner");
  const [offset, setOffset] = useState(0);
  const [askLocal, setAskLocal] = useState(() => Math.round(summarize(defaultInputs("DE")).recommendedLocal * 0.9));
  const [saveOpen, setSaveOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const { theme, toggle } = useTheme();
  const { snapshots, isFull, save, remove } = useSnapshots();
  const market = getMarket(inputs.marketId);

  const showToast = useCallback((message: string, tone: ToastState["tone"] = "success") => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // ---- derived model (recomputed synchronously on every change; no calculate button) ----
  const max = useMemo(() => summarize(inputs), [inputs]);
  const ladder = useMemo(() => buildLadder(inputs), [inputs]);
  const selected = ladder.find((s) => s.offset === offset) ?? ladder.find((s) => s.offset === 0);
  const preview = useMemo(
    () => (selected && selected.offset !== 0 ? summarize(inputs, selected.localRate) : max),
    [inputs, selected, max],
  );

  const required = useMemo(() => requiredBillUsd(inputs, askLocal), [inputs, askLocal]);
  const reverseInputs = useMemo<DealInputs>(
    () => (required == null ? inputs : { ...inputs, billRateUsd: required }),
    [inputs, required],
  );
  const reverse = useMemo(() => summarize(reverseInputs, askLocal), [reverseInputs, askLocal]);

  // ---- handlers ----
  const patch = (p: Partial<DealInputs>) => setInputs((prev) => ({ ...prev, ...p }));

  const changeMarket = (id: MarketId) => {
    const next = applyMarket(inputs, id);
    setInputs(next);
    setOffset(0);
    setAskLocal(Math.round(summarize(next).recommendedLocal * 0.9));
  };

  const changeStructure = (structure: ContractStructure) => {
    // Contractors supply their own equipment; employed staff get a provisioned kit.
    patch({ structure, kitEnabled: structure === "eor" });
    setOffset(0);
  };

  const loadSnapshot = (saved: DealInputs) => {
    setInputs(saved);
    setOffset(0);
    setAskLocal(Math.round(summarize(saved).recommendedLocal * 0.9));
    setView("planner");
  };

  const copyQuote = async () => {
    const ok = await copyText(buildClientQuote(inputs));
    showToast(ok ? "Client quote copied to clipboard" : "Could not copy. Select and copy manually.", ok ? "success" : "info");
  };

  const openSave = () => {
    if (isFull) {
      showToast(`Tray is full (${MAX_SNAPSHOTS}/${MAX_SNAPSHOTS}). Delete a snapshot first.`, "info");
      return;
    }
    setSaveOpen(true);
  };

  const confirmSave = (name: string) => {
    const ok = save(name, inputs);
    setSaveOpen(false);
    showToast(ok ? `Saved “${name}”` : "Snapshot tray is full", ok ? "success" : "info");
  };

  const previewNote =
    selected && selected.offset !== 0
      ? `Previewing ${formatMoney(selected.localRate, market.symbol)} (${formatSigned(selected.localRate - max.recommendedLocal, market.symbol)})`
      : undefined;

  const inWorkbench = view !== "compare";

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <HeaderBar
        marketId={inputs.marketId}
        onMarketChange={changeMarket}
        view={view}
        onViewChange={setView}
        onCopyQuote={copyQuote}
        onSaveSnapshot={openSave}
        snapshotCount={snapshots.length}
        theme={theme}
        onToggleTheme={toggle}
      />

      {view === "planner" && <KpiRibbon mode="planner" max={max} preview={preview} previewNote={previewNote} />}
      {view === "reverse" && <KpiRibbon mode="reverse" max={reverse} preview={reverse} requiredBillUsd={required} />}

      <main className="mx-auto flex max-w-[1600px] flex-col gap-4 p-4 lg:flex-row lg:items-start">
        {inWorkbench && (
          <ControlDrawer
            inputs={view === "reverse" ? reverseInputs : inputs}
            onChange={patch}
            onStructureChange={changeStructure}
            onReset={() => {
              const fresh = defaultInputs(inputs.marketId);
              setInputs(fresh);
              setOffset(0);
            }}
            billLocked={view === "reverse"}
          />
        )}

        <div className="min-w-0 flex-1 space-y-4">
          {view === "planner" && (
            <>
              <AllocationBar offer={preview.offer} />
              <CostLedger inputs={inputs} ctx={preview.ctx} offer={preview.offer} />
              <SensitivityMatrix ladder={ladder} selectedOffset={selected?.offset ?? 0} onSelect={setOffset} max={max} preview={preview} />
              <SnapshotTray snapshots={snapshots} onLoad={loadSnapshot} onRemove={remove} onCompare={() => setView("compare")} />
            </>
          )}

          {view === "reverse" && (
            <>
              <ReverseCalculator inputs={inputs} candidateLocal={askLocal} onCandidateChange={setAskLocal} requiredBillUsd={required} />
              <AllocationBar offer={reverse.offer} />
              <CostLedger inputs={reverseInputs} ctx={reverse.ctx} offer={reverse.offer} />
            </>
          )}

          {view === "compare" && <ScenarioCompare snapshots={snapshots} onOpen={loadSnapshot} onRemove={remove} />}
        </div>
      </main>

      <footer className="mx-auto max-w-[1600px] space-y-2 border-t border-line px-4 py-6 text-xs text-muted">
        <p>
          Burden rates and FX are indicative planning estimates. Confirm with payroll and finance before quoting. Structure:{" "}
          {STRUCTURE_LABELS[inputs.structure]}.
        </p>
        <p className="font-medium">
          Designed by Qirat Nasir. © {new Date().getFullYear()} Qirat Nasir. All rights reserved.
        </p>
      </footer>

      <SaveSnapshotDialog
        open={saveOpen}
        defaultName={`${STRUCTURE_LABELS[inputs.structure]} role — ${market.name}`}
        onSave={confirmSave}
        onClose={() => setSaveOpen(false)}
      />
      <Toast toast={toast} />
    </div>
  );
}
