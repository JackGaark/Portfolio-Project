// Build-time snapshot of the U.S. Treasury daily par yield curve (~2000–present).
// Fetches the keyless Treasury CSV per year, normalizes into a maturity × date × rate
// grid, downsamples to ~weekly rows, and writes src/lib/data/surface-snapshot.json.
//
// This is the bundled STORY data (see openspec design.md, yield-data spec). It is a
// deliberately rough normalization for the §1 motion walking-skeleton: missing cells
// are linearly interpolated across the maturity axis so the mesh never has gaps.
// Real par→spot→forward bootstrapping is a later task (§3); this is par yields only.

import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(__dirname, '../src/lib/data/surface-snapshot.json');

const START_YEAR = 2000;
const END_YEAR = 2025;

// Canonical maturities in MONTHS, shortest → longest. Some (2Mo, 4Mo) only exist in
// later years; missing cells are filled by interpolation below.
const MATURITIES = [
  { label: '1 Mo', months: 1 },
  { label: '2 Mo', months: 2 },
  { label: '3 Mo', months: 3 },
  { label: '4 Mo', months: 4 },
  { label: '6 Mo', months: 6 },
  { label: '1 Yr', months: 12 },
  { label: '2 Yr', months: 24 },
  { label: '3 Yr', months: 36 },
  { label: '5 Yr', months: 60 },
  { label: '7 Yr', months: 84 },
  { label: '10 Yr', months: 120 },
  { label: '20 Yr', months: 240 },
  { label: '30 Yr', months: 360 }
];

const yearUrl = (y) =>
  `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/${y}/all` +
  `?type=daily_treasury_yield_curve&field_tdr_date_value=${y}&page&_format=csv`;

// Minimal CSV parser (handles the quoted header cells Treasury uses).
function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const rows = lines.map((line) => {
    const cells = [];
    let cur = '';
    let inQ = false;
    for (const ch of line) {
      if (ch === '"') inQ = !inQ;
      else if (ch === ',' && !inQ) {
        cells.push(cur);
        cur = '';
      } else cur += ch;
    }
    cells.push(cur);
    return cells.map((c) => c.trim());
  });
  return rows;
}

// Fill nulls by linear interpolation across the maturity axis; clamp ends to nearest.
function fillRow(vals, xs) {
  const out = vals.slice();
  const known = [];
  for (let i = 0; i < out.length; i++) if (out[i] != null) known.push(i);
  if (known.length === 0) return null;
  for (let i = 0; i < out.length; i++) {
    if (out[i] != null) continue;
    // find neighbors
    let lo = null;
    let hi = null;
    for (const k of known) {
      if (k < i) lo = k;
      if (k > i && hi === null) hi = k;
    }
    if (lo != null && hi != null) {
      const t = (xs[i] - xs[lo]) / (xs[hi] - xs[lo]);
      out[i] = out[lo] + t * (out[hi] - out[lo]);
    } else if (lo != null) out[i] = out[lo];
    else out[i] = out[hi];
  }
  return out;
}

async function fetchYear(y) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 30000);
      const res = await fetch(yearUrl(y), { signal: ctrl.signal });
      clearTimeout(to);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (attempt === 2) {
        console.warn(`  ! ${y} failed: ${err.message}`);
        return null;
      }
    }
  }
}

async function main() {
  const xs = MATURITIES.map((m) => m.months);
  const byDate = new Map(); // isoDate -> number[] aligned to MATURITIES

  for (let y = START_YEAR; y <= END_YEAR; y++) {
    process.stdout.write(`Fetching ${y}... `);
    const text = await fetchYear(y);
    if (!text) continue;
    const rows = parseCsv(text);
    const header = rows[0];
    // Map each canonical maturity to its column index in this year's header.
    const colFor = MATURITIES.map((m) => header.findIndex((h) => h === m.label));
    let n = 0;
    for (let r = 1; r < rows.length; r++) {
      const cells = rows[r];
      if (!cells[0]) continue;
      const [mm, dd, yyyy] = cells[0].split('/');
      if (!yyyy) continue;
      const iso = `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
      const vals = MATURITIES.map((_, i) => {
        const c = colFor[i];
        if (c < 0) return null;
        const v = parseFloat(cells[c]);
        return Number.isFinite(v) ? v : null;
      });
      byDate.set(iso, vals);
      n++;
    }
    console.log(`${n} rows`);
  }

  // Sort ascending, downsample to ~weekly (one row per 7-day bucket), fill gaps.
  const allDates = [...byDate.keys()].sort();
  const weekly = [];
  let lastKept = -Infinity;
  for (const iso of allDates) {
    const t = Date.parse(iso);
    if (t - lastKept < 7 * 864e5) continue;
    const filled = fillRow(byDate.get(iso), xs);
    if (!filled) continue;
    weekly.push({ date: iso, rates: filled.map((v) => Math.round(v * 1000) / 1000) });
    lastKept = t;
  }

  const snapshot = {
    source: 'U.S. Treasury daily par yield curve (home.treasury.gov)',
    generatedFrom: `${START_YEAR}-${END_YEAR}`,
    note: 'Rough par-yield snapshot for the motion walking-skeleton; weekly downsample; gaps linearly interpolated across maturities.',
    maturities: MATURITIES.map((m) => m.months),
    maturityLabels: MATURITIES.map((m) => m.label),
    dates: weekly.map((w) => w.date),
    grid: weekly.map((w) => w.rates)
  };

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(snapshot));
  console.log(
    `\nWrote ${OUT}\n  ${snapshot.dates.length} weekly rows × ${snapshot.maturities.length} maturities` +
      ` (${(JSON.stringify(snapshot).length / 1024).toFixed(0)} KB)`
  );
}

main();
