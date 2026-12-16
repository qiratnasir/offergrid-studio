import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import App from "../App";
import { MARKETS, defaultInputs } from "../lib/marketPresets";
import { buildLadder, requiredBillUsd, summarize } from "../lib/pricingEngine";
import type { ContractStructure, Snapshot } from "../lib/types";
import { AllocationBar } from "./AllocationBar";
import { ControlDrawer } from "./ControlDrawer";
import { CostLedger } from "./CostLedger";
import { KpiRibbon } from "./KpiRibbon";
import { ReverseCalculator } from "./ReverseCalculator";
import { ScenarioCompare } from "./ScenarioCompare";
import { SensitivityMatrix } from "./SensitivityMatrix";
import { SnapshotTray } from "./SnapshotTray";

const noop = () => {};

describe("App", () => {
  it("renders the planner shell with all workspace regions", () => {
    const html = renderToString(<App />);
    expect(html).toContain("OfferGrid");
    expect(html).toContain("Offer Planner");
    expect(html).toContain("Reverse Bill Calculator");
    expect(html).toContain("Scenario Compare");
    expect(html).toContain("Max Candidate Offer");
    expect(html).toContain("Bill-rate dollar allocation");
    expect(html).toContain("Unit economics audit ledger");
    expect(html).toContain("Counter-offer negotiation ladder");
    expect(html).toContain("Saved scenarios");
    expect(html).toContain("Copy Client Quote");
    expect(html).toContain("Designed by Qirat Nasir");
    expect(html).toContain("All rights reserved");
  });
});

describe.each(MARKETS.map((m) => m.id))("workbench components in %s", (id) => {
  const inputs = defaultInputs(id);
  const max = summarize(inputs);

  it("renders ribbon, allocation, ledger and ladder without throwing", () => {
    const ladder = buildLadder(inputs);
    const html = renderToString(
      <>
        <KpiRibbon mode="planner" max={max} preview={max} />
        <AllocationBar offer={max.offer} />
        <CostLedger inputs={inputs} ctx={max.ctx} offer={max.offer} />
        <SensitivityMatrix ladder={ladder} selectedOffset={0} onSelect={noop} max={max} preview={max} />
      </>,
    );
    expect(html).toContain(max.ctx.market.symbol);
    expect(html).toContain("Optimal");
  });
});

describe("contractor structures", () => {
  it.each<ContractStructure>(["b2b", "1099"])("locks burden inputs and shows the exempt badge for %s", (structure) => {
    const inputs = { ...defaultInputs("DE"), structure };
    const html = renderToString(<ControlDrawer inputs={inputs} onChange={noop} onStructureChange={noop} onReset={noop} />);
    expect(html).toContain("Exempt — Independent Contract");
    expect(html).toContain("disabled");
    const sum = summarize(inputs);
    const ledger = renderToString(<CostLedger inputs={inputs} ctx={sum.ctx} offer={sum.offer} />);
    expect(ledger).toContain("Exempt (independent contract)");
  });

  it("does not show the exempt badge for W2 / EOR", () => {
    const html = renderToString(<ControlDrawer inputs={defaultInputs("DE")} onChange={noop} onStructureChange={noop} onReset={noop} />);
    expect(html).not.toContain("Exempt — Independent Contract");
  });
});

describe("underwater offers", () => {
  it("warns when the previewed counter-offer loses money", () => {
    const inputs = defaultInputs("DE");
    const max = summarize(inputs);
    const over = summarize(inputs, max.breakEvenLocal + 5);
    expect(over.health).toBe("underwater");
    const html = renderToString(<AllocationBar offer={over.offer} />);
    expect(html).toContain("loses");
    const ribbon = renderToString(<KpiRibbon mode="planner" max={max} preview={over} previewNote="Previewing" />);
    expect(ribbon).toContain("Underwater");
  });
});

describe("reverse view", () => {
  it("renders the solved bill rate", () => {
    const inputs = defaultInputs("DE");
    const required = requiredBillUsd(inputs, 40);
    expect(required).not.toBeNull();
    const html = renderToString(
      <ReverseCalculator inputs={inputs} candidateLocal={40} onCandidateChange={noop} requiredBillUsd={required} />,
    );
    expect(html).toContain("Required gross bill rate");
    const ribbon = renderToString(
      <KpiRibbon mode="reverse" max={summarize({ ...inputs, billRateUsd: required! }, 40)} preview={summarize({ ...inputs, billRateUsd: required! }, 40)} requiredBillUsd={required} />,
    );
    expect(ribbon).toContain("Required Bill Rate");
  });

  it("explains when the bill rate cannot be solved", () => {
    const html = renderToString(
      <ReverseCalculator inputs={defaultInputs("DE")} candidateLocal={40} onCandidateChange={noop} requiredBillUsd={null} />,
    );
    expect(html).toContain("Not solvable");
  });
});

describe("snapshots", () => {
  const snaps: Snapshot[] = (["DE", "UK", "IN"] as const).map((id, i) => ({
    id: String(i),
    name: `Role ${id}`,
    savedAt: "2026-12-15T10:00:00.000Z",
    inputs: defaultInputs(id),
  }));

  it("shows an empty state for compare and tray", () => {
    expect(renderToString(<ScenarioCompare snapshots={[]} onOpen={noop} onRemove={noop} />)).toContain("Nothing to compare yet");
    expect(renderToString(<SnapshotTray snapshots={[]} onLoad={noop} onRemove={noop} onCompare={noop} />)).toContain("No snapshots yet");
  });

  it("lists every snapshot side by side", () => {
    const html = renderToString(<ScenarioCompare snapshots={snaps} onOpen={noop} onRemove={noop} />);
    for (const s of snaps) expect(html).toContain(s.name);
    expect(html).toContain("Margin % of gross");
    const tray = renderToString(<SnapshotTray snapshots={snaps} onLoad={noop} onRemove={noop} onCompare={noop} />);
    expect(tray).toContain("3/6");
    expect(tray).toContain("Compare side by side");
  });
});
