// Whoever goes to Discord from the pack screen comes back to the packs on the home page. The cookie tells the server
// about it, so it can send the browser there before any other page is drawn (see middleware.js).
export const PACK_RETURN_COOKIE = "pack-return";

/** Where the picked pack waits, and for how long. */
export const PACK_PICK_KEY = "pack-drop-pick";
export const PACK_PICK_MS = 15 * 60 * 1000;

export function markPackReturn(isOn) {
  document.cookie = `${PACK_RETURN_COOKIE}=${isOn ? 1 : ""}; path=/; max-age=${isOn ? PACK_PICK_MS / 1000 : 0}; samesite=lax`;
}
