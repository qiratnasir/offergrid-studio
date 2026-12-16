import { describe, expect, it } from "vitest";
import { defaultInputs } from "./marketPresets";
import {
  buildContext,
  buildLadder,
  classifyMargin,
  evaluateOffer,
  requiredBillUsd,
  solveBreakEvenBaseUsd,
  solveMaxBaseUsd,
  summarize,
} from "./pricingEngine";
import type { DealInputs } from "./types";

const de = (patch: Partial<DealInputs> = {}): DealInputs => ({ ...defaultInputs("DE"), ...patch });

describe("buildContext", () => {
  it("deducts VMS and rebate from the gross bill rate", () => {
    const ctx = buildContext(de());
    expect(ctx.vmsUsd).toBeCloseTo(2.55, 6);
    expect(ctx.rebateUsd).toBeCloseTo(0.85, 6);
    expect(ctx.effectiveBillUsd).toBeCloseTo(81.6, 6);
  });

  it("amortises monthly IT cost over monthly billable hours", () => {
    const ctx = buildContext(de());
    // DE: 2080 h x (260-30-10)/260 = 1760 billable h/yr => 146.67 h/month
    expect(ctx.billableHours).toBe(1760);
    expect(ctx.kitPerHourUsd).toBeCloseTo(90 / (1760 / 12), 6);
  });

  it("switches IT cost off when disabled", () => {
    expect(buildContext(de({ kitEnabled: false })).kitPerHourUsd).toBe(0);
  });

  it("zeroes statutory burden for contractor structures", () => {
    for (const structure of ["b2b", "1099"] as const) {
      const ctx = buildContext(de({ structure }));
      expect(ctx.exempt).toBe(true);
      expect(ctx.burdenFactor).toBe(1);
    }
    expect(buildContext(de()).burdenFactor).toBeGreaterThan(1.3);
  });
});

describe("solveMaxBaseUsd", () => {
  it("leaves exactly the target margin at the max base pay", () => {
    const ctx = buildContext(de());
    const o = evaluateOffer(ctx, solveMaxBaseUsd(ctx));
    expect(o.marginUsd).toBeCloseTo(14, 6);
    expect(o.marginPct).toBeCloseTo((14 / 85) * 100, 6);
  });

  it("matches a hand calculation for a contractor", () => {
    const i = de({ structure: "b2b", kitEnabled: false });
    // 85 - 3.4 fees - 14 margin = 67.60
    expect(solveMaxBaseUsd(buildContext(i))).toBeCloseTo(67.6, 6);
  });

  it("never goes negative when the target cannot be met", () => {
    expect(solveMaxBaseUsd(buildContext(de({ targetMarginUsd: 500 })))).toBe(0);
  });
});

describe("break-even", () => {
  it("gives zero margin at the break-even base pay", () => {
    const ctx = buildContext(de());
    expect(evaluateOffer(ctx, solveBreakEvenBaseUsd(ctx)).marginUsd).toBeCloseTo(0, 6);
  });

  it("is above the max offer whenever the target margin is positive", () => {
    const ctx = buildContext(de());
    expect(solveBreakEvenBaseUsd(ctx)).toBeGreaterThan(solveMaxBaseUsd(ctx));
  });
});

describe("summarize", () => {
  it("floors the recommended offer to the cent so the target is always met", () => {
    const s = summarize(de());
    const exactLocal = solveMaxBaseUsd(s.ctx) * s.ctx.fx;
    expect(s.recommendedLocal).toBeLessThanOrEqual(exactLocal);
    expect(exactLocal - s.recommendedLocal).toBeLessThan(0.01);
    expect(Number.isInteger(Math.round(s.recommendedLocal * 100))).toBe(true);
    expect(s.offer.marginUsd).toBeGreaterThanOrEqual(14 - 1e-6);
    expect(s.health).toBe("optimal");
  });

  it("annualises salary from the market's contract hours", () => {
    const s = summarize(de());
    expect(s.annualSalaryLocal).toBeCloseTo(s.recommendedLocal * 2080, 4);
    expect(s.annualSalaryUsd).toBeCloseTo(s.annualSalaryLocal / 0.87, 2);
  });

  it("previews a counter-offer above the max as tight or underwater", () => {
    const s = summarize(de(), summarize(de()).recommendedLocal + 3);
    expect(["tight", "underwater"]).toContain(s.health);
    expect(s.offer.marginUsd).toBeLessThan(14);
  });
});

describe("buildLadder", () => {
  it("builds nine rungs from -4 to +4 with falling margin", () => {
    const ladder = buildLadder(de());
    expect(ladder.map((s) => s.offset)).toEqual([-4, -3, -2, -1, 0, 1, 2, 3, 4]);
    for (let i = 1; i < ladder.length; i++) {
      expect(ladder[i]!.marginUsd).toBeLessThan(ladder[i - 1]!.marginUsd);
    }
  });

  it("marks the recommended rung optimal and higher rungs not optimal", () => {
    const ladder = buildLadder(de());
    expect(ladder.find((s) => s.offset === 0)?.health).toBe("optimal");
    expect(ladder.find((s) => s.offset === 4)?.health).not.toBe("optimal");
  });

  it("scales rung size with the market (INR uses 50 per step)", () => {
    const ladder = buildLadder(de({ marketId: "IN", fxPerUsd: 88 }));
    const a = ladder.find((s) => s.offset === 0)!;
    const b = ladder.find((s) => s.offset === 1)!;
    expect(b.localRate - a.localRate).toBe(50);
  });

  it("drops rungs that would be negative", () => {
    const ladder = buildLadder(de({ billRateUsd: 5, targetMarginUsd: 4 }));
    expect(ladder.every((s) => s.localRate >= 0)).toBe(true);
  });
});

describe("requiredBillUsd", () => {
  it("round-trips with the max offer (within a cent of the original bill rate)", () => {
    const i = de();
    const { recommendedLocal } = summarize(i);
    const bill = requiredBillUsd(i, recommendedLocal)!;
    expect(bill).toBeLessThanOrEqual(i.billRateUsd + 0.01);
    expect(bill).toBeGreaterThan(i.billRateUsd - 0.05);
  });

  it("always funds the target margin once rounded up", () => {
    const i = de();
    const bill = requiredBillUsd(i, 55)!;
    const s = summarize({ ...i, billRateUsd: bill }, 55);
    expect(s.offer.marginUsd).toBeGreaterThanOrEqual(14 - 1e-6);
  });

  it("returns null when fees and rebate consume the bill rate", () => {
    expect(requiredBillUsd(de({ vmsPct: 60, rebatePct: 40 }), 50)).toBeNull();
  });
});

describe("classifyMargin", () => {
  it("classifies against zero and the target", () => {
    expect(classifyMargin(14, 14)).toBe("optimal");
    expect(classifyMargin(20, 14)).toBe("optimal");
    expect(classifyMargin(5, 14)).toBe("tight");
    expect(classifyMargin(0, 14)).toBe("tight");
    expect(classifyMargin(-0.5, 14)).toBe("underwater");
    expect(classifyMargin(0, 0)).toBe("optimal");
  });
});
