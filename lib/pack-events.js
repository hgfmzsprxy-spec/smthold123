// Lets other parts of the site open the pack screen and the holiday calendar.
export const PACK_OPEN_EVENT = "pack-drop:open";
export const CALENDAR_OPEN_EVENT = "holiday-calendar:open";
export const CALENDAR_OPENED_EVENT = "holiday-calendar:opened";
export const CALENDAR_CLOSE_EVENT = "holiday-calendar:close";

/** Shows the packs now, or the card when `pack` was already opened. */
export function showPackDrop(pack = null) {
  window.dispatchEvent(new CustomEvent(PACK_OPEN_EVENT, { detail: { pack } }));
}

/** Works during the calendar season, while the navbar with the gift button is on the page. */
export function showHolidayCalendar() {
  window.dispatchEvent(new Event(CALENDAR_OPEN_EVENT));
}
