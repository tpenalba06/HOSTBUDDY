import { useEffect, useRef, useState } from "react";

export function guideHistoryEnabled() {
  return (
    typeof window !== "undefined" &&
    window.self === window.top &&
    /^\/(?:demo\/?$|l\/)/.test(location.pathname) &&
    !location.hash
  );
}

// A modal owns just one Back step. Keep searches, service IDs and form values
// out of browser history. The embedded phone must not navigate its parent.
export function useGuideOverlay<T extends string | boolean | null>(
  kind: "search" | "booking",
  closed: T,
) {
  const [value, setValue] = useState<T>(closed);
  const last = useRef(closed);
  const path = guideHistoryEnabled() ? location.pathname + location.search : null;
  useEffect(() => {
    if (!path) return;
    const restore = (event: PopStateEvent) => {
      if (location.pathname + location.search !== path || location.hash) return;
      setValue(event.state?.nonaOverlay === kind ? last.current : closed);
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [closed, kind, path]);
  const change = (next: T) => {
    if (next !== closed) last.current = next;
    if (guideHistoryEnabled()) {
      if (next !== closed && history.state?.nonaOverlay !== kind)
        history.pushState({ ...history.state, nonaOverlay: kind }, "");
      else if (next === closed && history.state?.nonaOverlay === kind) history.back();
    }
    setValue(next);
  };
  return [value, change, setValue] as const;
}
