# Deployment policy

DairyPulse deployments are private, non-production demonstrations.

## Approved path

Use the Vercel project Git integration to create managed preview deployments.
Do not run `vercel --prod`, `vercel deploy`, or any CLI production deployment
command. Do not deploy from a workstation or attach production secrets.

## Required Vercel dashboard control

Before sharing any preview, the repository owner must enable Vercel Deployment
Protection in the project dashboard and restrict access to authorized viewers.
This setting cannot be reliably enforced by repository files, so it is a
required manual control.

## Repository controls

- `X-Robots-Tag` and `robots.txt` disallow indexing and crawling.
- Vercel and Next headers limit connections to `self`, disable framing, and
  reduce browser permissions.
- Browser production source maps are disabled.
- Standard generated directories and source maps are ignored by Git.
- The deployment must remain synthetic-data-only and must not receive uploads,
  authentication, database connections, or third-party integrations.

A protected preview is still not permission to use real farm, customer, vendor,
or operational data.
