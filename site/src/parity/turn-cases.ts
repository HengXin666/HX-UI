/** Cases of the turn parity runner (scripts/parity-turn.ts): DSH 0.3 element shots of the PARITY-A turn and the clicks that reach each state */

/**
 * Element names the runner resolves in the fixture: user, header, g<N> (process group), ctx<N>, r<N> (reasoning), p<N> (program call),
 * p<N>s<M> (sub-call M of program call N, the source row not counted), changes, actions, md (the final reply)
 */
export type TurnTarget = string;

export interface TurnCase {
  id: string;
  /** Baseline shot name without theme, width and extension */
  shot: string;
  /** Rows clicked in order; "groups" opens every process group */
  clicks: TurnTarget[];
  target: TurnTarget;
  /** The pointer stays on the last click, like the DSH capture's clicks; otherwise it rests at the top edge */
  pointer?: "rest" | "last";
}

const OPEN_ALL = ["groups"];

export const TURN_CASES: TurnCase[] = [
  { id: "user-message", shot: "user-message", clicks: [], target: "user" },
  { id: "turn-header", shot: "turn-process-header", clicks: [], target: "header" },
  { id: "turn-header-collapsed", shot: "turn-process-header-collapsed", clicks: ["header"], target: "header" },
  ...[0, 1, 2].map((g) => ({ id: `group-${g}-collapsed`, shot: `process-group-${g}-collapsed`, clicks: [], target: `g${g}` })),
  ...[0, 1, 2].map((g) => ({ id: `group-${g}-expanded`, shot: `process-group-${g}-expanded`, clicks: OPEN_ALL, target: `g${g}` })),
  { id: "context-row", shot: "context-injection-rows", clicks: OPEN_ALL, target: "ctx0" },
  { id: "reasoning-row", shot: "reasoning-row", clicks: OPEN_ALL, target: "r0" },
  { id: "reasoning-expanded", shot: "reasoning-row-expanded", clicks: [...OPEN_ALL, "r0"], target: "r0", pointer: "last" },
  { id: "program-read", shot: "program-call-parallel-read", clicks: OPEN_ALL, target: "p0" },
  { id: "program-edit", shot: "program-call-parallel-edit", clicks: OPEN_ALL, target: "p1" },
  { id: "program-single", shot: "program-call-single", clicks: OPEN_ALL, target: "p2" },
  { id: "program-read-expanded", shot: "program-call-parallel-read-expanded", clicks: [...OPEN_ALL, "p0"], target: "p0", pointer: "last" },
  { id: "program-edit-expanded", shot: "program-call-parallel-edit-expanded", clicks: [...OPEN_ALL, "p1"], target: "p1", pointer: "last" },
  ...[0, 1, 2, 3, 4, 5].map((s) => ({ id: `read-sub-${s}`, shot: `program-call-parallel-read-sub-${s}-expanded`, clicks: [...OPEN_ALL, "p0", ...Array.from({ length: s + 1 }, (_, k) => `p0s${k}`)], target: `p0s${s}`, pointer: "last" as const })),
  ...[0, 1, 2, 3, 4].map((s) => ({ id: `edit-sub-${s}`, shot: `program-call-parallel-edit-sub-${s}-expanded`, clicks: [...OPEN_ALL, "p1", ...Array.from({ length: s + 1 }, (_, k) => `p1s${k}`)], target: `p1s${s}`, pointer: "last" as const })),
  { id: "assistant-markdown", shot: "assistant-markdown", clicks: OPEN_ALL, target: "md" },
  { id: "changed-files", shot: "changed-files-card", clicks: OPEN_ALL, target: "changes" },
  { id: "message-actions", shot: "message-actions", clicks: OPEN_ALL, target: "actions" },
];

/**
 * DSH column at each viewport: its width (element shot width less the 12px pad) and its x in the viewport.
 * Only the fraction of x reaches the pixels, since the runner crops at the element; 820 and 390 probe best at a whole pixel (HX_PARITY_LEFT 0, 0.25, 0.5)
 */
export const TURN_SIZES = [
  { viewport: 1440, width: 742.390625, x: 341.609375 },
  { viewport: 820, width: 469, x: 343 },
  { viewport: 390, width: 319, x: 35 },
] as const;
