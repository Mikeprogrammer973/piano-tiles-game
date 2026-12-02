import { useEffect } from "react";
export default function KeyboardControls({
  onHit,
  onPause,
  active,
}: {
  onHit: (lane: number) => void;
  onPause: () => void;
  active: boolean;
}) {
  useEffect(() => {
    if (!active) return;
    const handle = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const lane = ["d", "f", "j", "k"].indexOf(event.key.toLowerCase());
      if (lane >= 0) {
        event.preventDefault();
        onHit(lane);
      } else if (event.key === "Escape") {
        event.preventDefault();
        onPause();
      }
    };
    document.addEventListener("keydown", handle);
    return () => document.removeEventListener("keydown", handle);
  }, [onHit, onPause, active]);
  return null;
}
