# DairyPulse review checklist

Complete this checklist for every pull request.

## Scope and product claims

- [ ] The change remains a private, vendor-neutral demonstration.
- [ ] It does not add authentication, a database, file uploads, external APIs,
      vendor integrations, SMS/email delivery, payment flows, or data persistence.
- [ ] It does not give health, clinical, accounting, financial, or purchasing
      advice.
- [ ] Product copy does not claim live monitoring, guaranteed outcomes, or
      validated forecasts.

## Synthetic data and vendor neutrality

- [ ] All values, names, and examples are newly invented and deterministic.
- [ ] No real farm, person, customer, employee, vendor, telemetry, inbox,
      export, image, or operational record is present.
- [ ] No prohibited data or secret file type has been added.
- [ ] No vendor brand, logo, proprietary screen, product wording, integration,
      endorsement, certification, or affiliation claim is included.
- [ ] Metrics and charts use clear `demo`, `illustrative`, or `estimate`
      labels where needed.

## Engineering and interface quality

- [ ] Scenario calculations are pure, typed, deterministic, and unit tested.
- [ ] Assumptions and formula explanations change with the relevant metric.
- [ ] Empty, error, and extreme-but-valid demo states have been considered.
- [ ] Keyboard navigation, focus visibility, semantic structure, contrast, and
      color-independent status cues have been checked.
- [ ] Responsive layouts work at compact and wide viewports.
- [ ] `pnpm ci` passes locally or in CI, including guardrails.
- [ ] Deployment remains non-indexed and uses no production secrets.
