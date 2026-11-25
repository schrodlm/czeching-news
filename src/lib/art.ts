// The braille drawings of draft B (Dálnopis): the signal strip under the masthead and above the
// footer, the small wave under each section heading, the map of Czechia in the footer and the
// radio mast beside the front page. Each is a set of dots packed into braille cells of 2 × 4 dots
// and set in Garden Braille (src/styles/fonts.css), whose dots sit on one even grid.
// Ported from the draft's art.py; art.test.ts checks every drawing against its output.

type Dots = Set<string>;

const key = (x: number, y: number) => `${x},${y}`;

/** Python's round(): halves go to the even neighbour. The drawings were tuned with it. */
function round(value: number): number {
  const floor = Math.floor(value);
  const diff = value - floor;
  if (diff > 0.5) return floor + 1;
  if (diff < 0.5) return floor;
  return floor % 2 === 0 ? floor : floor + 1;
}

// The bit of each dot in a braille cell, by row and column (Unicode's dot numbering).
const BITS = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
];

/** Packs the dots of a w × h grid into rows of braille characters. */
function braille(dots: Dots, w: number, h: number): string[] {
  const cols = Math.floor((w + 1) / 2);
  const rows = Math.floor((h + 3) / 4);
  const grid = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (const dot of dots) {
    const [x, y] = dot.split(',').map(Number) as [number, number];
    if (x >= 0 && x < w && y >= 0 && y < h) grid[Math.floor(y / 4)]![Math.floor(x / 2)]! |= BITS[y % 4]![x % 2]!;
  }
  return grid.map((row) => row.map((cell) => String.fromCodePoint(0x2800 + cell)).join(''));
}

function line(dots: Dots, x0: number, y0: number, x1: number, y1: number): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) dots.add(key(round(x0 + ((x1 - x0) * i) / n), round(y0 + ((y1 - y0) * i) / n)));
}

/** Teleprinter pulses on the left that turn into a radio wave on the right: the wire line. */
export function signal(w: number, h = 8, seed = 0): string[] {
  const dots: Dots = new Set();
  const mid = (h - 1) / 2;
  const bits = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0]; // a 'character' on the wire
  const split = Math.floor(w * 0.3);
  let prev: number | undefined;
  for (let x = 0; x < w; x++) {
    let y: number;
    if (x < split) {
      y = bits[Math.floor(x / 4) % bits.length] ? 1 : h - 2;
    } else {
      const t = (x - split) / (w - split);
      const amp = (h / 2 - 0.6) * (0.25 + 0.75 * Math.sin(Math.PI * t) ** 0.7);
      y = round(mid - amp * Math.sin(x * 0.42 + seed));
    }
    if (prev !== undefined && prev !== y) line(dots, x, prev, x, y);
    dots.add(key(x, y));
    prev = y;
  }
  return braille(dots, w, h);
}

/** A short wave that swells and fades, the divider under a section heading. */
export function smallWave(w: number, h = 4): string[] {
  const dots: Dots = new Set();
  let prev: number | undefined;
  for (let x = 0; x < w; x++) {
    const t = x / (w - 1);
    const amp = 1.5 * Math.sin(Math.PI * t);
    const y = round(1.5 - amp * Math.sin(x * 0.9));
    if (prev !== undefined && prev !== y) line(dots, x, prev, x, y);
    dots.add(key(x, y));
    prev = y;
  }
  return braille(dots, w, h);
}

// The border of Czechia, coarsely, as (longitude, latitude).
const CZ: [number, number][] = [
  [12.09, 50.25], [12.5, 50.4], [13.0, 50.55], [13.5, 50.68], [13.9, 50.79],
  [14.3, 50.88], [14.35, 51.05], [14.8, 50.9], [15.0, 51.02], [15.3, 50.9],
  [15.8, 50.75], [16.1, 50.66], [16.4, 50.62], [16.2, 50.43], [16.6, 50.15],
  [17.0, 50.22], [16.95, 50.42], [17.3, 50.3], [17.7, 50.32], [17.75, 50.08],
  [18.05, 50.05], [18.55, 49.92], [18.85, 49.52], [18.4, 49.32], [18.05, 49.05],
  [17.65, 48.86], [17.1, 48.83], [16.95, 48.62], [16.5, 48.8], [16.1, 48.75],
  [15.5, 48.95], [15.0, 49.0], [14.75, 48.62], [14.3, 48.56], [14.0, 48.75],
  [13.8, 48.77], [13.4, 49.1], [12.9, 49.35], [12.5, 49.7], [12.4, 50.0],
  [12.1, 50.2],
];

/** Czechia, outlined and lightly stippled, with Prague as a small solid knot. */
export function czechia(w = 64, h = 36): string[] {
  const k = Math.cos((49.8 * Math.PI) / 180);
  const pts = CZ.map(([lon, lat]) => [(lon - 12.09) * k, 51.05 - lat] as const);
  const sx = (w - 2) / Math.max(...pts.map((p) => p[0]));
  const sy = (h - 2) / Math.max(...pts.map((p) => p[1]));
  const s = Math.min(sx, sy);
  const poly = pts.map(([x, y]) => [1 + x * s, 1 + y * s] as const);

  const inside = (px: number, py: number) => {
    let c = false;
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i]!;
      const [x2, y2] = poly[(i - 1 + poly.length) % poly.length]!;
      if (y1 > py !== y2 > py && px < ((x2 - x1) * (py - y1)) / (y2 - y1) + x1) c = !c;
    }
    return c;
  };

  const fill: Dots = new Set();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x + 0.5, y + 0.5)) fill.add(key(x, y));
  const dots: Dots = new Set();
  for (const dot of fill) {
    const [x, y] = dot.split(',').map(Number) as [number, number];
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !fill.has(key(x + dx!, y + dy!)));
    // The outline, and the interior stippled: every other dot on every third row.
    if (edge || (x % 2 === 0 && y % 3 === 0)) dots.add(dot);
  }
  const px = round(1 + (14.42 - 12.09) * k * s);
  const py = round(1 + (51.05 - 50.08) * s);
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) dots.add(key(px + dx, py + dy));
  return braille(dots, w, h);
}

/** A radio mast on a hill, sending arcs to both sides. */
export function mast(w = 48, h = 44): string[] {
  const dots: Dots = new Set();
  const cx = 24;
  const top = 6;
  const base = h - 4;
  line(dots, cx, top, cx - 5, base);
  line(dots, cx, top, cx + 5, base);
  const ys: number[] = [];
  for (let y = top + 6; y <= base; y += 6) ys.push(y);
  const half = (y: number) => (5 * (y - top)) / (base - top);
  for (const y of ys) line(dots, round(cx - half(y)), y, round(cx + half(y)), y);
  for (let i = 0; i + 1 < ys.length; i++) {
    const a = ys[i]!;
    const b = ys[i + 1]!;
    line(dots, round(cx - half(a)), a, round(cx + half(b)), b);
  }
  for (let dy = 1; dy < 4; dy++) dots.add(key(cx, top - dy));
  for (const r of [5, 10, 15, 20]) {
    for (let a = -45; a < 46; a += 4) {
      const t = (a * Math.PI) / 180;
      for (const sgn of [1, -1]) dots.add(key(round(cx + sgn * r * Math.cos(t)), round(top - 2 - r * Math.sin(t) * 0.8)));
    }
  }
  for (let x = 0; x < w; x++) {
    // a gentle hill
    const y = round(h - 1 - 3 * Math.exp(-(((x - cx) / 14) ** 2)));
    if (x % 2 === 0 || Math.abs(x - cx) < 8) dots.add(key(x, y));
  }
  return braille(dots, w, h);
}

/** The drawings at the sizes draft B uses them, as rows of braille text. */
export const ART = {
  /** Under the masthead nav; 130 cells, clipped by `.strip` on narrow screens. */
  signal: signal(260, 8),
  /** Above the footer: the same wire, shifted in phase. */
  signalFoot: signal(260, 8, 1.7),
  /** Under every section heading (`.strip.divider`). */
  wave: smallWave(48, 4),
  /** In the footer, beside the colophon. */
  map: czechia(64, 36),
  /** Beside the front page's column, on wide screens. */
  mast: mast(48, 44),
} as const;
