import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Long enough to cross the gap to the menu, or to slip off it for a moment.
const CLOSE_DELAY_MS = 180;

/**
 * A menu that drops down from a button. Pointing at it with a mouse opens it; touch screens and keyboards
 * have nothing to point with, so there a press opens and closes it. It also closes on Escape, on a press
 * outside, when focus leaves and on every page change.
 */
export function useHoverMenu() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const pointerRef = useRef("");
  const close = () => setIsOpen(false);

  useEffect(() => setIsOpen(false), [pathname]);
  useEffect(() => () => clearTimeout(closeTimerRef.current), []);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKey = (event) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const rootProps = {
    ref: rootRef,
    onPointerEnter(event) {
      if (event.pointerType !== "mouse") return;
      clearTimeout(closeTimerRef.current);
      setIsOpen(true);
    },
    onPointerLeave(event) {
      if (event.pointerType !== "mouse") return;
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = setTimeout(close, CLOSE_DELAY_MS);
    },
    onBlur(event) {
      // Clicks on empty space inside have no new focus target.
      if (event.relatedTarget && !rootRef.current?.contains(event.relatedTarget)) setIsOpen(false);
    },
  };

  const triggerProps = {
    ref: triggerRef,
    type: "button",
    "aria-expanded": isOpen,
    onPointerDown(event) {
      pointerRef.current = event.pointerType;
    },
    onClick() {
      // With a mouse the menu is already open from pointing, a click must not shut it again.
      setIsOpen(pointerRef.current === "mouse" || !isOpen);
      pointerRef.current = "";
    },
  };

  return { isOpen, close, rootProps, triggerProps };
}
