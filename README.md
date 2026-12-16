# OfferGrid

**Cross-border technical recruitment offer and margin modeling workbench.**

OfferGrid helps international technical recruiters answer one question quickly and defensibly: *"Given what the client pays, what is the most we can offer this candidate and still hit our margin?"* It models employer burden, leave, vendor fees and equipment across seven markets and updates every number as you type.

> **Live demo:** _Add your Vercel link here after deploying_ &nbsp;·&nbsp; `https://your-project.vercel.app`

![OfferGrid planner, light mode](docs/screenshots/desktop-light.png)

<details>
<summary>Dark mode and mobile</summary>

![OfferGrid planner, dark mode](docs/screenshots/desktop-dark.png)

<img src="docs/screenshots/mobile.png" alt="OfferGrid on a phone" width="320" />

</details>

## The problem

When a client approves a bill rate, a recruiter still has to work out the candidate's maximum pay. That depends on many moving parts: statutory employer taxes that differ by country, paid leave and public holidays that are paid but not billable, VMS or MSP fees, client rebates, equipment costs, currency conversion and the contract structure (employee through an employer of record, or independent contractor). In practice this is done in fragile spreadsheets, and a small error either loses the candidate or erodes the margin.

OfferGrid replaces that with a single workbench where every assumption is visible, editable and auditable.

## Core features

- **Offer Planner**: enter the client bill rate and a target net margin (USD/hr) to get the maximum hourly offer that still delivers that margin.
- **Multi-market statutory presets**: Germany (EU, default), United Kingdom, United States, Canada, Mexico, India and Brazil, each with employer burden, PTO, public holidays, contract hours and an indicative FX rate.
- **W2 / EOR vs. C2C / B2B vs. 1099 modeling**: contractor structures are exempt from statutory burden and leave, and the interface locks those inputs to 0%.
- **Reverse Bill Rate mode**: enter a candidate's ask and get the lowest client bill rate that funds it.
- **Interactive counter-offer sensitivity matrix**: a clickable negotiation ladder from -4 to +4 steps around the recommended maximum, with a live preview of margin and health, and the exact break-even rate.
- **Unit-economics audit ledger**: every cost line with its formula basis (for example `Base × 21.0% DE statutory rate`) in local currency and USD.
- **Bill-rate dollar allocation**: a horizontal bar showing where every $1 billed goes.
- **Scenario compare**: save up to six named role snapshots in the browser and compare them side by side.
- **Client-safe quote**: one click copies a quote that never includes candidate pay, burden or margin.
- **Zero-latency and accessible**: instant recalculation with no Calculate button, light and dark themes, responsive layout, keyboard-operable controls and WCAG AA text contrast.

## How the numbers work

All financial logic is pure, framework-free TypeScript in [`src/lib/pricingEngine.ts`](src/lib/pricingEngine.ts).

```
effective bill = bill × (1 − VMS% − rebate%)
kit per hour   = monthly IT cost ÷ (billable hours per year ÷ 12)
burden factor  = 1 + (tax% + PTO% + holiday%)             (1.00 for contractors)

max base pay   = (effective bill − target margin − kit) ÷ burden factor
break-even pay = (effective bill − kit) ÷ burden factor
net margin     = effective bill − (base × burden factor + kit)
required bill  = (base × burden factor + kit + margin) ÷ (1 − VMS% − rebate%)
```

Margin percentage is measured on the gross client bill rate. PTO and holiday percentages are derived from leave days over billable days, because leave is paid but not billable.

## Architecture and tech stack

| Layer | Choice |
|---|---|
| UI | React 18, function components and hooks |
| Language | TypeScript in strict mode (`noUncheckedIndexedAccess` on) |
| Build | Vite |
| Styling | Tailwind CSS v4 with CSS-variable design tokens for light and dark themes |
| Icons and fonts | Lucide, Inter and JetBrains Mono (self-hosted via Fontsource) |
| Testing | Vitest (unit and server-render tests) |
| Quality | ESLint with typescript-eslint and react-hooks rules |
| Hosting | Vercel (single-page app) |

Design decisions worth noting:

- **Separation of concerns.** Formulas (`pricingEngine.ts`), country data (`marketPresets.ts`), formatting, quote generation and storage are independent modules with no React imports, so they are tested in isolation.
- **Derived state, no calculate button.** The model is recomputed with `useMemo` from a single inputs object, so the UI can never show stale figures.
- **Defensive persistence.** Saved snapshots are validated on load, so corrupted or foreign `localStorage` data cannot crash the app.
- **Privacy by design.** No backend and no accounts. Everything runs in the browser, and the client quote excludes internal figures.

```
src/
  lib/          pricingEngine.ts, marketPresets.ts, types.ts, format.ts, quote.ts, storage.ts (+ tests)
  hooks/        useTheme.ts, useSnapshots.ts
  components/   HeaderBar, KpiRibbon, ControlDrawer, AllocationBar, CostLedger,
                SensitivityMatrix, ScenarioCompare, ReverseCalculator,
                SnapshotTray, SaveSnapshotDialog, ui/
```

## Local setup

Requires Node.js 20.19 or newer.

```bash
git clone https://github.com/qiratnasir/offergrid-studio.git
cd offergrid-studio
npm install
npm run dev
```

## Testing and quality checks

```bash
npm test           # Vitest: pricing engine, market data, storage, quote and render tests
npm run lint       # ESLint
npm run typecheck  # tsc -b
npm run build      # type-check, then production build into dist/
```

## Deploying to Vercel

`vercel.json` is already configured for a Vite single-page app. Import the repository in Vercel and deploy with the default settings, then paste the live URL into the demo link at the top of this file.

## Assumptions and limitations

The market data in [`src/lib/marketPresets.ts`](src/lib/marketPresets.ts) is a set of **rounded planning estimates, not payroll or legal advice**:

- Employer burden is simplified. Mexico and Brazil fold the aguinaldo and 13th-salary accruals into the employer tax rate.
- Employer tax is applied to base pay only, not to the paid-leave uplift.
- FX rates are indicative defaults. Override them in the control drawer with a live rate.

Every figure is editable in the interface. Confirm rates with payroll or finance before quoting a client.

## About the author

Built by **Qirat Nasir**, a software engineer working as a technical recruiter, to bring engineering rigor to the commercial side of hiring. Connect on [LinkedIn](https://www.linkedin.com/in/qirat-nasir).

© 2026 Qirat Nasir. All rights reserved. The source is published for portfolio review; please contact the author before reusing it.

## Roadmap

- Export a scenario as a PDF
- Shareable links that encode the inputs
- Optional live FX rates
- Additional markets and employer-of-record fee models
