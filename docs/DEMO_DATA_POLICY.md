# Demo data and accuracy policy

## Synthetic data only

All data in DairyPulse must be invented specifically for this prototype. It may
be plausible enough to make a scenario understandable, but it must not be
copied, transformed, inferred, or aggregated from a real farm, person, vendor,
inbox, report, device, service, or public dataset.

Do not commit CSV, spreadsheet, database, export, backup, log, image,
screenshot, browser capture, vendor-console artifact, or document containing
operational information. The repository guard rejects common data and secret
file formats.

## Narrow fixture exception

CSV and TSV remain blocked by default. A future fixture is permitted only if it
is located beneath root `fixtures/**`, is no larger than 64 KiB, and includes
the exact marker `DAIRYPULSE_SYNTHETIC_FIXTURE` within its first 2 KiB. This is
an exception for small textual fixtures only. XLSX, databases, archives,
captures, backups, and secret-bearing formats are forbidden everywhere, even
under `fixtures/**`.

The marker signals that the fixture was intentionally invented. It does not
reduce the review requirement: values, names, and scenarios must still be newly
created and clearly synthetic.

## Required labeling

Any metric, recommendation-like prompt, alert, chart, or table must clearly
communicate that it is a demo scenario or illustrative estimate. It must not
claim live monitoring, validated accuracy, prediction, accounting treatment,
clinical relevance, or decision suitability.

Use language such as:

- `illustrative scenario`
- `demo estimate`
- `assumption`
- `modelled change`

Avoid language such as:

- `live`, `measured`, `actual`, or `verified`
- `guaranteed savings` or `proven outcome`
- `health recommendation`, `diagnosis`, or `treatment`
- `official integration`, `certified partner`, or `vendor-approved`

## Vendor neutrality

DairyPulse has no affiliation with equipment manufacturers, dairy software
providers, feed suppliers, financial institutions, or other vendors. Do not
use their names, marks, screenshots, proprietary terminology, or interface
patterns in product assets or copy.

## Review responsibility

The author and reviewer both confirm that a change contains no real-world data,
does not overstate accuracy, and does not create an implied vendor relationship.
See [the review checklist](REVIEW_CHECKLIST.md) before merging.
