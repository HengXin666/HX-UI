"use client";
// Ported from @deepseek-ai/dsh-client-ui-primitives 0.3.0-rc.2 (MIT, Copyright (c) 2026 DeepSeek); icons/index.tsx, inline artwork in place of the ui-theme sprite
import { ICON_ARTWORK, STROKES, type IconGlyph, type IconWeight } from "./icon-artwork";

/** Shared props for every product icon component. */
export interface IconProps {
  /** Rendered height in CSS px. */
  size?: number | undefined
  className?: string | undefined
}

/** Product icon rendered from its artwork; the svg keeps currentColor so it follows the row ink */
function productIcon(glyph: IconGlyph, weight: IconWeight): (props: IconProps) => React.JSX.Element {
  const artwork: { size: number; aspect?: readonly [number, number]; svg: (s: number) => string } = ICON_ARTWORK[glyph];
  const [width, height] = artwork.aspect ?? [1, 1];
  const inner = artwork.svg(STROKES[weight]).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  const viewBox = /viewBox="([^"]+)"/.exec(artwork.svg(STROKES[weight]))?.[1] ?? "0 0 16 16";
  const attrs = /^<svg([^>]*)>/.exec(artwork.svg(STROKES[weight]))?.[1] ?? "";
  const fill = /\sfill="([^"]+)"/.exec(attrs)?.[1];
  const stroke = /\sstroke="([^"]+)"/.exec(attrs)?.[1];
  const strokeWidth = /\sstroke-width="([^"]+)"/.exec(attrs)?.[1];
  const linecap = /\sstroke-linecap="([^"]+)"/.exec(attrs)?.[1] as React.SVGAttributes<SVGSVGElement>["strokeLinecap"];
  const linejoin = /\sstroke-linejoin="([^"]+)"/.exec(attrs)?.[1] as React.SVGAttributes<SVGSVGElement>["strokeLinejoin"];
  const id = `dsw-icon-${glyph}-${weight}`;
  return function ProductIcon({ size = artwork.size, className }: IconProps) {
    return (
      <svg width={(size * width) / height} height={size} viewBox={viewBox} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap={linecap} strokeLinejoin={linejoin} className={className} data-icon={id} aria-hidden="true" dangerouslySetInnerHTML={{ __html: inner }} />
    );
  };
}

export const IconAgentPresetOutlineRegular = productIcon("agent-preset-outline", "regular");
export const IconAgentsOutlineRegular = productIcon("agents-outline", "regular");
export const IconApiOutlineRegular = productIcon("api-outline", "regular");
export const IconBranchOutlineRegular = productIcon("branch-outline", "regular");
export const IconBrowseOutlineRegular = productIcon("browse-outline", "regular");
export const IconChecklistOutlineRegular = productIcon("checklist-outline", "regular");
export const IconChevronDownOutlineRegular = productIcon("chevron-down-outline", "regular");
export const IconChevronUpOutlineRegular = productIcon("chevron-up-outline", "regular");
export const IconClockOutlineRegular = productIcon("clock-outline", "regular");
export const IconCodeOutlineRegular = productIcon("code-outline", "regular");
export const IconContextInjectionOutlineRegular = productIcon("context-injection-outline", "regular");
export const IconCordisPluginOutlineRegular = productIcon("cordis-plugin-outline", "regular");
export const IconCursorOutlineRegular = productIcon("cursor-outline", "regular");
export const IconDeliverDocRegular = productIcon("deliver-doc", "regular");
export const IconEditOutlineRegular = productIcon("edit-outline", "regular");
export const IconEllipsisOutlineRegular = productIcon("ellipsis-outline", "regular");
export const IconGlobeOutlineRegular = productIcon("globe-outline", "regular");
export const IconGoalOutlineRegular = productIcon("goal-outline", "regular");
export const IconHubOutlineRegular = productIcon("hub-outline", "regular");
export const IconInspectOutlineRegular = productIcon("inspect-outline", "regular");
export const IconPlanOutlineRegular = productIcon("plan-outline", "regular");
export const IconQuestionOutlineRegular = productIcon("question-outline", "regular");
export const IconSearchOutlineRegular = productIcon("search-outline", "regular");
export const IconSkillOutlineRegular = productIcon("skill-outline", "regular");
export const IconSparkleRegular = productIcon("sparkle", "regular");
export const IconTerminalOutlineRegular = productIcon("terminal-outline", "regular");
export const IconThinkOutlineRegular = productIcon("think-outline", "regular");
