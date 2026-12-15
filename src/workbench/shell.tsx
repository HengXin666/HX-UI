"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { wbIconButton } from "./classes";

/** Viewport tiers of the shell: compact has no rail (drawer nav), medium starts with the space panel closed */
export type WorkbenchTier = "compact" | "medium" | "wide";

interface WorkbenchState {
  tier: WorkbenchTier;
  /** Space panel shown beside the canvas (medium and wide) */
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  /** Drawer nav open (compact) */
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  /** Opens or closes whichever nav the tier uses */
  toggleNav: () => void;
  /** Shell root: overlays portal here so they keep the skin set on the shell */
  portal: HTMLElement | null;
}

const WorkbenchContext = React.createContext<WorkbenchState | null>(null);

/** Where workbench overlays portal: the shell root inside a shell, the body elsewhere */
export function useWorkbenchPortal(): HTMLElement | undefined {
  return React.useContext(WorkbenchContext)?.portal ?? undefined;
}

export function useWorkbench(): WorkbenchState {
  const ctx = React.useContext(WorkbenchContext);
  if (!ctx) throw new Error("useWorkbench must be used inside <WorkbenchShell>");
  return ctx;
}

const COMPACT = "(max-width: 767px)";
const MEDIUM = "(max-width: 1023px)";

function readTier(): WorkbenchTier {
  if (typeof window === "undefined") return "wide";
  return window.matchMedia(COMPACT).matches ? "compact" : window.matchMedia(MEDIUM).matches ? "medium" : "wide";
}

function useTier(): WorkbenchTier {
  const [tier, setTier] = React.useState<WorkbenchTier>(readTier);
  React.useEffect(() => {
    const on = () => setTier(readTier());
    const lists = [COMPACT, MEDIUM].map((q) => window.matchMedia(q));
    for (const l of lists) l.addEventListener("change", on);
    on();
    return () => lists.forEach((l) => l.removeEventListener("change", on));
  }, []);
  return tier;
}

export interface WorkbenchShellProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** App rail (`<AppRail>`), shown left of the frame from 768px and inside the drawer below */
  rail: React.ReactNode;
  /** Space panel (`<SpacePanel>`), inside the frame beside the canvas, or in the drawer below 768px */
  panel: React.ReactNode;
  /** Bottom bar (`<ChatDock>`) under the frame from 768px */
  dock?: React.ReactNode;
  /** Floating launcher (`<ChatLauncher>`) below 768px, where the dock is hidden */
  launcher?: React.ReactNode;
  /** Page: `<PageHeader>` and the canvas content */
  children: React.ReactNode;
  /** Controlled panel state; uncontrolled it starts open from 1024px */
  panelOpen?: boolean;
  defaultPanelOpen?: boolean;
  onPanelOpenChange?: (open: boolean) => void;
  drawerOpen?: boolean;
  defaultDrawerOpen?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
  className?: string;
}

function useControllable(value: boolean | undefined, initial: () => boolean, onChange?: (v: boolean) => void) {
  const [inner, setInner] = React.useState(initial);
  const v = value ?? inner;
  const set = React.useCallback((next: boolean) => {
    setInner(next);
    onChange?.(next);
  }, [onChange]);
  return [v, set] as const;
}

/**
 * The workbench frame: app shell color around an inset page canvas (12px radius, 1px surface ring, surface shadow) holding the space panel and the page;
 * rail on the left, chat dock under the frame; below 768px the canvas fills the viewport, the nav moves into a drawer and the dock becomes a launcher
 */
export function WorkbenchShell({ rail, panel, dock, launcher, children, panelOpen, defaultPanelOpen, onPanelOpenChange, drawerOpen, defaultDrawerOpen = false, onDrawerOpenChange, className, ...props }: WorkbenchShellProps) {
  const [root, setRoot] = React.useState<HTMLDivElement | null>(null);
  const tier = useTier();
  const [open, setOpen] = useControllable(panelOpen, () => defaultPanelOpen ?? readTier() === "wide", onPanelOpenChange);
  const [drawer, setDrawer] = useControllable(drawerOpen, () => defaultDrawerOpen, onDrawerOpenChange);
  const state = React.useMemo<WorkbenchState>(
    () => ({ tier, panelOpen: open, setPanelOpen: setOpen, drawerOpen: drawer, setDrawerOpen: setDrawer, toggleNav: () => (tier === "compact" ? setDrawer(!drawer) : setOpen(!open)), portal: root }),
    [tier, open, setOpen, drawer, setDrawer, root],
  );
  const compact = tier === "compact";
  return (
    <WorkbenchContext.Provider value={state}>
      <div ref={setRoot} data-slot="workbench-shell" data-workbench="" data-tier={tier} className={cn("flex h-dvh w-full overflow-hidden bg-wb-shell font-sans text-foreground antialiased", compact && "bg-wb-canvas", className)} {...props}>
        {!compact && rail}
        <div className="flex min-w-0 flex-1 flex-col">
          <main
            data-slot="workbench-frame"
            className={cn(
              "relative flex min-h-0 flex-1 overflow-hidden bg-wb-canvas",
              !compact && "mt-2 mr-2 rounded-[var(--wb-radius-xl)] shadow-[0_0_0_1px_var(--wb-surface-border),var(--wb-shadow-surface)]",
            )}
          >
            {!compact && open && (
              <aside data-slot="workbench-panel" className="relative flex w-[280px] shrink-0 flex-col border-r border-border">
                {panel}
                <button type="button" aria-label="Toggle left sidebar" onClick={() => setOpen(false)} className="absolute inset-y-0 -right-2 z-[var(--wb-z-chrome)] w-2 cursor-ew-resize focus-visible:outline-none" />
              </aside>
            )}
            <div data-slot="workbench-page" className="relative flex min-w-0 flex-1 flex-col">
              {children}
            </div>
          </main>
          {!compact && dock}
        </div>
        {compact && launcher}
        {compact && (
          <NavDrawer open={drawer} onOpenChange={setDrawer} rail={rail} panel={panel} />
        )}
      </div>
    </WorkbenchContext.Provider>
  );
}

/** Header button that opens the space panel (medium, wide) or the drawer (compact); renders nothing while the panel is open */
export function SidebarToggle({ className }: { className?: string }) {
  const { tier, panelOpen, toggleNav } = useWorkbench();
  if (tier !== "compact" && panelOpen) return null;
  return (
    <button type="button" aria-label="Toggle left sidebar" onClick={toggleNav} className={cn(wbIconButton, className)}>
      <PanelLeft size={18} aria-hidden="true" />
    </button>
  );
}

interface NavDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rail: React.ReactNode;
  panel: React.ReactNode;
}

/** Compact nav: a 325px sheet from the left on the app shell color, rail plus the space panel as an inset card, over an 18% (dark 55%) scrim */
export function NavDrawer({ open, onOpenChange, rail, panel }: NavDrawerProps) {
  const container = useWorkbenchPortal();
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal container={container}>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[var(--wb-z-popover)] bg-wb-scrim data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            // focus the sheet itself, not its first button, so no focus ring shows until the keyboard moves
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          className="fixed inset-y-0 left-0 z-[var(--wb-z-popover)] flex w-[325px] border-r border-wb-surface-border bg-wb-shell bg-clip-padding font-sans text-wb-body text-foreground shadow-wb-float outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=closed]:duration-[var(--wb-dialog-out)] data-[state=open]:animate-in data-[state=open]:slide-in-from-left data-[state=open]:duration-[var(--wb-nav-panel)]"
        >
          <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
          {rail}
          <div className="my-2 mr-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-[var(--wb-radius-xl)] bg-wb-canvas shadow-[0_0_0_1px_var(--wb-surface-border),var(--wb-shadow-surface)]">{panel}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
