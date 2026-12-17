// The contract every replica page under site/src/landing/<brand>/ declares; docs/refs/landing-rules.md
import type { ComponentType } from "react";

export type LandingTheme = "light" | "dark";

export interface LandingViewport {
  width: number;
  height: number;
}

/** One step from the loaded route to a parity state, replayed by scripts/parity */
export type ParityStep =
  | { press: string }
  | { click: { role: "button" | "link" | "tab" | "menuitem"; name: string; exact?: boolean } };

export interface ParityState {
  /** File-safe name; also the reference capture's file name */
  id: string;
  /** Path and query under the landing route, such as "/issues?layout=list" */
  path: string;
  steps?: ParityStep[];
  /** The state needs a viewport at least this wide */
  minWidth?: number;
}

export interface LandingManifest {
  /** Folder name and the #/landing/<slug> segment */
  slug: string;
  title: string;
  reference: {
    url: string;
    /** Version or build of the reference the page was matched against */
    version: string;
    /** Date the reference was captured, YYYY-MM-DD */
    captured: string;
  };
  load: () => Promise<{ default: ComponentType }>;
  /** Selector present once the page has rendered */
  ready: string;
  viewports: LandingViewport[];
  themes: LandingTheme[];
  states: ParityState[];
}

export const landingRoute = (slug: string) => `#/landing/${slug}`;
