# Provenance

Retrieved 2026-12-05 by `scripts/fetch.mjs`. No key or login is needed. Every request sends `User-Agent: datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)`; no personal details. The Kiel Institute's terms of use were read before the download (see Licence).

## What was fetched

The Kiel Institute for the World Economy is the producer of the Ukraine Support Tracker; its workbook is the primary source. No republisher is used.

| File here | Source URL | Notes |
|---|---|---|
| `kiel-ukraine-support-tracker.xlsx` | https://www.kielinstitut.de/fileadmin/Dateiverwaltung/IfW-Publications/fis-import/e5f7a02a-009d-4147-9ff5-3b970411aa97-Ukraine_Support_Tracker__Release_32.xlsx | Release 32, "covering January 24, 2022 to October 31, 2026" (its ReadMe sheet). 93 sheets: the entry-level main data, country and group summaries, the data behind Kiel's figures, and auxiliary sheets (prices, exchange rates, deflators, heavy-weapon stocks). 13.8 MB |
| `kiel-ukraine-support-tracker-page.html` | https://www.kielinstitut.de/research/topics/war-against-ukraine/ukraine-support-tracker/ | The tracker page ("Update from December 03, 2026"), which carries the workbook link, the scope statement and the documentation links. Checked for embedded API keys or tokens: none found, nothing redacted |
| `kiel-legal-notice.html` | https://www.kielinstitut.de/legal-notice/ | Kiel's legal notice, whose section 3 sets the terms of use for its data sets (quoted below). Checked for tokens: none |

`sources.json` records each URL, size, sha256, retrieval date and the release number. The workbook URL changes with each release (a random id plus the release number), so `fetch.mjs` reads the page and takes the one `.xlsx` link named `Ukraine_Support_Tracker`; it stops, writing nothing, if there is not exactly one such link, on an HTTP error, a non-xlsx response or a file under 5 MB. The two HTML pages are archived for provenance only; if the legal notice fails, the archived copy is kept.

## What the build uses

`scripts/build.mjs` (no dependencies; a small xlsx reader in `scripts/xlsx.mjs`) reads five sheets, finding columns by their labels:

- **Country Summary (€)** for `aid-by-donor.csv`: allocations and commitments by type, GDP 2021 in euros, Kiel's % of GDP figures and the attributed EU share. The European Investment Bank appears in a stray row above the table header and is not in Kiel's table or its Total row; it is left out (EIB lending is folded into the member states' attributed EU share).
- **Fig 1. Allocated over time** for `aid-by-month.csv`. US military aid per month is Kiel's "Military aid, allocated" minus "Military aid, allocated (€ billion), without US".
- **Allocations per Month Military** for `military-aid-by-donor-month.csv` (the sheet's total columns are labelled "commitments" but the sheet title and description say allocations, and its months add to Fig 1's military allocations).
- **Bilateral Assistance, MAIN DATA** (about 6,000 entries) for the three heavy-weapon files: the 559 entries with `item_type` "Heavy weapon", summing `item_numb` (units allocated) and `item_numb_deliv` (units delivered); "undisclosed" or "." counts as no number.
- **In-kind Military per Country** only as a cross-check: for every donor and each of the five categories, the units built from the main data equal this sheet's "Committed" and "Delivered" columns exactly. (The sheet calls them "Committed", but they are the allocation entries; the main data's heavy-weapon entries are all allocations.)

Checks (the build stops if any fails): every sheet and labelled column is present; every donor is known; the three aid types add to each donor's total, allocated and committed; Kiel's % of GDP matches total over GDP; the donors add to the Total row; the US is the largest military donor; Fig 1 runs month by month from January 2022 for at least 58 months, its aid types and its donor groups each add to its total, and US military aid is never negative; each donor's months add to the sheet's tracked total, every month's donors add to Fig 1's military aid, and no donor's dated aid exceeds its summary total; every heavy-weapon entry is an allocation; the five-category counts match the In-kind sheet; the M777, Caesar and HIMARS counts do not fall below 190, 70 and 44. On 2026-12-05 all checks passed.

Known gaps between sheets: Kiel's summary gives €195.95 billion of military aid; the monthly sheets give €194.29 billion with a month and €0.47 billion "untracked"; the remaining difference is in France's and Italy's entries (Italy €1.30 billion and France €0.32 billion not in the monthly sheet). `military-aid-by-donor-month.csv` keeps the dated amounts only.

System names in `artillery-by-system.csv` are lightly normalised by `ART_NAME` in the build (for example "M109 A3GM 155mm howitzer" and "M109 155mm howitzer" both become "M109"; "CAESAR artillery howitzer" becomes "Caesar"). Kiel's own names are kept in `heavy-weapon-systems.csv`.

## Licence

Kiel Institute legal notice, section 3 "Copyright", as retrieved on 2026-12-05:

> The content published on this website—such as images, photos, graphics, video clips, data sets, and text—is generally protected by copyright. Any unauthorized use, including but not limited to the reproduction, modification, or distribution of this copyrighted content, is prohibited. Exceptions to this are official media releases and the images posted there for the media: These releases may be used and reproduced. If content on this website is marked with a CC license ( Sharing Globally – Creative Commons ), the terms of the respective CC license specified shall apply, notwithstanding the foregoing. Unless otherwise specified by a relevant license (e.g., a Creative Commons license), the use of data sets and graphics is permitted exclusively for journalistic, scientific, and editorial purposes. The resale, licensing, or provision of the data and graphics as a standalone product or within commercial databases or platforms is not permitted.

The workbook and tracker page carry no Creative Commons or other licence; the workbook asks users to cite Kiel Working Paper No. 2218. These are semi-closed terms, not an open licence. They do not expressly permit redistributing the data as a standalone dataset, and they forbid provision "as a standalone product or within commercial databases or platforms". DataHub publishes this compilation free of charge, with full credit, for journalistic, scientific and editorial use, under the Factory's decision to host semi-closed sources and record their terms (2026-12-04); it records the terms in `datapackage.json` (`licenses`: "Kiel Institute Terms of Use") and the README, and will take the data down if the Kiel Institute objects. Factual figures such as aid amounts and unit counts are not protected by copyright in the US; the terms above still govern the Kiel workbook itself.

Archived workbook: sha256 `d3e1bac6fa333d45e1c31f368adcd5ddc7d11fb6e14672816d075625f55a0389`.
