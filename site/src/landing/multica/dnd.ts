// Derived from Multica v0.16.0 (Multica License, see ./LICENSE): drag cards across the board columns
// The card follows the pointer as a lifted copy; the original slot moves live between cards and columns, then the column counts update
const CARD = "[data-board-card]";
const COLUMN = "[data-mc=board-column]";
const LIST = "[data-tab-scroll-root^='board:']";

const countOf = (col: Element) => col.querySelector("[data-mz-shadow=number-flow-react]");

export function bindBoard(doc: Document): () => void {
  const win = doc.defaultView!;
  let drag: { card: HTMLElement; ghost: HTMLElement; dx: number; dy: number; from: Element | null; moved: boolean; x0: number; y0: number } | null = null;
  let swallow = false;

  const listUnder = (x: number, y: number) => {
    const col = doc.elementsFromPoint(x, y).map((e) => e.closest(COLUMN)).find(Boolean);
    const root = col?.querySelector(LIST);
    return root?.firstElementChild ?? null;
  };

  const place = (x: number, y: number) => {
    if (!drag) return;
    const list = listUnder(x, y);
    if (!list) return;
    const cards = [...list.querySelectorAll<HTMLElement>(`:scope > ${CARD}, :scope > * > ${CARD}`)].filter((c) => c !== drag!.card);
    const slot = (c: HTMLElement) => (c.parentElement === list ? c : c.parentElement!);
    const next = cards.find((c) => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
    const mine = slot(drag.card);
    if (next) { if (slot(next).previousElementSibling !== mine) list.insertBefore(mine, slot(next)); }
    else if (list.lastElementChild !== mine) list.appendChild(mine);
  };

  const recount = () => {
    for (const col of doc.querySelectorAll(COLUMN)) {
      const n = col.querySelectorAll(CARD).length;
      const el = countOf(col);
      if (el) el.textContent = String(n);
    }
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const card = (e.target as Element).closest<HTMLElement>(CARD);
    if (!card || (e.target as Element).closest("button, input, [role=menuitem]")) return;
    const r = card.getBoundingClientRect();
    drag = { card, ghost: card, dx: e.clientX - r.left, dy: e.clientY - r.top, from: card.closest(COLUMN), moved: false, x0: e.clientX, y0: e.clientY };
  };

  const onMove = (e: PointerEvent) => {
    if (!drag) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return;
      const r = drag.card.getBoundingClientRect();
      const ghost = drag.card.cloneNode(true) as HTMLElement;
      Object.assign(ghost.style, { position: "fixed", left: "0px", top: "0px", width: `${r.width}px`, zIndex: "100", pointerEvents: "none", boxShadow: "var(--floating-shadow, 0 20px 50px -12px rgb(0 0 0 / .25))", borderRadius: "var(--radius-lg, 8px)", cursor: "grabbing" });
      doc.body.appendChild(ghost);
      drag.ghost = ghost;
      drag.card.style.opacity = "0.4";
      drag.moved = true;
      doc.documentElement.style.cursor = "grabbing";
    }
    drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px)`;
    place(e.clientX, e.clientY);
    e.preventDefault();
  };

  const onUp = () => {
    if (!drag) return;
    if (drag.moved) {
      drag.ghost.remove();
      drag.card.style.opacity = "";
      doc.documentElement.style.cursor = "";
      recount();
      swallow = true;
      win.setTimeout(() => { swallow = false; }, 0);
    }
    drag = null;
  };

  const onClick = (e: MouseEvent) => { if (swallow) { e.preventDefault(); e.stopPropagation(); swallow = false; } };
  const onDragStart = (e: DragEvent) => { if ((e.target as Element).closest?.(CARD)) e.preventDefault(); };

  doc.addEventListener("pointerdown", onDown);
  doc.addEventListener("pointermove", onMove);
  doc.addEventListener("pointerup", onUp);
  doc.addEventListener("click", onClick, true);
  doc.addEventListener("dragstart", onDragStart);
  return () => {
    doc.removeEventListener("pointerdown", onDown);
    doc.removeEventListener("pointermove", onMove);
    doc.removeEventListener("pointerup", onUp);
    doc.removeEventListener("click", onClick, true);
    doc.removeEventListener("dragstart", onDragStart);
  };
}
