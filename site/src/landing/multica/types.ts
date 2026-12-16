// Derived from Multica v0.16.0 (Multica License, see ./LICENSE): data shape of the captured Multica screens

/** One captured screen or overlay; html holds <mz-ref k> placeholders for subtrees stored once in Pack.dict */
export interface Snapshot {
  url: string;
  parent: string | null;
  title: string;
  bodyClass: string;
  bodyStyle: string;
  /** element path from <body>, scrollTop, scrollLeft */
  scroll: [number[], number, number][];
  html: string;
}

/** How a state is left for another: a click on the element at path, a key combo or typed text */
export interface Edge {
  path?: number[];
  key?: string;
  /** typing this exact value into the input at path */
  text?: string;
  /** the control's accessible name, so the same control on a sibling screen works too */
  label?: string;
}

/** Every state captured at one viewport width */
export interface Pack {
  v: 1;
  width: number;
  htmlClass: string;
  urls: Record<string, string>;
  edges: Record<string, Record<string, Edge>>;
  dict: Record<string, string>;
  states: Record<string, Snapshot>;
}

export type Theme = "light" | "dark";
