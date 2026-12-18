import type { ReactNode } from "react";

/**
 * NodeCard: ready-made content for a blueprint card body (`renderNodeBody`), the evidence-card
 * look: a few lines of text, an optional thumbnail, a mini waveform or sparkline, a quote and a
 * link. Everything is optional; it fills the `bodyHeight` area the node definition reserves and
 * clips what does not fit. Colours come from the card accent (`--bp-accent`) and blueprint tokens.
 *
 * Cheap on purpose (2,000 of them on one board): no hooks, no state, one <svg> path per chart,
 * images lazy-loaded. Links carry `data-nodrag`, so clicking them never starts a drag or selects.
 */

export interface NodeCardProps {
  /** Short text lines (1-3 read well). */
  readonly lines?: readonly ReactNode[];
  /** Thumbnail url, or url + alt text. Loaded lazily. */
  readonly image?: string | { readonly src: string; readonly alt?: string };
  /** Thumbnail as content instead of a url (an icon, an inline svg). Ignored when `image` is set. */
  readonly thumb?: ReactNode;
  /** Mini line chart, any scale. */
  readonly spark?: readonly number[];
  /** Mini waveform: amplitudes 0..1, drawn as bars. */
  readonly wave?: readonly number[];
  /** Quoted text (clamped to two lines). */
  readonly quote?: ReactNode;
  /** Link at the bottom of the card. Opens in a new tab. */
  readonly link?: { readonly href: string; readonly label?: ReactNode };
  /** Small text at the bottom right (time, count, confidence ...). */
  readonly meta?: ReactNode;
  readonly className?: string;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

function sparkPath(values: readonly number[]): string {
  if (values.length < 2) return "";
  const lo = Math.min(...values), hi = Math.max(...values);
  const span = hi - lo || 1;
  return values.map((v, i) => `${i ? "L" : "M"}${r1((i / (values.length - 1)) * 100)},${r1(18 - ((v - lo) / span) * 16)}`).join("");
}

function wavePath(values: readonly number[]): string {
  const n = values.length;
  if (!n) return "";
  return values.map((v, i) => {
    const a = Math.max(0.04, Math.min(1, Math.abs(v)));
    return `M${r1(((i + 0.5) / n) * 100)},${r1(10 - a * 9)}V${r1(10 + a * 9)}`;
  }).join("");
}

export function NodeCard({ lines, image, thumb, spark, wave, quote, link, meta, className }: NodeCardProps) {
  const img = typeof image === "string" ? { src: image, alt: "" } : image;
  return (
    <div className={className ? `bp-card ${className}` : "bp-card"}>
      {img || thumb || lines?.length ? (
        <div className="bp-card-top">
          {img ? <img className="bp-card-img" src={img.src} alt={img.alt ?? ""} loading="lazy" decoding="async" draggable={false} />
            : thumb ? <div className="bp-card-img" aria-hidden>{thumb}</div> : null}
          {lines?.length ? (
            <div className="bp-card-lines">
              {lines.map((l, i) => <div key={i} className="bp-card-line">{l}</div>)}
            </div>
          ) : null}
        </div>
      ) : null}
      {wave?.length ? (
        <svg className="bp-card-chart" data-kind="wave" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden><path d={wavePath(wave)} /></svg>
      ) : spark && spark.length > 1 ? (
        <svg className="bp-card-chart" data-kind="spark" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden><path d={sparkPath(spark)} /></svg>
      ) : null}
      {quote ? <blockquote className="bp-card-quote">{quote}</blockquote> : null}
      {link || meta ? (
        <div className="bp-card-foot">
          {link ? (
            <a className="bp-card-link" href={link.href} target="_blank" rel="noreferrer noopener" data-nodrag>
              {link.label ?? link.href}
            </a>
          ) : null}
          {meta ? <span className="bp-card-meta">{meta}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
