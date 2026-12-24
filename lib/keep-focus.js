/** Keeps Tab inside an open dialog. Call it from the dialog's `onKeyDown`. */
export function keepFocusInside(event, dialog) {
  if (event.key !== "Tab") return;

  const items = [...dialog.querySelectorAll("button:not(:disabled), a[href]")];
  if (!items.length) return;

  const [first, last] = [items[0], items[items.length - 1]];
  const edge = event.shiftKey ? first : last;
  if (document.activeElement === edge || document.activeElement === dialog) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}
