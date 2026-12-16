// Pointer drag of board cards between columns: columns carry data-col, cards carry data-card
import * as React from "react";

export interface DragState {
  id: string;
  col: string;
  before: string | null;
  x: number;
  y: number;
  dx: number;
  dy: number;
  width: number;
  height: number;
}

const THRESHOLD = 4;

function dropTarget(x: number, y: number, id: string): { col: string; before: string | null } | null {
  const hit = document.elementsFromPoint(x, y).find((el) => el instanceof HTMLElement && el.dataset.col) as HTMLElement | undefined;
  if (!hit) return null;
  const cards = [...hit.querySelectorAll<HTMLElement>("[data-card]")].filter((c) => c.dataset.card !== id);
  const next = cards.find((c) => {
    const r = c.getBoundingClientRect();
    return y < r.top + r.height / 2;
  });
  return { col: hit.dataset.col!, before: next?.dataset.card ?? null };
}

/** Drag state plus the pointerdown handler a card spreads; onDrop gets the target column and the card it lands before */
export function useCardDrag(onDrop: (id: string, col: string, before: string | null) => void, scroller: React.RefObject<HTMLElement | null>) {
  const [drag, setDrag] = React.useState<DragState | null>(null);
  const dropRef = React.useRef(onDrop);
  dropRef.current = onDrop;
  const suppressClick = React.useRef(false);

  const onPointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLElement>, id: string, col: string) => {
      if (e.button !== 0 || e.pointerType === "touch") return;
      if ((e.target as HTMLElement).closest("button,input,[data-no-drag]")) return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const sx = e.clientX;
      const sy = e.clientY;
      let live: DragState | null = null;

      const move = (ev: PointerEvent) => {
        if (!live) {
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < THRESHOLD) return;
          live = { id, col, before: null, x: ev.clientX, y: ev.clientY, dx: sx - rect.left, dy: sy - rect.top, width: rect.width, height: rect.height };
          document.body.style.cursor = "grabbing";
        }
        const t = dropTarget(ev.clientX, ev.clientY, id);
        live = { ...live, x: ev.clientX, y: ev.clientY, ...(t ?? {}) };
        const sc = scroller.current;
        if (sc) {
          const r = sc.getBoundingClientRect();
          if (ev.clientX > r.right - 60) sc.scrollLeft += 14;
          else if (ev.clientX < r.left + 60) sc.scrollLeft -= 14;
        }
        setDrag(live);
      };
      const end = (commit: boolean) => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("keydown", key);
        document.body.style.cursor = "";
        if (live) {
          suppressClick.current = true;
          window.setTimeout(() => (suppressClick.current = false), 0);
          if (commit) dropRef.current(live.id, live.col, live.before);
        }
        live = null;
        setDrag(null);
      };
      const up = () => end(true);
      const key = (ev: KeyboardEvent) => ev.key === "Escape" && end(false);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("keydown", key);
    },
    [scroller],
  );

  /** Cancels the click that ends a drag so the card link does not open */
  const onClickCapture = React.useCallback((e: React.MouseEvent) => {
    if (suppressClick.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  return { drag, onPointerDown, onClickCapture };
}
