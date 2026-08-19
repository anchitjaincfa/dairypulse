# DairyPulse architecture

## Product boundary

DairyPulse is a private, vendor-neutral UI prototype for exploring daily margin
scenarios in robotic dairy operations. It is deliberately a local,
synthetic-data application. It does not authenticate users, store data in a
database, integrate with vendors, send SMS or email, give animal-health advice,
perform accounting, or forecast commodity prices.

Every number shown by the product is an illustrative model output, not a fact
about a farm. The UI must keep its demo status and estimate labels visible.

## Target workspace shape

```
apps/
  web/              Next.js interface and presentation-only route components
packages/
  engine/           Pure, deterministic scenario calculations and unit tests
  demo-data/        Invented scenario definitions and fixture builders
  ui/               Reusable visual primitives, if sharing becomes useful
tooling/            Optional repository tooling
```

The web app composes typed scenario inputs with pure engine outputs. It must not
fetch from an external service or persist changes. UI selections may exist only
in browser state for the active session. Demo data is versioned source code,
never a spreadsheet export, database, telemetry capture, or customer file.

## Information flow

```
invented scenario definition
        -> validation and normalization
        -> pure scenario calculation engine
        -> labeled view model
        -> accessible web UI
```

Inputs and outputs are explicit TypeScript types. Calculation functions should
be deterministic, side-effect free, and unit tested. Presentation code may
format values but must not silently change calculation semantics.

## Demo-mode contract

`NEXT_PUBLIC_DEMO_MODE=true` is mandatory. There is no real-data adapter,
database adapter, vendor connector, messaging adapter, or production
configuration. Once the web application exists, its test suite must assert that
the visible boundary banner contains the words `Synthetic data`. The
guardrail enforces this requirement when `apps/web/package.json` is present.
See [the full contract](DEMO_MODE_CONTRACT.md).

## Deployment boundary

Vercel serves a static or server-rendered demonstration UI only. It includes
`noindex` response headers to prevent search indexing. Deployments must not
require production secrets. No endpoint may accept uploads, connect to a
database, or transmit data to third parties. Browser source maps are disabled
in the Next configuration.

## Quality attributes

- **Traceability:** Each metric exposes a concise explanation of its formula and scenario assumptions.
- **Honesty:** The interface uses `demo`, `illustrative`, or `estimate` labels where a person could mistake output for live data.
- **Accessibility:** Keyboard navigation, semantic landmarks, visible focus, color-independent status cues, and reduced-motion support are baseline.
- **Performance:** Keep the first view small and calculate in-process.
- **Vendor neutrality:** No vendor logos, product replicas, claims of compatibility, or affiliation language.
