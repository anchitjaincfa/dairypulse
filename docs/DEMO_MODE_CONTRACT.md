# Demo-mode contract

DairyPulse has exactly one supported runtime posture: a deterministic,
synthetic-data demo.

## Required configuration

`.env.example` must contain `NEXT_PUBLIC_DEMO_MODE=true`. A deployed build
must preserve that value. No alternate production, live, or connected mode is
allowed.

## No-real-adapter rule

The product must not add a database client, storage client, vendor connector,
HTTP adapter for farm data, telemetry client, upload path, queue, email/SMS
sender, or credentials for such services. Scenario data is source-controlled,
invented, and evaluated in-process.

## Visible boundary and test

The application must render a persistent boundary banner whose visible text
contains `Synthetic data`. Once `apps/web/package.json` exists, the
repository guard requires at least one web test file to assert this wording.
The test must exercise the rendered UI, not merely a constant.

## Configuration safeguards

The web configuration disables production browser source maps, and its
`robots.txt` disallows all crawling. These controls support the demo boundary;
they do not authorize handling real data.
