import { DSH_TOKENS, type DshToken } from "./dsh-skin/tokens";
import type { DemoProps } from "../types";

/** One swatch per token, painted with the token itself so it follows the skin and the light / dark switch */
function Swatch({ t }: { t: DshToken }) {
  const v = `var(${t.hx})`;
  if (t.kind === "color") return <span className="block size-5 rounded-[4px] border" style={{ background: v }} />;
  if (t.kind === "shadow") return <span className="block size-5 rounded-[4px] bg-card" style={{ boxShadow: v }} />;
  if (t.kind === "length" && t.hx.includes("radius")) return <span className="block size-5 border-t-2 border-l-2 border-foreground" style={{ borderTopLeftRadius: v }} />;
  if (t.kind === "font") return <span style={{ fontFamily: v }}>Aa 字</span>;
  return null;
}

/** The DSH map as a table: HX-UI token, the DSH token it takes, and the DSH values; data-skin="dsh" wraps it unless the site skin is chosen */
export default function DshSkinDemo({ values }: DemoProps) {
  return (
    <div data-skin={values.skin === "dsh" ? "dsh" : undefined} className="h-full w-full overflow-auto bg-background p-4 text-foreground sm:p-6">
      <table className="w-full border-collapse text-left text-[13px]">
        <thead className="sticky top-0 bg-background text-muted-foreground">
          <tr className="border-b">
            <th className="w-8 py-2 font-medium" />
            <th className="py-2 pr-3 font-medium">HX-UI</th>
            <th className="py-2 pr-3 font-medium">DSH</th>
            <th className="py-2 pr-3 font-medium">亮</th>
            <th className="py-2 font-medium">暗</th>
          </tr>
        </thead>
        <tbody>
          {DSH_TOKENS.map((t) => (
            <tr key={t.hx} className="border-b align-middle">
              <td className="py-1.5"><Swatch t={t} /></td>
              <td className="py-1.5 pr-3 font-mono text-[12px]">{t.hx}</td>
              <td className="max-w-[260px] truncate py-1.5 pr-3 font-mono text-[12px] text-muted-foreground" title={t.dsh}>{t.dsh}</td>
              <td className="max-w-[200px] truncate py-1.5 pr-3 font-mono text-[12px]" title={t.light}>{t.light}</td>
              <td className="max-w-[200px] truncate py-1.5 font-mono text-[12px]" title={t.dark ?? t.light}>{t.dark ?? "同亮"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
