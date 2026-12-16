import { describe, expect, it } from "vitest";
import { formatMoney, formatPct, formatSigned } from "./format";
import {
  MARKETS,
  applyMarket,
  billableHoursPerYear,
  defaultInputs,
  getMarket,
  holidayPctFor,
  ptoPctFor,
} from "./marketPresets";
import { buildClientQuote } from "./quote";
import { MAX_SNAPSHOTS, isDealInputs, parseSnapshots, serializeSnapshots } from "./storage";
import type { Snapshot } from "./types";

describe("marketPresets", () => {
  it("covers the seven required markets with Germany first", () => {
    expect(MARKETS.map((m) => m.id)).toEqual(["DE", "UK", "US", "CA", "MX", "IN", "BR"]);
    expect(MARKETS.map((m) => m.currency)).toEqual(["EUR", "GBP", "USD", "CAD", "MXN", "INR", "BRL"]);
  });

  it("has sane values for every market", () => {
    for (const m of MARKETS) {
      expect(m.fxPerUsd).toBeGreaterThan(0);
      expect(m.employerTaxPct).toBeGreaterThan(0);
      expect(m.employerTaxPct).toBeLessThan(60);
      expect(m.annualHours).toBeGreaterThan(1500);
      expect(m.ladderStep).toBeGreaterThan(0);
      expect(billableHoursPerYear(m)).toBeLessThan(m.annualHours);
    }
  });

  it("uses the 21% German employer rate and derives leave accruals from days", () => {
    const de = getMarket("DE");
    expect(de.employerTaxPct).toBe(21);
    expect(ptoPctFor(de)).toBeCloseTo(13.64, 2); // 30 / 220
    expect(holidayPctFor(de)).toBeCloseTo(4.55, 2); // 10 / 220
  });

  it("keeps deal terms but resets market fields when switching market", () => {
    const base = { ...defaultInputs("DE"), billRateUsd: 120, vmsPct: 5 };
    const uk = applyMarket(base, "UK");
    expect(uk.marketId).toBe("UK");
    expect(uk.billRateUsd).toBe(120);
    expect(uk.vmsPct).toBe(5);
    expect(uk.employerTaxPct).toBe(18);
    expect(uk.fxPerUsd).toBe(0.75);
  });

  it("throws on an unknown market", () => {
    // @ts-expect-error deliberately invalid
    expect(() => getMarket("XX")).toThrow();
  });
});

describe("format", () => {
  it("formats money with the given symbol and grouping", () => {
    expect(formatMoney(1234.5, "€")).toBe("€1,234.50");
    expect(formatMoney(-3.2, "$")).toBe("-$3.20");
    expect(formatMoney(98740, "MX$", 0)).toBe("MX$98,740");
  });

  it("does not print negative zero", () => {
    expect(formatMoney(-0.001, "$")).toBe("$0.00");
    expect(formatPct(-0.001)).toBe("0.0%");
  });

  it("handles non-finite input", () => {
    expect(formatMoney(Number.NaN, "$")).toBe("$0.00");
  });

  it("formats signed deltas", () => {
    expect(formatSigned(2, "€")).toBe("+€2.00");
    expect(formatSigned(-2, "€")).toBe("-€2.00");
    expect(formatSigned(0, "€")).toBe("€0.00");
  });
});

describe("buildClientQuote", () => {
  it("shows the bill rate and never leaks internal figures", () => {
    const inputs = { ...defaultInputs("DE"), billRateUsd: 85.5, targetMarginUsd: 17.77 };
    const text = buildClientQuote(inputs, "Senior DevOps Engineer");
    expect(text).toContain("$85.50 USD / hour");
    expect(text).toContain("Senior DevOps Engineer");
    expect(text).toContain("Germany");
    expect(text).not.toContain("17.77");
    expect(text.toLowerCase()).not.toContain("margin");
    expect(text.toLowerCase()).not.toContain("burden");
  });

  it("omits the role line when no name is given", () => {
    expect(buildClientQuote(defaultInputs("DE"))).not.toContain("Role:");
  });
});

describe("storage", () => {
  const snap = (id: string): Snapshot => ({
    id,
    name: `Role ${id}`,
    savedAt: "2026-12-15T10:00:00.000Z",
    inputs: defaultInputs("DE"),
  });

  it("round-trips snapshots", () => {
    const list = [snap("a"), snap("b")];
    expect(parseSnapshots(serializeSnapshots(list))).toEqual(list);
  });

  it("caps the list at six", () => {
    const many = Array.from({ length: 9 }, (_, i) => snap(String(i)));
    expect(parseSnapshots(JSON.stringify(many))).toHaveLength(MAX_SNAPSHOTS);
    expect(JSON.parse(serializeSnapshots(many))).toHaveLength(MAX_SNAPSHOTS);
  });

  it("returns an empty list for null, bad JSON or the wrong shape", () => {
    expect(parseSnapshots(null)).toEqual([]);
    expect(parseSnapshots("{not json")).toEqual([]);
    expect(parseSnapshots(JSON.stringify({ a: 1 }))).toEqual([]);
  });

  it("drops entries with invalid inputs but keeps valid ones", () => {
    const bad = { ...snap("bad"), inputs: { ...defaultInputs("DE"), marketId: "ZZ" } };
    expect(parseSnapshots(JSON.stringify([bad, snap("ok")])).map((s) => s.id)).toEqual(["ok"]);
  });

  it("validates deal inputs strictly", () => {
    expect(isDealInputs(defaultInputs("BR"))).toBe(true);
    expect(isDealInputs({ ...defaultInputs("DE"), billRateUsd: "85" })).toBe(false);
    expect(isDealInputs({ ...defaultInputs("DE"), fxPerUsd: 0 })).toBe(false);
    expect(isDealInputs({ ...defaultInputs("DE"), structure: "x" })).toBe(false);
    expect(isDealInputs(null)).toBe(false);
  });
});
