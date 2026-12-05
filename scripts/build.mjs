// Build data/*.csv from the archived Kiel Institute Ukraine Support Tracker workbook.
//   node scripts/build.mjs        (no dependencies; Node 18+)
//
// Sheets used: "Country Summary (€)", "Fig 1. Allocated over time",
// "Allocations per Month Military", "Bilateral Assistance, MAIN DATA" and, as a
// cross-check only, "In-kind Military per Country". Sheets and columns are found
// by their labels, and the build stops if any check fails, so a reshaped or
// truncated workbook can never replace the published data.
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readSheet } from "./xlsx.mjs";
import { toCSV } from "./csv.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const XLSX = join(ROOT, "archive", "kiel-ukraine-support-tracker.xlsx");
const OUT = join(ROOT, "data");
const MIN_MONTHS = 58; // release 32 runs to October 2026 (month 58 from January 2022)

const fail = (msg) => { console.error(`build: FAILED: ${msg}`); process.exit(1); };
const check = (ok, msg) => { if (!ok) fail(msg); };
const num = (v) => (typeof v === "number" ? v : v === "" || v === "." ? null : Number.isFinite(+v) ? +v : null);
const r4 = (v) => (v === null || v === undefined ? "" : Math.round(v * 1e4) / 1e4);
const r2 = (v) => (v === null || v === undefined ? "" : Math.round(v * 100) / 100);
const near = (a, b, tol = 0.01) => Math.abs(a - b) <= tol;

const ISO3 = {
  Australia: "AUS", Austria: "AUT", Belgium: "BEL", Bulgaria: "BGR", Canada: "CAN", Croatia: "HRV", Cyprus: "CYP",
  Czechia: "CZE", Denmark: "DNK", Estonia: "EST", Finland: "FIN", France: "FRA", Germany: "DEU", Greece: "GRC",
  Hungary: "HUN", Iceland: "ISL", Ireland: "IRL", Italy: "ITA", Japan: "JPN", Latvia: "LVA", Lithuania: "LTU",
  Luxembourg: "LUX", Malta: "MLT", Netherlands: "NLD", "New Zealand": "NZL", Norway: "NOR", Poland: "POL",
  Portugal: "PRT", "South Korea": "KOR", Romania: "ROU", Slovakia: "SVK", Slovenia: "SVN", Spain: "ESP",
  Sweden: "SWE", Switzerland: "CHE", Turkiye: "TUR", "United Kingdom": "GBR", "United States": "USA",
  China: "CHN", Taiwan: "TWN", India: "IND",
  "EU (Commission and Council)": "", "European Investment Bank": "",
};
const DONOR_NAME = { "EU (Commission and Council)": "EU institutions (Commission and Council)" };
const donorName = (d) => DONOR_NAME[d] || d;

const sheet = (name) => { try { return readSheet(XLSX, name); } catch (e) { fail(`sheet "${name}" missing`); } };
const findRow = (rows, pred, what) => { const i = rows.findIndex(pred); check(i >= 0, `${what} not found`); return i; };

// ---------- 1. aid-by-donor.csv (Country Summary (€)) ----------
const cs = sheet("Country Summary (€)");
const csH = findRow(cs, (r) => r[1] === "Country" && r[2] === "EU member", "Country Summary header");
const head = cs[csH], unit = cs[csH + 1];
const col = (label, u, nth = 0) => {
  const hits = head.map((h, i) => (h === label && unit[i] === u ? i : -1)).filter((i) => i >= 0);
  check(hits.length > nth, `Country Summary column "${label}" (${u})`);
  return hits[nth];
};
const C = {
  eu: 2, europe: 3,
  fin_a: col("Financial allocations", "€ billion"), hum_a: col("Humanitarian allocations", "€ billion"),
  mil_a: col("Military allocations", "€ billion"), tot_a: col("Total bilateral allocations", "€ billion"),
  fin_c: col("Financial commitments", "€ billion"), hum_c: col("Humanitarian commitments", "€ billion"),
  mil_c: col("Military commitments", "€ billion"), tot_c: col("Total bilateral commitments", "€ billion"),
  gdp: col("GDP (2021)", "€ billion"),
  tot_a_pct: col("Total bilateral allocations", "% 2021 GDP"), tot_c_pct: col("Total bilateral commitments", "% 2021 GDP"),
  eu_share_a: col("Share in total EU allocations", "€ billion"),
  tot_eu_a: col("Total bilateral and EU allocations", "€ billion"), tot_eu_a_pct: col("Total bilateral and EU allocations", "% 2021 GDP"),
};
const donors = [];
let csTotal = null;
for (let i = csH + 2; i < cs.length; i++) {
  const r = cs[i], name = r[1];
  if (name === "Total") { csTotal = r; break; }
  if (!name) continue;
  check(name in ISO3, `unknown donor "${name}" in Country Summary`);
  const v = (k) => { const x = num(r[C[k]]); check(x !== null && x >= -1e-9, `${name} ${k} = ${r[C[k]]}`); return Math.max(0, x); };
  const d = {
    donor: donorName(name), iso3: ISO3[name], eu_member: r[C.eu] === 1 || r[C.eu] === "1" ? "true" : "false",
    europe: r[C.europe] === 1 || r[C.europe] === "1" ? "true" : "false",
    military_allocated: v("mil_a"), financial_allocated: v("fin_a"), humanitarian_allocated: v("hum_a"), total_allocated: v("tot_a"),
    military_committed: v("mil_c"), financial_committed: v("fin_c"), humanitarian_committed: v("hum_c"), total_committed: v("tot_c"),
    gdp_2021: v("gdp"), total_allocated_pct_gdp: v("tot_a_pct"), total_committed_pct_gdp: v("tot_c_pct"),
    eu_share_allocated: v("eu_share_a"), total_incl_eu_share_allocated: v("tot_eu_a"), total_incl_eu_share_allocated_pct_gdp: v("tot_eu_a_pct"),
  };
  check(near(d.military_allocated + d.financial_allocated + d.humanitarian_allocated, d.total_allocated), `${name}: allocation types do not add to total`);
  check(near(d.military_committed + d.financial_committed + d.humanitarian_committed, d.total_committed), `${name}: commitment types do not add to total`);
  if (d.gdp_2021 > 0) {
    check(near(d.total_allocated / d.gdp_2021 * 100, d.total_allocated_pct_gdp, 0.001), `${name}: % GDP does not match`);
    d.military_allocated_pct_gdp = d.military_allocated / d.gdp_2021 * 100;
  } else d.military_allocated_pct_gdp = null;
  donors.push(d);
}
check(csTotal, "Country Summary Total row");
check(donors.length >= 42, `only ${donors.length} donors`);
for (const [k, c] of [["military_allocated", "mil_a"], ["total_allocated", "tot_a"], ["total_committed", "tot_c"]]) {
  const s = donors.reduce((a, d) => a + d[k], 0);
  check(near(s, num(csTotal[C[c]]), 0.05), `${k}: donors add to ${s}, Total row says ${csTotal[C[c]]}`);
}
const ranked = [...donors].sort((a, b) => b.military_allocated - a.military_allocated);
ranked.forEach((d, i) => { d.military_allocated_rank = i + 1; });
check(ranked[0].donor === "United States", "largest military donor is no longer the United States: review the README");

// ---------- 2. aid-by-month.csv (Fig 1. Allocated over time) ----------
const f1 = sheet("Fig 1. Allocated over time");
const f1H = findRow(f1, (r) => r[1] === "Month", "Fig 1 header");
const F = Object.fromEntries(f1[f1H].map((h, i) => [h, i]));
const need = ["United States, allocated (€ billion)", "Europe, allocated (€ billion)", "Other donors, allocated (€ billion)",
  "Total aid, committed (€ billion)", "Total aid, allocated (€ billion)", "Financial aid, allocated (€ billion)",
  "Humanitarian aid, allocated (€ billion)", "Military aid, allocated (€ billion)", "Military aid, allocated (€ billion), without US"];
for (const n of need) check(n in F, `Fig 1 column "${n}"`);
const excelMonth = (serial) => { const d = new Date(Date.UTC(1899, 11, 30) + serial * 864e5); return d.toISOString().slice(0, 7); };
const months = [];
let cumUS = 0, cumOther = 0, cumAll = 0;
for (let i = f1H + 1; i < f1.length; i++) {
  const r = f1[i];
  if (typeof r[1] !== "number") break;
  const g = (n) => { const x = num(r[F[n]]); check(x !== null, `Fig 1 row ${i} ${n}`); return x; };
  const m = {
    month: excelMonth(r[1]),
    military_allocated: g(need[7]), financial_allocated: g(need[5]), humanitarian_allocated: g(need[6]), total_allocated: g(need[4]),
    total_committed: g(need[3]),
    us_allocated: g(need[0]), europe_allocated: g(need[1]), other_donors_allocated: g(need[2]),
  };
  m.military_allocated_us = g(need[7]) - g(need[8]);
  m.military_allocated_excl_us = g(need[8]);
  check(m.military_allocated_us > -1e-6, `${m.month}: US military aid negative`);
  m.military_allocated_us = Math.max(0, m.military_allocated_us);
  check(near(m.military_allocated + m.financial_allocated + m.humanitarian_allocated, m.total_allocated), `${m.month}: types do not add up`);
  check(near(m.us_allocated + m.europe_allocated + m.other_donors_allocated, m.total_allocated), `${m.month}: donor groups do not add up`);
  cumUS += m.military_allocated_us; cumOther += m.military_allocated_excl_us; cumAll += m.military_allocated;
  m.military_allocated_cumulative = cumAll; m.military_allocated_us_cumulative = cumUS; m.military_allocated_excl_us_cumulative = cumOther;
  months.push(m);
}
check(months.length >= MIN_MONTHS, `only ${months.length} months in Fig 1`);
check(months[0].month === "2022-01", `Fig 1 starts at ${months[0].month}`);
months.forEach((m, i) => { const d = new Date(Date.UTC(2022, i, 1)).toISOString().slice(0, 7); check(m.month === d, `Fig 1 month ${i + 1} is ${m.month}, expected ${d}`); });

// ---------- 3. military-aid-by-donor-month.csv (Allocations per Month Military) ----------
const am = sheet("Allocations per Month Military");
const amH = findRow(am, (r) => r[1] === "Country" && r[3] === 1, "monthly military header");
const tracked = am[amH].indexOf("Total tracked commitments over time"), untracked = am[amH].indexOf("Total untracked commitments over time");
check(tracked > 0 && untracked > 0, "monthly military total columns");
const nMonths = tracked - 3;
check(nMonths === months.length, `monthly military has ${nMonths} months, Fig 1 has ${months.length}`);
const donorMonth = [], undated = {};
for (let i = amH + 2; i < am.length; i++) {
  const r = am[i], name = r[1];
  if (name === "Total") break;
  if (!name) continue;
  check(name in ISO3, `unknown donor "${name}" in monthly military`);
  let s = 0;
  for (let k = 0; k < nMonths; k++) {
    const x = num(r[3 + k]); check(x !== null && x > -1e-9, `${name} month ${k + 1}`);
    s += x;
    donorMonth.push({ donor: donorName(name), iso3: ISO3[name], month: months[k].month, military_allocated: Math.max(0, x) });
  }
  check(near(s, num(r[tracked])), `${name}: months add to ${s}, sheet says ${r[tracked]}`);
  undated[donorName(name)] = num(r[untracked]) || 0;
}
for (const d of donors) {
  const dated = donorMonth.filter((x) => x.donor === d.donor).reduce((a, x) => a + x.military_allocated, 0);
  d.military_allocated_dated = dated;
  // The monthly sheet and the summary differ slightly for a few donors (allocations
  // with no known month); the difference is reported, and must stay small.
  check(dated <= d.military_allocated + 0.01, `${d.donor}: dated military aid ${dated} exceeds total ${d.military_allocated}`);
}
for (let k = 0; k < nMonths; k++) {
  const s = donorMonth.filter((x) => x.month === months[k].month).reduce((a, x) => a + x.military_allocated, 0);
  check(near(s, months[k].military_allocated), `${months[k].month}: donors add to ${s}, Fig 1 says ${months[k].military_allocated}`);
}

// ---------- 4/5/6. heavy weapons (Bilateral Assistance, MAIN DATA) ----------
const md = sheet("Bilateral Assistance, MAIN DATA");
const M = Object.fromEntries(md[0].map((h, i) => [h, i]));
for (const n of ["donor", "measure", "item", "item_type", "item_sub_type", "item_numb", "item_numb_deliv", "sub_activity_id"]) check(n in M, `MAIN DATA column ${n}`);
const heavy = md.slice(1).filter((r) => /^heavy weapon$/i.test(String(r[M.item_type]).trim()));
check(heavy.length > 400, `only ${heavy.length} heavy-weapon rows`);
const units = (v) => { const x = num(v); return x === null ? null : x; };
const CATEGORY = [
  ["Howitzer (155mm/152mm)", (s) => /^(155mm|152mm) howitzer$/i.test(s)],
  ["Multiple rocket launcher (MLRS)", (s) => /^\d+mm MLRS$/i.test(s)],
  ["Tank", (s) => /^main battle tank \(MBT\)$/i.test(s)],
  ["Air defence missile system", (s) => /^Anti-aircraft surface-to-air missile \(SAM\) system \((short|medium|long)-range\)$/i.test(s)],
  ["Infantry fighting vehicle (IFV)", (s) => /^Infantry fighting vehicle \(IFV\)$/i.test(s)],
];
const catOf = (s) => (CATEGORY.find(([, f]) => f(s)) || [])[0] || "";

// 4. heavy-weapon-systems.csv: one row per donor, Kiel sub-type and system name.
const sys = new Map();
for (const r of heavy) {
  check(r[M.measure] === "Allocation", `heavy-weapon row ${r[M.sub_activity_id]} is a ${r[M.measure]}`);
  const donor = donorName(String(r[M.donor]).trim());
  check(String(r[M.donor]).trim() in ISO3, `unknown donor ${r[M.donor]} in MAIN DATA`);
  const subtype = String(r[M.item_sub_type]).trim().replace(/^Main battle tank/, "Main Battle Tank");
  const system = String(r[M.item]).trim().replace(/\s+/g, " ");
  const key = [donor, subtype, system].join("\u0000");
  const s = sys.get(key) || { donor, iso3: ISO3[String(r[M.donor]).trim()], weapon_type: subtype, category: catOf(subtype), system, units_allocated: 0, units_delivered: 0, entries: 0, entries_number_undisclosed: 0 };
  const n = units(r[M.item_numb]), d = units(r[M.item_numb_deliv]);
  if (n === null) s.entries_number_undisclosed++; else s.units_allocated += n;
  if (d !== null) s.units_delivered += d;
  s.entries++;
  sys.set(key, s);
}
const systems = [...sys.values()].sort((a, b) => a.weapon_type.localeCompare(b.weapon_type) || b.units_allocated - a.units_allocated || a.donor.localeCompare(b.donor) || a.system.localeCompare(b.system));

// 5. heavy-weapons-by-donor.csv: Kiel's five headline categories, checked against
//    the workbook's own "In-kind Military per Country" sheet.
const ik = sheet("In-kind Military per Country");
const ikH = findRow(ik, (r) => r[1] === "Western country" && r[2] === "Country", "In-kind header");
const ikBlocks = [["Howitzer (155mm/152mm)", "Howitzer (155/ 152mm)"], ["Multiple rocket launcher (MLRS)", "MLRS"], ["Tank", "Tanks"],
  ["Air defence missile system", "Anti-aircraft surface-to-air missile system"], ["Infantry fighting vehicle (IFV)", "Infantry fighting vehicle (IFV)"]];
const western = {};
const ikVals = {};
ikBlocks.forEach(([cat, label], k) => {
  const c0 = 1 + 6 * k;
  check(ik[ikH][c0 + 2] === label, `In-kind block ${k} is "${ik[ikH][c0 + 2]}", expected "${label}"`);
  for (let i = ikH + 2; i < ik.length; i++) {
    const r = ik[i], name = r[c0 + 1];
    if (!name) break;
    if (/not included/.test(name)) continue;
    western[donorName(name)] = r[c0] === 1 || r[c0] === "1";
    ikVals[cat + "|" + donorName(name)] = [num(r[c0 + 2]) || 0, num(r[c0 + 3]) || 0];
  }
});
const byDonor = [];
for (const d of donors) {
  for (const [cat] of CATEGORY) {
    const rows = systems.filter((s) => s.donor === d.donor && s.category === cat);
    const a = rows.reduce((x, s) => x + s.units_allocated, 0), dl = rows.reduce((x, s) => x + s.units_delivered, 0);
    const ref = ikVals[cat + "|" + d.donor];
    if (ref) check(near(a, ref[0], 0.001) && near(dl, ref[1], 0.001), `${d.donor} ${cat}: MAIN DATA gives ${a}/${dl}, In-kind sheet ${ref[0]}/${ref[1]}`);
    else check(a === 0, `${d.donor} ${cat}: ${a} units but not in the In-kind sheet`);
    if (d.donor.startsWith("EU institutions") || d.donor === "European Investment Bank") { check(a === 0, `${d.donor} has heavy weapons`); continue; }
    byDonor.push({ donor: d.donor, iso3: d.iso3, western: d.donor in western ? String(western[d.donor]) : "", category: cat, units_allocated: a, units_delivered: dl });
  }
}

// 6. artillery-by-system.csv: howitzers and rocket launchers of every calibre,
//    one row per system with donors combined. System names are lightly normalised
//    (variants of one gun under one name); Kiel's names stay in heavy-weapon-systems.csv.
const ART_NAME = [
  [/^M777/i, "M777"], [/^CAESAR/i, "Caesar"], [/^M109/i, "M109"], [/^Panzerhaubitze 2000/i, "PzH 2000"],
  [/^AS-90/i, "AS-90"], [/^RCH-155/i, "RCH 155"], [/^Archer/i, "Archer"], [/^L119/i, "L119"], [/^FH70/i, "FH70"],
  [/^D-30/i, "D-30"], [/^Bohdana/i, "Bohdana"], [/^AHS Krab/i, "Krab"], [/^M101/i, "M101"], [/^TRF1/i, "TRF1"],
  [/^DITA/i, "Dita"], [/^Dana/i, "Dana"], [/^M50 /i, "M50"], [/^Zusana-2|^Zuzana/i, "Zuzana 2"], [/^OTO Melara Mod 56/i, "Mod 56"],
  [/^2S1/i, "2S1 Gvozdika"], [/^HIMARS/i, "HIMARS"], [/^M270/i, "M270"], [/^RM-70/i, "RM-70"], [/^Mars II/i, "MARS II"],
];
const art = new Map();
for (const s of systems) {
  const isHow = /howitzer/i.test(s.weapon_type), isMlrs = /MLRS/i.test(s.weapon_type);
  if (!isHow && !isMlrs) continue;
  const hit = ART_NAME.find(([re]) => re.test(s.system));
  const name = hit ? hit[1] : s.system === "105mm howitzer" ? "Unnamed 105mm howitzer" : s.system.charAt(0).toUpperCase() + s.system.slice(1);
  const calibre = (s.weapon_type.match(/(\d+)mm/) || [])[1] || "";
  const key = name + "|" + calibre;
  const a = art.get(key) || { system: name, type: isMlrs ? "Multiple rocket launcher" : "Howitzer", calibre_mm: calibre, donors: new Set(), units_allocated: 0, units_delivered: 0 };
  if (s.units_allocated > 0 || s.entries_number_undisclosed > 0) a.donors.add(s.donor);
  a.units_allocated += s.units_allocated; a.units_delivered += s.units_delivered;
  art.set(key, a);
}
const artillery = [...art.values()].filter((a) => a.units_allocated > 0).sort((a, b) => b.units_allocated - a.units_allocated || a.system.localeCompare(b.system));
artillery.forEach((a, i) => { a.rank = i + 1; a.donors = [...a.donors].sort().join("; "); });
const find = (n) => artillery.find((a) => a.system === n) || fail(`artillery: no ${n}`);
check(find("M777").units_allocated >= 190, "M777 count dropped");
check(find("Caesar").units_allocated >= 70, "Caesar count dropped");
check(find("HIMARS").units_allocated >= 44, "HIMARS count dropped");

// ---------- write ----------
mkdirSync(OUT, { recursive: true });
const write = (file, cols, rows) => { writeFileSync(join(OUT, file), toCSV(cols, rows)); console.log(`${file}: ${rows.length} rows`); };
const bn = (rows, keys, f = r4) => rows.map((r) => { const o = { ...r }; for (const k of keys) o[k] = f(r[k]); return o; });

check(head[C.europe] === "Geographic Europe", "Geographic Europe column");
const donorCols = ["donor", "iso3", "eu_member", "europe", "military_allocated", "financial_allocated", "humanitarian_allocated", "total_allocated",
  "military_committed", "financial_committed", "humanitarian_committed", "total_committed", "gdp_2021",
  "military_allocated_pct_gdp", "total_allocated_pct_gdp", "total_committed_pct_gdp",
  "eu_share_allocated", "total_incl_eu_share_allocated", "total_incl_eu_share_allocated_pct_gdp", "military_allocated_rank"];
write("aid-by-donor.csv", donorCols, bn(ranked, ["military_allocated", "financial_allocated", "humanitarian_allocated", "total_allocated",
  "military_committed", "financial_committed", "humanitarian_committed", "total_committed", "gdp_2021", "military_allocated_pct_gdp",
  "total_allocated_pct_gdp", "total_committed_pct_gdp", "eu_share_allocated", "total_incl_eu_share_allocated", "total_incl_eu_share_allocated_pct_gdp"]).map((d) => ({ ...d, gdp_2021: r2(+d.gdp_2021 || 0) })));

const monthCols = ["month", "military_allocated", "financial_allocated", "humanitarian_allocated", "total_allocated", "total_committed",
  "us_allocated", "europe_allocated", "other_donors_allocated", "military_allocated_us", "military_allocated_excl_us",
  "military_allocated_cumulative", "military_allocated_us_cumulative", "military_allocated_excl_us_cumulative"];
write("aid-by-month.csv", monthCols, bn(months, monthCols.slice(1)));
write("military-aid-by-donor-month.csv", ["donor", "iso3", "month", "military_allocated"], bn(donorMonth, ["military_allocated"]));
const u = (v) => Math.round(v * 100) / 100;
write("heavy-weapons-by-donor.csv", ["donor", "iso3", "western", "category", "units_allocated", "units_delivered"], bn(byDonor, ["units_allocated", "units_delivered"], u));
write("heavy-weapon-systems.csv", ["donor", "iso3", "weapon_type", "category", "system", "units_allocated", "units_delivered", "entries", "entries_number_undisclosed"], bn(systems, ["units_allocated", "units_delivered"], u));
write("artillery-by-system.csv", ["rank", "system", "type", "calibre_mm", "units_allocated", "units_delivered", "donors"], bn(artillery, ["units_allocated", "units_delivered"], u));

// Summary for the README and the fact check.
const tot = (k) => donors.reduce((a, d) => a + d[k], 0);
const eur = donors.filter((d) => d.europe === "true");
console.log(`\nmilitary allocated ${tot("military_allocated").toFixed(2)} bn; total allocated ${tot("total_allocated").toFixed(2)}; committed ${tot("total_committed").toFixed(2)}`);
console.log(`Europe (Kiel's geographic Europe flag, incl. EU institutions) military ${eur.reduce((a, d) => a + d.military_allocated, 0).toFixed(2)}; total ${eur.reduce((a, d) => a + d.total_allocated, 0).toFixed(2)}`);
console.log("top military:", ranked.slice(0, 8).map((d) => `${d.donor} ${d.military_allocated.toFixed(2)}`).join("; "));
console.log("dated vs summary military gaps:", donors.filter((d) => d.military_allocated - d.military_allocated_dated > 0.005).map((d) => `${d.donor} ${(d.military_allocated - d.military_allocated_dated).toFixed(3)}`).join("; "));
console.log("artillery top:", artillery.slice(0, 10).map((a) => `${a.system} ${a.units_allocated}/${a.units_delivered}`).join("; "));
