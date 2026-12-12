import { hash3 } from "@/effects/pixel-field-engine";
import { cn } from "@/lib/utils";

const FONT: Record<string, string[]> = {
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  ":": [".", ".", "#", ".", "#", ".", "."],
  ".": [".", ".", ".", ".", ".", ".", "#"],
};

function Cells({ rows, cell, className, fill = "currentColor" }: { rows: string[]; cell: number; className?: string; fill?: string }) {
  const w = Math.max(...rows.map((r) => r.length));
  const s = cell * 0.74;
  return (
    <svg aria-hidden width={w * cell} height={rows.length * cell} viewBox={`0 0 ${w * cell} ${rows.length * cell}`} className={cn("shrink-0", className)} fill={fill}>
      {rows.flatMap((r, y) => [...r].map((c, x) => (c === "#" ? <rect key={`${x}-${y}`} x={x * cell + (cell - s) / 2} y={y * cell + (cell - s) / 2} width={s} height={s} /> : null)))}
    </svg>
  );
}

/** Numerals drawn as a 5x7 dot matrix */
export function DotDigits({ text, cell = 3.75, className }: { text: string; cell?: number; className?: string }) {
  const rows = Array.from({ length: 7 }, (_, y) => [...text].map((ch) => FONT[ch]?.[y] ?? ".....").join("."));
  return (
    <span role="img" aria-label={text} className={cn("inline-flex", className)}>
      <Cells rows={rows} cell={cell} />
    </span>
  );
}

const CHECK = ["...#####...", "..#######..", ".#########.", "#######.###", "######.####", "#.###.#####", "##.#.######", ".##.######.", ".#########.", "..#######..", "...#####..."];
const PLUS = ["..#..", "..#..", "#####", "..#..", "..#.."];

export const PixelCheck = ({ className }: { className?: string }) => <Cells rows={CHECK} cell={3.75} className={className} />;
export const PixelPlus = ({ className }: { className?: string }) => <Cells rows={PLUS} cell={2.6} className={className} />;

/** Boarding barcode band: solid guard bars at both ends, a seeded dot pattern between */
export function PixelBarcode({ cols = 68, rows = 10, cell = 3.9, className }: { cols?: number; rows?: number; cell?: number; className?: string }) {
  const guard = (x: number) => x < 4 || (x > 4 && x < 7) || x === 8 || x >= cols - 3 || x === cols - 5 || x === cols - 7 || (x > cols - 14 && x < cols - 9);
  const lines = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (_, x) => {
      if (guard(x)) return "#";
      if (x < 11 || x > cols - 15) return ".";
      return hash3(x >> 1, y >> 1, 9) > 0.48 && hash3(x, y, 5) > 0.2 ? "#" : ".";
    }).join(""),
  );
  return <Cells rows={lines} cell={cell} className={className} />;
}
