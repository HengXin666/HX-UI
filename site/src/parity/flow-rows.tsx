/**
 * Parity fixture for scripts/parity-flow-rows.ts: renders HX-UI flow rows with the text and glyphs of the DSH 0.3 baseline shots.
 * ?case=<id>&theme=light|dark; the page stands in for the DSH host (canvas and type stack, data-parity="dsh" in parity.css), the rows themselves only read the Agent tokens; the subject sits 6px from the top like the 6px pad of the DSH element shots, and at the DSH x offset inside the shot.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/globals.css";
import "./parity.css";
import { Disclosure } from "@/agent/parts/disclosure";
import { FLOW_CASES } from "./flow-cases";

/* Glyphs from @deepseek-ai/dsh-client-ui-primitives icons/artwork.ts (MIT), regular weight */
const GLYPH = {
  context: [
    "0 0 16 16",
    "M5 2.5H3.5C3.23478 2.5 2.98043 2.60536 2.79289 2.79289C2.60536 2.98043 2.5 3.23478 2.5 3.5V13.5C2.5 13.7652 2.60536 14.0196 2.79289 14.2071C2.98043 14.3946 3.23478 14.5 3.5 14.5H12.5C12.7652 14.5 13.0196 14.3946 13.2071 14.2071C13.3946 14.0196 13.5 13.7652 13.5 13.5V3.5C13.5 3.23478 13.3946 2.98043 13.2071 2.79289C13.0196 2.60536 12.7652 2.5 12.5 2.5H11|M8 0.5V7.5|M5.5 5L8 7.5L10.5 5|M5.5 11H10.5",
    "",
    16,
  ],
  think: [
    ".75 .75 14.5 14.5",
    "M10.2854 5.71481C12.9673 8.39663 14.1182 11.5938 12.8562 12.8559C11.5942 14.1179 8.39706 12.9669 5.71518 10.2851C3.03333 7.60323 1.88236 4.40608 3.14441 3.14403C4.40644 1.882 7.6036 3.03297 10.2854 5.71481Z|M10.2854 10.2851C7.6036 12.9669 4.40644 14.1179 3.14441 12.8559C1.88236 11.5938 3.03333 8.39663 5.71518 5.71481C8.39706 3.03297 11.5942 1.882 12.8562 3.14403C14.1182 4.40608 12.9673 7.60323 10.2854 10.2851Z",
    "M8.86291 8.0002C8.86291 8.47549 8.47762 8.86087 8.00224 8.86087C7.52694 8.86087 7.1416 8.47549 7.1416 8.0002C7.1416 7.52485 7.52694 7.13953 8.00224 7.13953C8.47762 7.13953 8.86291 7.52485 8.86291 8.0002Z",
    16,
  ],
  checklist: [
    "0 0 16 16",
    "M3.75 6.25C4.7165 6.25 5.5 5.4665 5.5 4.5C5.5 3.5335 4.7165 2.75 3.75 2.75C2.7835 2.75 2 3.5335 2 4.5C2 5.4665 2.7835 6.25 3.75 6.25Z|M7.5 4.5H13.5|M3.75 13.25C4.7165 13.25 5.5 12.4665 5.5 11.5C5.5 10.5335 4.7165 9.75 3.75 9.75C2.7835 9.75 2 10.5335 2 11.5C2 12.4665 2.7835 13.25 3.75 13.25Z|M7.5 11.5H13.5",
    "",
    14,
  ],
} as const;

export type GlyphName = keyof typeof GLYPH;

function Glyph({ name }: { name: GlyphName }) {
  const [box, strokes, fills, size] = GLYPH[name];
  return (
    <svg viewBox={box} width={size} height={size} fill="none" strokeWidth={1} aria-hidden="true">
      {strokes.split("|").map((d) => <path key={d} vectorEffect="non-scaling-stroke" d={d} stroke="currentColor" />)}
      {fills !== "" && fills.split("|").map((d) => <path key={d} d={d} fill="currentColor" />)}
    </svg>
  );
}

const params = new URLSearchParams(window.location.search);
const spec = FLOW_CASES.find((c) => c.id === params.get("case"));
const left = Number(params.get("left") ?? spec?.left ?? 6);
document.documentElement.classList.toggle("dark", params.get("theme") === "dark");
document.documentElement.dataset.parity = "dsh";

function Fixture() {
  if (!spec) return null;
  return (
    <div data-parity-subject style={{ position: "absolute", left, top: 6, width: spec.width }}>
      {spec.rows.map((r, i) => (
        <Disclosure key={i} size={r.group ? "group" : "row"} flush={r.group} icon={<Glyph name={r.icon} />} title={r.title} summary={r.summary} open={r.open} expandable={r.expandable ?? true}>
          {r.children && (
            <div className="hx-flow-scroll scrollbar-thin">
              <div className="flex flex-col gap-1">
                {r.children.map((c, j) => <Disclosure key={j} icon={<Glyph name={c.icon} />} title={c.title} summary={c.summary}>{c.expandable === false ? null : <span />}</Disclosure>)}
              </div>
            </div>
          )}
          {!r.children && <span />}
        </Disclosure>
      ))}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Fixture />
  </StrictMode>,
);
