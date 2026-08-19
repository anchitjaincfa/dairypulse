# Contributing to DairyPulse

DairyPulse is a private, vendor-neutral prototype for illustrating operational
scenarios in robotic dairy environments. Contributions must preserve its
synthetic-data-only and informational-demo boundaries.

## Before you open a pull request

- Use only deterministic, invented demo records. Do not import, paste, upload,
  or derive examples from farm operations, customers, staff, vendors, inboxes,
  exports, or telemetry.
- Do not add authentication, databases, SMS/email delivery, external vendor
  integrations, payment flows, health recommendations, accounting, or price
  forecasting unless the product scope and safeguards are explicitly revised.
- Describe outputs as illustrative scenarios, estimates, or demo metrics. Do
  not imply they are real-farm measurements or decision-ready advice.
- Keep vendor names, logos, proprietary product terminology, and interface
  replicas out of product copy and assets. DairyPulse is not affiliated with,
  endorsed by, or integrated with any equipment or software vendor.
- Run `pnpm ci` and complete [the review checklist](docs/REVIEW_CHECKLIST.md).

## Workspace conventions

- `apps/*` contains deployable interfaces.
- `packages/*` contains reusable, typed modules.
- `tooling/*` contains developer tooling.
- Shared TypeScript settings extend `tsconfig.base.json`.
- Prefer pure functions and fixture builders so scenarios remain inspectable and
  reproducible.

## Pull requests

Keep pull requests narrowly scoped, explain any changed calculation or label,
and include UI screenshots for visual changes. A reviewer must verify the
data-policy and accuracy checks before merging.
