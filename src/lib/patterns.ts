// Fee patterns computed only from readings already recorded in src/data/log/*.json.
// Nothing here is a forecast: every figure is a median of past readings, with its reading count.
import { days, latest, type Reading } from './data';

export const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
/** 4-hour UTC blocks: enough readings per cell to be more than one sample. */
export const BLOCKS = [0, 4, 8, 12, 16, 20] as const;
export const MIN_CELL = 3;

export function median(xs: number[]): number | null {
  const v = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/** All readings, oldest first, de-duplicated by timestamp. */
export const readings: Reading[] = (() => {
  const seen = new Set<string>();
  const out: Reading[] = [];
  for (const d of [...days].reverse()) for (const r of d.readings) if (!seen.has(r.t)) { seen.add(r.t); out.push(r); }
  return out.sort((a, b) => a.t.localeCompare(b.t));
})();

const dowOf = (iso: string) => (new Date(iso).getUTCDay() + 6) % 7; // Mon = 0
const blockOf = (iso: string) => Math.floor(new Date(iso).getUTCHours() / 4);

export interface Cell { n: number; btc: number | null; eth: number | null }
export interface Grid { rows: Cell[][]; byBlock: Cell[]; byDow: Cell[]; n: number; from: string; to: string }

function cellOf(rs: Reading[]): Cell {
  return { n: rs.length, btc: median(rs.map((r) => r.fees.fastest)), eth: median(rs.filter((r) => r.ethBaseGwei != null).map((r) => r.ethBaseGwei as number)) };
}

export function grid(rs: Reading[] = readings): Grid {
  const rows = DOW.map((_, d) => BLOCKS.map((_, b) => cellOf(rs.filter((r) => dowOf(r.t) === d && blockOf(r.t) === b))));
  const byBlock = BLOCKS.map((_, b) => cellOf(rs.filter((r) => blockOf(r.t) === b)));
  const byDow = DOW.map((_, d) => cellOf(rs.filter((r) => dowOf(r.t) === d)));
  return { rows, byBlock, byDow, n: rs.length, from: rs[0]?.t ?? '', to: rs.at(-1)?.t ?? '' };
}

/** Lowest and highest median block of the day for a metric (blocks with >= MIN_CELL readings only). */
export function extremes(cells: Cell[], key: 'btc' | 'eth') {
  const ok = cells.map((c, i) => ({ i, v: c[key], n: c.n })).filter((x) => x.v != null && x.n >= MIN_CELL) as { i: number; v: number; n: number }[];
  if (ok.length < 2) return null;
  const lo = ok.reduce((a, b) => (b.v < a.v ? b : a));
  const hi = ok.reduce((a, b) => (b.v > a.v ? b : a));
  return { lo, hi };
}

/** Calendar days covered by readings, and the longest gap between consecutive readings (in days). */
export function coverage(rs: Reading[] = readings) {
  const dates = new Set(rs.map((r) => r.t.slice(0, 10)));
  let gap = { days: 0, from: '', to: '' };
  for (let i = 1; i < rs.length; i++) {
    const g = (Date.parse(rs[i].t) - Date.parse(rs[i - 1].t)) / 864e5;
    if (g > gap.days) gap = { days: g, from: rs[i - 1].t.slice(0, 10), to: rs[i].t.slice(0, 10) };
  }
  return { days: dates.size, gap };
}

/** Latest snapshot vs the median of readings in the 7 days before it. */
export function changedToday() {
  const b = latest.btc;
  const now = Date.parse(b.asOf);
  const window = readings.filter((r) => { const t = Date.parse(r.t); return t < now - 60e3 && t >= now - 7 * 864e5; });
  const ethNow = latest.eth ? (latest.eth.baseFeeGwei as number) : null;
  const rows = [
    { key: 'fastest', label: 'Next-block fee', unit: 'sat/vB', now: b.fees.fastest as number, med: median(window.map((r) => r.fees.fastest)), digits: 1 },
    { key: 'hour', label: 'Within ~1 hour fee', unit: 'sat/vB', now: b.fees.hour as number, med: median(window.map((r) => r.fees.hour)), digits: 1 },
    { key: 'backlog', label: 'Mempool backlog', unit: 'blocks', now: b.mempool.vsize / 1e6, med: median(window.map((r) => r.mempoolVsize / 1e6)), digits: 1 },
    { key: 'eth', label: 'ETH base fee', unit: 'gwei', now: ethNow, med: median(window.filter((r) => r.ethBaseGwei != null).map((r) => r.ethBaseGwei as number)), digits: 3 },
  ].map((r) => {
    const dir = r.now == null || r.med == null ? null : r.now > r.med * 1.05 ? 'higher' : r.now < r.med * 0.95 ? 'lower' : 'about the same';
    return { ...r, dir };
  });
  return { rows, n: window.length, from: window[0]?.t ?? null, asOf: b.asOf as string };
}

export const blockLabel = (i: number) => `${String(BLOCKS[i]).padStart(2, '0')}–${String(BLOCKS[i] + 4).padStart(2, '0')}`;
