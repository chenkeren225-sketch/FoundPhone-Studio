import { useLayoutEffect, useRef } from "react";

export function useDiaryEnd(active: boolean, text: string, scrollSelector: string) {
  const end = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const marker = end.current;
    const container = marker?.closest<HTMLElement>(scrollSelector);
    if (!active || !marker || !container) return;

    const revealLastLine = () => {
      if (!container.offsetHeight) return;
      const viewport = container.getBoundingClientRect();
      const line = marker.getBoundingClientRect();
      const scale = viewport.height / container.offsetHeight;
      if (!scale) return;
      const margin = 12 * scale;
      if (line.bottom > viewport.bottom - margin) {
        container.scrollTop += (line.bottom - viewport.bottom + margin) / scale;
      } else if (line.top < viewport.top + margin) {
        container.scrollTop -= (viewport.top + margin - line.top) / scale;
      }
    };
    revealLastLine();
    const observer = new ResizeObserver(revealLastLine);
    observer.observe(container);
    return () => observer.disconnect();
  }, [active, text, scrollSelector]);
  return end;
}
