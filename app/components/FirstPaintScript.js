import { getAuthStorageKey } from "../../lib/auth-session";
import { PACKS_OFF_KEY } from "../../lib/pack-state-key";
import { PACK_PICK_KEY, PACK_PICK_MS } from "../../lib/pack-return";
import { CALENDAR_DAY_COUNT, CALENDAR_START, DAY_OFFSET_MS } from "../../lib/packs-config";
import { startSnow } from "../../lib/snow-engine";

/**
 * The page comes from the server without knowing who is looking at it. This runs before anything is drawn and
 * marks <html>, so the navbar is right from the first moment and not only once React and the database are ready:
 *   data-signed-in  this browser has a session; --first-avatar and --first-initials belong to its user
 *   data-gift       the Christmas calendar is on
 *   data-pack-return  back from Discord with a picked pack: the packs cover the page until PackDrop takes over
 * It also brings the snow, which Snowfall starts as soon as its canvas is in the page.
 * It only decides what is shown first. Who the user really is gets checked as before.
 */
function markFirstPaint(root, { authKey, packsOffKey, start, dayCount, dayOffset, pickKey, pickMs }) {
  try {
    const pick = JSON.parse(sessionStorage.getItem(pickKey) || "null");
    const isBack = location.pathname === "/" && new URLSearchParams(location.search).has("code");
    if (pick && isBack && Date.now() - pick.at < pickMs) root.dataset.packReturn = "";

    const day = new Date(Date.now() + dayOffset);
    const today = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
    const isSeason = [0, 1].some((back) => {
      const passed = (today - Date.UTC(day.getUTCFullYear() - back, start.month, start.day)) / 86400000;
      return passed >= 0 && passed < dayCount;
    });
    if (isSeason && !localStorage.getItem(packsOffKey)) root.dataset.gift = "";

    const session = JSON.parse(localStorage.getItem(authKey) || "null");
    const user = JSON.parse(localStorage.getItem(`${authKey}-user`) || "null")?.user || (session?.access_token && session.user);
    if (!user) return;

    const { full_name: fullName, name, avatar_url: avatar } = user.user_metadata || {};
    const words = String(fullName || name || user.email || "Discord user").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const initials = words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
    root.dataset.signedIn = "";
    root.style.setProperty("--first-initials", JSON.stringify(avatar ? "" : initials));
    if (avatar) root.style.setProperty("--first-avatar", `url(${JSON.stringify(String(avatar))})`);
  } catch {
    // Without storage the navbar fills in a moment later.
  }
}

export default function FirstPaintScript() {
  const options = {
    authKey: getAuthStorageKey(),
    packsOffKey: PACKS_OFF_KEY,
    start: CALENDAR_START,
    dayCount: CALENDAR_DAY_COUNT,
    dayOffset: DAY_OFFSET_MS,
    pickKey: PACK_PICK_KEY,
    pickMs: PACK_PICK_MS,
  };
  const code = `(${markFirstPaint.toString()})(document.documentElement,${JSON.stringify(options)});window.startSnow=${startSnow.toString()}`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
