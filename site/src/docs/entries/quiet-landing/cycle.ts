import { useEffect, useState } from "react";

/** Flips between false and true on its own: false for `off` ms, then true for `on` ms */
export function useCycle(off: number, on: number): boolean {
  const [state, setState] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setState((s) => !s), state ? on : off);
    return () => clearTimeout(id);
  }, [state, off, on]);
  return state;
}
