# Contributing to DairyPulse

DairyPulse is a private, vendor-neutral prototype for illustrating operational
scenarios in robotic dairy environments. Contributions must preserve its
synthetic-data-only and informational-demo boundaries.

## Before you open a pull request

- Use only deterministic, invented demo records. Do not import, paste, upload, or derive examples from farm operations, customers, staff, vendors, inboxes, exports, telemetry, screenshots, browser captures, or vendor consoles.
- Do not add authentication, databases, SMS/email delivery, external vendor integrations, payment flows, health recommendations, accounting, or price forecasting unless the product scope and safeguards are explicitly revised.
- Describe outputs as illustrative scenarios, estimates, or demo metrics. Do not imply they are real-farm measurements or decision-ready advice.
- Keep vendor names, logos, proprietary product terminology, interface replicas, screenshots, and console data out of product copy and assets. DairyPulse is not affiliated with, endorsed by, or integrated with any equipment or software vendor.
- Do not use a CLI production-deploy command. Production deployment is disabled by policy; see [the deployment policy](docs/DEPLOYMENT_POLICY.md).
- Run `pnpm ci` and complete [the review checklist](docs/REVIEW_CHECKLIST.md).

## Fixture rule

Data-like files are blocked by default. The only future exception is a small
CSV or TSV file under root `fixtures/**` with
`DAIRYPULSE_SYNTHETIC_FIXTURE` in its first 2 KiB. It must be at most 64 KiB,
newly invented, and independently reviewed. Spreadsheet, database, archive,
capture, and credential formats remain forbidden everywhere.

## Local quality gate

Run `pnpm install` once in a normal clone to configure
`.githooks/pre-commit`. The hook runs `pnpm check:guardrails:staged` before
each commit; CI additionally scans the complete reachable Git history. Do not
bypass the hook. If a shallow clone prevents a full-history check, fetch the
full history before running `pnpm ci`.

## Workspace conventions

- `apps/*` contains deployable interfaces.
- `packages/*` contains reusable, typed modules.
- `tooling/*` contains developer tooling.
- Shared TypeScript settings extend `tsconfig.base.json`.
- Prefer pure functions and fixture builders so scenarios remain inspectable and reproducible.

## Pull requests

Keep pull requests narrowly scoped, explain any changed calculation or label,
and include UI screenshots only when they are wholly invented mockups. A
reviewer must verify the data-policy and accuracy checks before merging.

## Security incidents

If real data enters the working tree or any commit, stop work and follow
[SECURITY.md](SECURITY.md): remove it, rewrite affected history, force-push the
sanitized branch, and coordinate with the repository owner. If a credential is
involved, rotate or revoke it before rewriting history.
