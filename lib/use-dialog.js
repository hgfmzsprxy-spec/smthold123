import { useEffect, useRef } from "react";
import { lockBodyScroll } from "./body-scroll-lock";
import { keepFocusInside } from "./keep-focus";

/**
 * What every dialog needs while it is mounted: the page behind does not scroll, Tab stays inside,
 * Escape closes, and focus returns to where it was. Spread the result on the dialog element.
 */
export function useDialog(onClose) {
  const ref = useRef(null);

  useEffect(() => {
    const unlock = lockBodyScroll();
    const returnFocus = document.activeElement;
    ref.current?.focus({ preventScroll: true });

    return () => {
      unlock();
      returnFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  function onKeyDown(event) {
    if (event.key === "Escape") onClose();
    keepFocusInside(event, ref.current);
  }

  return { ref, onKeyDown, role: "dialog", "aria-modal": "true", tabIndex: -1 };
}
