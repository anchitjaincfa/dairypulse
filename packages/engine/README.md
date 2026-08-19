# Metrics engine

A small, vendor-neutral TypeScript package for deterministic farm-metrics computation. It has no runtime dependencies and does not perform I/O.

## Included calculations

- milk value estimates with a versioned, explicit uncertainty band
- feed cost from a supplied invoice or a labeled fallback model, each with independent uncertainty
- estimated Income Over Feed Cost as the primary currency-per-cow-day result
- optional robot-to-tank reconciliation that returns `not_comparable` for no-pickup or zero-pickup records
- evidence scoring with stable reason codes and an explicit threshold
- duplicate robot-record quarantine to prevent double counting
- operational variance-driver identification
- digest composition that is suppressed when the evidence score is below the configured threshold
- provenance traces for milk value, feed cost, IOFC, and reconciliation

Every domain tuning value is a versioned assumption with an ID. Result traces contain the source provenance, input values, formula, and applicable assumption IDs so a derivation layer can explain each result.

`src/fixtures.ts` generates 90 days for four robots. It contains two traceable scenarios: a six-hour R3 interruption and an unavailable feed invoice that activates digest suppression.

## Usage

```ts
import { calculateDailyMetrics, composeDigest, syntheticFarmDays } from "@farm-ops/metrics-engine";

const metrics = calculateDailyMetrics(syntheticFarmDays[0]);
const digest = composeDigest(metrics);
// metrics.incomeOverFeedCost.estimated is expressed per cow-day
```

Run `pnpm test` or `pnpm typecheck` from this package once the workspace toolchain is installed.