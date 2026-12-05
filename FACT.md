# Fact check: ukraine-military-aid

Claims to check (README lede, "What stands out" and Caveats; datapackage.json description and the three view descriptions and labels; PACK.md). All from the archived Kiel workbook, release 32 (`archive/kiel-ukraine-support-tracker.xlsx`, retrieved 2026-12-05), via `data/*.csv`:

- Military aid allocated, all donors: 195.95 (€ billion) ("about €196 billion", "tops €195 billion"); all aid allocated 399.65 ("about €400 billion"); all aid committed 587.32 ("about €590 billion", "half as much again": ratio 1.47).
- US military 64.96 ("about €65 billion", "a third": 33.2%); Germany 25.41; UK 16.92; EU institutions 16.27; Denmark 10.75; Netherlands 10.09. Geographic Europe (Kiel's flag, incl. EU institutions) 123.77 ("about €124 billion", "nearly two-thirds": 63.2%).
- US share of military aid allocated by year: 2022 55.6%, 2023 49.8%, 2024 49.7% ("about half"); Jan 2025 to Oct 2026: US 0.83 of 69.83 = 1.2% ("about 1%", "under €1 billion of the €70 billion").
- Running totals: US cumulative last at or above everyone else's in February 2025; non-US ahead from March 2025. October 2026: US 64.96, others 129.32 ("about €130bn", "passed €125 billion").
- Howitzers 155/152mm: 759 allocated, 542 delivered ("about 760", "540"); MLRS 84 and 65.
- Systems (artillery-by-system.csv): M777 193 allocated / 190 delivered ("about 190"); M109 141 ("about 140", donors listed: 7); Caesar 74 (France 54, Denmark 19, Luxembourg 1); HIMARS 44 (US 41, Germany 3).
- Military aid as % of 2021 GDP: Denmark 3.19, Estonia 2.85, US 0.33; all 41 governments 0.273 (sum of military over sum of GDP, EU institutions excluded).
- Heavy-weapon entries with no number: 102 of 559 (18%, "nearly one in five"); US IFVs 305 allocated, 0 delivered.
- European donors (Kiel geographic flag) Jan 2025 to Oct 2026: 65.49 of 69.83 = 93.8% ("about 94%"), from military-aid-by-donor-month.csv.
- Undated military aid: 195.95 - 194.29 = 1.66 ("about €1.7 billion"); Italy 1.30, France 0.32.
- 2026 (Jan-Oct): Ukraine chose the equipment for 51.7% of military aid (Kiel's sheet "Fig A38 Who Chooses Weapons"; 0.3% in Feb-Dec 2022).
- Licence quote: Kiel legal notice section 3 (`archive/kiel-legal-notice.html`; live at https://www.kielinstitut.de/legal-notice/).

Recompute (dataset root; Node 18+, no dependencies):

```sh
node scripts/build.mjs   # rebuilds data/ from the archived workbook and prints the totals; then:
node --input-type=module -e '
import {readFileSync} from "node:fs"; import {parseCSV} from "./scripts/csv.mjs";
const L=f=>parseCSV(readFileSync("data/"+f,"utf8")).records, s=(a,k)=>a.reduce((x,r)=>x+ +r[k],0);
const d=L("aid-by-donor.csv"), m=L("aid-by-month.csv"), h=L("heavy-weapons-by-donor.csv"), a=L("artillery-by-system.csv"), sy=L("heavy-weapon-systems.csv");
const bil=d.filter(r=>r.iso3), eu=d.filter(r=>r.europe==="true"), win=(x,y)=>m.filter(r=>r.month>=x&&r.month<=y);
console.log(JSON.stringify({mil:s(d,"military_allocated"), all:s(d,"total_allocated"), committed:s(d,"total_committed"),
 top6:d.slice(0,6).map(r=>[r.donor,+r.military_allocated]), europe:s(eu,"military_allocated"),
 us_share_by_period:[["2022-01","2022-12"],["2023-01","2023-12"],["2024-01","2024-12"],["2025-01","2026-10"]].map(([x,y])=>[x,y,s(win(x,y),"military_allocated_us"),s(win(x,y),"military_allocated")]),
 last:m.at(-1), pct_gdp:{all:s(bil,"military_allocated")/s(bil,"gdp_2021")*100, top:[...bil].sort((p,q)=>q.military_allocated_pct_gdp-p.military_allocated_pct_gdp).slice(0,3).map(r=>[r.donor,+r.military_allocated_pct_gdp])},
 categories:[...new Set(h.map(r=>r.category))].map(c=>[c,s(h.filter(r=>r.category===c),"units_allocated"),s(h.filter(r=>r.category===c),"units_delivered")]),
 artillery_top:a.slice(0,10).map(r=>[r.system,+r.units_allocated,+r.units_delivered,r.donors]), undisclosed:[s(sy,"entries_number_undisclosed"),s(sy,"entries")]},null,1))'
```
