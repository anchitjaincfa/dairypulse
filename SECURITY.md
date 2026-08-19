# Security and privacy boundaries

DairyPulse is a private prototype and must remain synthetic-data-only. It is
not a system of record and must not receive credentials, personal information,
farm telemetry, health records, operational exports, screenshots, browser
captures, vendor-console data, or vendor API keys.

## Incident procedure

1. Stop further sharing, deployment, and branch merging.
2. For real data in the current tree or Git history, remove the material and rewrite every affected commit. Force-push the sanitized branch and ask collaborators to replace local copies.
3. For a credential, token, certificate, private key, or connection string, revoke or rotate it immediately. Removing it from Git history is required but does not make the exposed credential safe.
4. Notify the repository owner privately with the affected commit SHA, exposure scope, remediation status, and any remaining risk.
5. Verify the repaired branch with `pnpm check:guardrails` and the CI workflow before resuming work.

Do not open a public issue for an exposure. Treat every deployment as a
non-production demo until a separate security and privacy review explicitly
changes that status.
