/** Pixel sprites as cell lists on a grid centred at 0; plain data so any pixel effect can draw them */

export interface PixelCell {
  /** column, in cells from the glyph centre */
  x: number;
  /** row, in cells from the glyph centre, down is positive */
  y: number;
  /** cell opacity 0..1 */
  a: number;
}

export type PixelGlyph = readonly PixelCell[];

const ROW_ALPHA: Record<string, number> = { "#": 1, "+": 0.55, ".": 0.22 };

/** Builds a glyph from ASCII rows: "#" full, "+" half, "." faint, anything else empty; centred on the rows' middle */
export function glyphFromRows(rows: readonly string[], alpha: Record<string, number> = ROW_ALPHA): PixelGlyph {
  const w = Math.max(...rows.map((r) => r.length));
  const cells: PixelCell[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const a = alpha[row[x]];
      if (a) cells.push({ x: x - (w - 1) / 2, y: y - (rows.length - 1) / 2, a });
    }
  });
  return cells;
}

/** Crescent lit on the lower left, the shadowed disc as a faint checker, a sparkle and two specks up right */
function buildMoon(): PixelCell[] {
  const cells: PixelCell[] = [];
  for (let r = -1; r <= 13; r++) {
    for (let c = -1; c <= 13; c++) {
      const x = c - 5.5;
      const y = r - 6;
      const d = Math.hypot(x, y);
      const shadow = Math.hypot(x - 3.1, y + 2.6) <= 5;
      if (d <= 6.45 && !shadow) cells.push({ x, y, a: 1 });
      else if (d <= 7.35 && shadow && (c + r) % 2 === 0) cells.push({ x, y, a: 0.2 });
    }
  }
  const at = (c: number, r: number, a: number) => cells.push({ x: c - 5.5, y: r - 6, a });
  at(13, -1, 1);
  for (const [c, r] of [[12, -1], [14, -1], [13, -2], [13, 0]]) at(c, r, 0.45);
  at(9, -2, 0.5);
  at(14, 3, 0.3);
  return cells;
}

/** 7x7 disc with clipped corners, straight rays of 3 cells and diagonal rays of 2, two cells clear of the disc */
function buildSun(): PixelCell[] {
  const cells: PixelCell[] = [];
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) + Math.abs(y) < 6) cells.push({ x, y, a: 1 });
  for (const k of [6, 7, 8]) for (const [x, y] of [[0, -k], [k, 0], [0, k], [-k, 0]]) cells.push({ x, y, a: 1 });
  for (const k of [4, 5]) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cells.push({ x: sx * k, y: sy * k, a: 1 });
  return cells;
}

export const MOON_GLYPH: PixelGlyph = buildMoon();
export const SUN_GLYPH: PixelGlyph = buildSun();

/** Check mark for a done state */
export const CHECK_GLYPH: PixelGlyph = glyphFromRows([
  "        #",
  "       ##",
  "#     ## ",
  "##   ##  ",
  " ## ##   ",
  "  ###    ",
  "   #     ",
]);
