# Metrics engine

A small, vendor-neutral TypeScript package for deterministic farm-metrics computation. It has no runtime dependencies and does not perform I/O.

## Production basis and safeguards

Revenue and modeled-feed calculations use one production basis: **quarantined robot milk records**. Tank pickups are reconciliation-only, so an absent pickup never changes revenue or modeled feed. A missing, zero, or invalid pickup returns `not_comparable` rather than generating a false variance.

Nonpositive, non-finite, implausible, and duplicate robot records are quarantined instead of throwing. A zero or missing cow-day denominator returns a `no_denominator` per-cow-day state while preserving total estimates and provenance.

## Included calculations

- milk value estimates with a versioned, explicit uncertainty band
- feed cost from a supplied invoice or a labeled fallback model, each with independent uncertainty
- estimated Income Over Feed Cost as the primary currency-per-cow-day result when a denominator is available
- optional robot-to-tank reconciliation
- evidence scoring with stable reason codes and an explicit threshold
- gross economic outage loss based on the affected robot's trailing seven-day median kg/hour
- ranked and capped (top three) economic variance drivers, plus separate uncertainty drivers
- provenance traces for milk value, feed cost, IOFC, reconciliation, and drivers

Downtime loss is intentionally labeled **gross**: possible recovery in sibling boxes is not deducted. Supply up to seven preceding `trailingFarmDays` through `CalculationContext` to obtain a downtime-loss estimate; no same-day production is used as its baseline.

## Missing-feed-invoice policy

When a feed invoice is absent or invalid, the engine retains the raw modeled feed and IOFC estimates with their uncertainty bounds. Its `fallbackPolicy` is `retain_raw_estimate_digest_suppressed`: the digest is explicitly suppressed, and the missing-invoice uncertainty is kept out of the adverse-driver ranking.

Every domain tuning value is a versioned assumption with an ID. Result traces contain the source provenance, input values, formula, and applicable assumption IDs so a derivation layer can explain each result.

## Deferred limitation

Component-based milk pricing (for example, fat or protein adjustments) is intentionally deferred. The current engine uses the supplied per-kg milk price and does not infer component revenue.

`src/fixtures.ts` generates 90 days for four robots. It contains two traceable scenarios: a six-hour R3 interruption and an unavailable feed invoice that activates digest suppression.

## Usage

```ts
import { calculateDailyMetrics, composeDigest, syntheticFarmDays } from '@farm-ops/metrics-engine';

const metrics = calculateDailyMetrics(syntheticFarmDays[7], {
  trailingFarmDays: syntheticFarmDays.slice(0, 7),
});
const digest = composeDigest(metrics);
// metrics.incomeOverFeedCost.estimated is currency per cow-day when denominatorStatus is "available"
```

Run `pnpm test` or `pnpm typecheck` from this package once the workspace toolchain is installed.
