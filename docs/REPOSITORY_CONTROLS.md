# Required repository controls

Repository files provide guardrails, but GitHub and Vercel dashboard settings
are also required.

## GitHub ruleset for main

The repository owner must configure a GitHub ruleset or branch protection rule
for `main` that requires a pull request, at least one approval, Code Owner
review, and the CI workflow's successful status check. Direct pushes, force
pushes, and branch deletion should be restricted.

`.github/CODEOWNERS` routes review to the owner, but it does not itself make
review mandatory. The ruleset is the enforcement point.

## Secret scanning and push protection

In GitHub repository settings, enable Secret Scanning and Push Protection when
available for this private repository. These controls may depend on the GitHub
plan and cannot be enabled reliably through the repository API. Record any
exception privately and keep the local and CI guardrails enabled.

## Action and dependency hygiene

GitHub Actions in CI are pinned to reviewed commit SHAs. Dependabot watches
both npm dependencies and GitHub Actions. Review updates before merging, retain
the lockfile, and use `pnpm install --frozen-lockfile` in CI.
