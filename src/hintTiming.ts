import { useEffect, useState } from "react";

export const HINT_DELAY_MS = 1000;

export function useDelayedHint(key: string) {
  const [shownKey, setShownKey] = useState("");
  useEffect(() => {
    setShownKey("");
    if (!key) return;
    const timer = window.setTimeout(() => setShownKey(key), HINT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [key]);
  return !!key && key === shownKey;
}
