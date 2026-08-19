# Metrics engine

A small, vendor-neutral TypeScript package for deterministic farm-metrics computation. It has no runtime dependencies and does not perform I/O.

## Included calculations

- milk value estimates with a fixed, explicit ±8% band
- feed cost from a supplied invoice or a labeled fallback model
- estimated Income Over Feed Cost
- robot-to-tank reconciliation
- evidence scoring with stable reason codes
- variance-driver identification
- digest composition that is suppressed when the evidence score is below 70

`src/fixtures.ts` generates 90 days for four robots. It contains two traceable scenarios: a six-hour R3 interruption and an unavailable feed invoice that activates digest suppression.

## Usage

```ts
import { calculateDailyMetrics, composeDigest, syntheticFarmDays } from "@farm-ops/metrics-engine";

const metrics = calculateDailyMetrics(syntheticFarmDays[0]);
const digest = composeDigest(metrics);
```

Run `pnpm test` or `pnpm typecheck` from this package once the workspace toolchain is installed.