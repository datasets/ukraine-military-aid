// Download the Kiel Institute's Ukraine Support Tracker workbook into archive/ and
// record each file in archive/sources.json.
//   node scripts/fetch.mjs        (no dependencies; Node 18+)
//
// The workbook's URL changes with every release (it carries a random id and the
// release number), so the script reads the tracker page and takes the one link to
// an .xlsx named "Ukraine_Support_Tracker". The workbook is required: a missing
// link, an HTTP error, a non-xlsx response or a file under 5 MB stops the run and
// nothing is written. The tracker page and the Kiel legal notice (terms of use)
// are archived for provenance only; if either fails the archived copy is kept.

import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE = join(ROOT, "archive");
const UA = "datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)";
const BASE = "https://www.kielinstitut.de";
const PAGE = `${BASE}/research/topics/war-against-ukraine/ukraine-support-tracker/`;
const LEGAL = `${BASE}/legal-notice/`;
const XLSX_NAME = "kiel-ukraine-support-tracker.xlsx";

const sha = (b) => createHash("sha256").update(b).digest("hex");
const retrieved = new Date().toISOString().slice(0, 10);
const srcPath = join(ARCHIVE, "sources.json");
const previous = existsSync(srcPath) ? JSON.parse(readFileSync(srcPath, "utf8")) : [];
const out = [];
const pending = [];

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { type: res.headers.get("content-type") || "", body: Buffer.from(await res.arrayBuffer()) };
}

function record(url, file, body, extra = {}) {
  const old = previous.find((p) => p.file === file);
  const same = old && old.sha256 === sha(body);
  pending.push([join(ARCHIVE, file), body]);
  out.push({ url, file, retrieved: same ? old.retrieved : retrieved, bytes: body.length, sha256: sha(body), ...extra });
  console.log(`${file}: ${body.length} bytes${same ? " (unchanged)" : ""}`);
}

function keepOld(file, why) {
  const old = previous.find((p) => p.file === file);
  if (!old) { console.error(`fetch: ${file}: ${why} and no archived copy`); process.exit(1); }
  out.push(old);
  console.warn(`${file}: ${why}; keeping the archived copy from ${old.retrieved}`);
}

// 1. The tracker page, which holds the link to the current release.
let page;
try {
  page = await get(PAGE);
  if (page.body.length < 20000) throw new Error(`only ${page.body.length} bytes`);
} catch (e) {
  console.error(`fetch: FAILED ${PAGE}: ${e.message}. Nothing written.`);
  process.exit(1);
}
const links = [...new Set([...page.body.toString("utf8").matchAll(/href="([^"]*Ukraine_Support_Tracker[^"]*\.xlsx)"/gi)].map((m) => m[1]))];
if (links.length !== 1) {
  console.error(`fetch: expected one Ukraine_Support_Tracker .xlsx link on the page, found ${links.length}: ${links.join(", ")}. Nothing written.`);
  process.exit(1);
}
const xlsxUrl = new URL(links[0], BASE).href;
const release = (xlsxUrl.match(/Release_(\d+)/i) || [])[1] || "";

// 2. The workbook (required).
try {
  const { type, body } = await get(xlsxUrl);
  if (!/spreadsheetml|octet-stream/.test(type)) throw new Error(`content-type ${type}`);
  if (body.readUInt32LE(0) !== 0x04034b50) throw new Error("not a zip/xlsx file");
  if (body.length < 5e6) throw new Error(`only ${body.length} bytes`);
  record(xlsxUrl, XLSX_NAME, body, { release });
} catch (e) {
  console.error(`fetch: FAILED ${xlsxUrl}: ${e.message}. Nothing written.`);
  process.exit(1);
}

// 3. Provenance pages (optional).
record(PAGE, "kiel-ukraine-support-tracker-page.html", page.body);
try {
  const { body } = await get(LEGAL);
  if (!/data sets and graphics/i.test(body.toString("utf8"))) throw new Error("terms paragraph not found");
  record(LEGAL, "kiel-legal-notice.html", body);
} catch (e) {
  keepOld("kiel-legal-notice.html", e.message);
}

for (const [path, body] of pending) writeFileSync(path, body);
writeFileSync(srcPath, JSON.stringify(out, null, 2) + "\n");
console.log(`release ${release}: ${xlsxUrl}`);
