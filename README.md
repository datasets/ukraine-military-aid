Governments had allocated about €196 billion of military aid to Ukraine between January 2022 and October 2026, part of about €400 billion in all aid, according to the Kiel Institute's Ukraine Support Tracker.

## What stands out

- **The US allocated a third of the military aid; European donors allocated nearly two-thirds.** The US allocated about €65 billion. Germany (€25 billion), the UK (€17 billion), the EU's own institutions (€16 billion), Denmark (€11 billion) and the Netherlands (€10 billion) come next. European donors together (geographic Europe, including the EU's institutions) allocated about €124 billion.
- **New US military aid all but stopped in 2025.** The US allocated about half of all military aid each year from 2022 to 2024. From January 2025 to October 2026 it allocated about 1%: under €1 billion of the €70 billion allocated, while European donors allocated about 94%. Other donors' running total passed the US's in March 2025.
- **Western guns and rockets.** Kiel counts about 760 heavy howitzers (155mm and 152mm) and 84 rocket launchers allocated, with 540 and 65 of them confirmed delivered. The most common systems: the US-made M777 towed howitzer (about 190, from the US, Australia and Canada), the M109 (about 140, from seven donors), the French-made Caesar (74: France 54, Denmark 19, Luxembourg 1; 49 confirmed delivered) and the US HIMARS rocket launcher (44, three of them from Germany; 35 confirmed delivered).
- **Small countries gave the most for their size.** Denmark's military aid allocated from 2022 to October 2026 adds up to about 3.2% of its 2021 GDP and Estonia's to 2.9%; the US's to about 0.3%. All donor governments together allocated about 0.27% of their 2021 GDP in military aid, spread over nearly five years.
- **Pledges run ahead of delivery.** Donors had committed about €590 billion in all aid, half as much again as the €400 billion allocated.

## Stories from this data

- [Small for donors, big for Ukraine: the West's military aid in numbers](https://datahub.io/blog/west-military-aid-ukraine): Over nearly five years, military aid to Ukraine came to under half of one percent of a single year's GDP for the countries that gave it.

## Data

Six CSV files built from release 32 of the Kiel Institute's Ukraine Support Tracker, which covers 24 January 2022 to 31 October 2026. Money is in € billion at current prices.

- `data/aid-by-donor.csv`: one row per donor (41 governments and the EU's institutions), with military, financial and humanitarian aid allocated and committed, 2021 GDP, aid as a share of GDP (Kiel's figures, plus military aid as a share of GDP computed here), the member states' attributed share of EU-level aid, and a rank by military aid.
- `data/aid-by-month.csv`: one row per month from January 2022, with aid allocated by type and by donor group (US, Europe, others), US and non-US military aid, and running totals of military aid.
- `data/military-aid-by-donor-month.csv`: military aid allocated by each donor in each month (long format).
- `data/heavy-weapons-by-donor.csv`: units of heavy weapons allocated and confirmed delivered by each donor in Kiel's five headline categories: 155mm/152mm howitzers, rocket launchers (MLRS), tanks, air defence missile systems and infantry fighting vehicles, with Kiel's "Western country" flag.
- `data/heavy-weapon-systems.csv`: every heavy-weapon system in Kiel's entries (tanks, howitzers, armoured vehicles, air defence, aircraft and more), by donor, with units allocated and delivered and how many entries gave no number.
- `data/artillery-by-system.csv`: howitzers and rocket launchers of every calibre by system with all donors combined (all M109 versions counted as one system), ranked by units.

**Allocated** means delivered or specified for delivery; **committed** means pledged, including aid not yet specified. Kiel uses allocations as its main measure.

## Caveats

- **Weapon counts are lower bounds.** Nearly one in five heavy-weapon entries gives no number of units, and "delivered" counts only deliveries Kiel could confirm from public sources: the US's 305 infantry fighting vehicles show none delivered, for instance. Ammunition, drones and small arms are valued in euros but not counted here.
- **In-kind aid is valued by Kiel.** Weapons from stocks are priced from market or replacement costs in Kiel's price list, so values for older or Soviet-era equipment are estimates.
- **Current prices.** Amounts are not adjusted for inflation; Kiel converts each entry at the exchange rate of its month.
- **Who paid is not who made it.** European money that buys US weapons, such as contributions to NATO's PURL scheme, counts as the European donor's aid. In January to October 2026 Ukraine itself chose the equipment for more than half of military aid (donors paid, Ukraine bought), up from almost none in 2022 (Kiel's classification of dated allocations, at constant 2021 prices).
- **Months.** About €1.7 billion of military aid (mostly Italy's and France's) has no known month, so the monthly files add to slightly less than the donor totals.
- **Scope.** Government-to-government aid only: no private donations, no IMF or World Bank lending in its own name, nothing to other countries. Aid from China and India is recorded as zero.
- **Revisions.** Each release revises earlier entries as new information appears, so figures may differ from older Kiel publications.

## Source and licence

Kiel Institute for the World Economy, [Ukraine Support Tracker](https://www.kielinstitut.de/research/topics/war-against-ukraine/ukraine-support-tracker/), release 32 (data to 31 October 2026), downloaded on 5 December 2026. Method: [Dataset Documentation](https://www.kielinstitut.de/fileadmin/Dateiverwaltung/Subject_Dossiers_Topics/Ukraine/Ukraine_Support_Tracker/Dataset_Documentation.pdf). See `archive/PROVENANCE.md`.

Please cite: Trebesch, C. et al. (2026). "The Ukraine Support Tracker: Which countries help Ukraine and how?" Kiel Working Paper No. 2218, Kiel Institute for the World Economy. This is DataHub's tidy compilation of the tracker; it is not an official Kiel Institute product.

Licence: the Kiel Institute's terms of use apply ([legal notice](https://www.kielinstitut.de/legal-notice/), section 3). They say: "Unless otherwise specified by a relevant license (e.g., a Creative Commons license), the use of data sets and graphics is permitted exclusively for journalistic, scientific, and editorial purposes. The resale, licensing, or provision of the data and graphics as a standalone product or within commercial databases or platforms is not permitted." The tracker carries no Creative Commons licence. This is not an open licence: use the data for journalistic, scientific or editorial work, credit the Kiel Institute, and do not resell it or provide it as a standalone product or within commercial databases or platforms.

## Upkeep

This dataset is updated quarterly, when Kiel publishes a new release (every few months). A GitHub Actions job checks the tracker page on the 12th of each month and downloads the current workbook. If the data changed, the rebuilt files go to a review branch with an issue, not straight to the main branch, so the dated figures above and in the chart descriptions can be updated and checked first. The build fails, and publishes nothing, if a sheet or column it needs moves or the totals stop adding up.
