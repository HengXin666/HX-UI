/** Flow-row motion shared by the agent conversation: fold, row entry and ink changes, from DSH 0.3 flow-motion and AnimatedRows */
export const FLOW_MOTION = {
  /** A closing body fades first */
  fadeOutMs: 70,
  /** The box starts closing while the fade finishes */
  closeDelayMs: 50,
  closeMs: 110,
  /** Rows entering or leaving a list */
  rowFadeMs: 100,
  /** Rows moving to a new place in a list */
  rowGlideMs: 200,
  /** Ink and icon swaps on hover */
  colorMs: 100,
  easing: "cubic-bezier(0.4, 0, 0.2, 1)",
} as const;
