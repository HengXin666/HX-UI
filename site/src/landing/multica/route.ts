// Hash routing of the landing page: #/landing/multica/<path>?<query>
import * as React from "react";

export const PREFIX = "#/landing/multica";

export interface Loc {
  parts: string[];
  query: URLSearchParams;
}

function read(): Loc {
  const rest = window.location.hash.startsWith(PREFIX) ? window.location.hash.slice(PREFIX.length) : "";
  const [path, qs = ""] = rest.split("?");
  return { parts: path.split("/").filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(qs) };
}

export function href(path: string, query?: URLSearchParams | string): string {
  const qs = typeof query === "string" ? query : query?.toString();
  return `${PREFIX}${path.startsWith("/") ? path : `/${path}`}${qs ? `?${qs}` : ""}`;
}

export function go(path: string, query?: URLSearchParams | string, replace = false) {
  const next = href(path, query);
  if (replace) window.history.replaceState(null, "", next);
  else window.history.pushState(null, "", next);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export function useLoc(): Loc {
  const [hash, setHash] = React.useState(() => window.location.hash);
  React.useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener("hashchange", on);
    window.addEventListener("popstate", on);
    return () => {
      window.removeEventListener("hashchange", on);
      window.removeEventListener("popstate", on);
    };
  }, []);
  return React.useMemo(read, [hash]);
}
