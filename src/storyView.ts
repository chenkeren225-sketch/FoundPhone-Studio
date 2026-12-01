import type { Runtime } from "./schema";

// Deliberate content views are independent of notification/list read receipts.
export const storyViewKey = (id: string) => "storyViewed:" + id;
export const hasStoryView = (state: Runtime, app: string, id: string) =>
  state.ui?.[app]?.[storyViewKey(id)] === true;

// Day 5 only requires one rendered social post in either app.
export const hasDayFiveSocialView = (state: Runtime) =>
  hasStoryView(state, "twitter", "d5-x") || hasStoryView(state, "threads", "d5-threads");

export const gatedStoryNotes = new Set(["d1-shared-note", "d4-diary", "d7-recovery-note"]);

// Only count content that is actually on screen for a short continuous interval.
// Cancellation on unmount/scroll-out prevents accidental app launches from progressing the story.
export function observeStoryViews(
  elements: Iterable<Element>,
  onView: (element: Element) => void,
  root: Element | null = null,
  threshold = 0.4,
  dwellMs = 650,
) {
  const targets = [...elements];
  const timers = new Map<Element, number>();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const target = entry.target;
      if (!entry.isIntersecting || entry.intersectionRatio < threshold) {
        window.clearTimeout(timers.get(target));
        timers.delete(target);
        continue;
      }
      if (timers.has(target)) continue;
      if (dwellMs === 0) {
        if (target.isConnected && document.visibilityState !== "hidden") {
          observer.unobserve(target);
          onView(target);
        }
        continue;
      }
      timers.set(target, window.setTimeout(() => {
        timers.delete(target);
        if (!target.isConnected || document.visibilityState === "hidden") return;
        observer.unobserve(target);
        onView(target);
      }, dwellMs));
    }
  }, { root, threshold });
  for (const target of targets) observer.observe(target);
  return () => {
    observer.disconnect();
    for (const timer of timers.values()) window.clearTimeout(timer);
    timers.clear();
  };
}
