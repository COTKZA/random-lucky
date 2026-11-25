import { useEffect } from "react";

interface KeyboardShortcutHandlers {
  onSpace?: () => void;
  onFullscreen?: () => void;
  onRedraw?: () => void;
  onMuteToggle?: () => void;
  enabled?: boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function useKeyboardShortcuts({
  onSpace,
  onFullscreen,
  onRedraw,
  onMuteToggle,
  enabled = true,
}: KeyboardShortcutHandlers): void {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      if (event.code === "Space") {
        if (onSpace) {
          event.preventDefault();
          onSpace();
        }
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "f" && onFullscreen) {
        event.preventDefault();
        onFullscreen();
      } else if (key === "r" && onRedraw) {
        event.preventDefault();
        onRedraw();
      } else if (key === "m" && onMuteToggle) {
        event.preventDefault();
        onMuteToggle();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, onSpace, onFullscreen, onRedraw, onMuteToggle]);
}
