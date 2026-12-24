import { after, NextResponse } from "next/server";
import { closeExpiredPacks, getPackMode, getPackState, getRequestUser, openPack } from "../../../lib/packs";
import { getPackPeriod } from "../../../lib/packs-config";

export const dynamic = "force-dynamic";

const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

function scheduleCleanup() {
  after(() => closeExpiredPacks().catch((error) => console.error("[packs] cleanup failed:", error.message)));
}

/** Are packs on, and which days did this account open? */
export async function GET(request) {
  const mode = getPackMode();
  if (mode === "off") return reply({ enabled: false });

  try {
    const user = await getRequestUser(request);
    const state = await getPackState(user?.id);
    scheduleCleanup();
    return reply({ enabled: true, test: mode === "test", period: getPackPeriod(), ...state });
  } catch (error) {
    console.error("[packs] state failed:", error.message);
    return reply({ error: "Packs could not be loaded." }, 502);
  }
}

/** Opens today's pack. The prize is drawn here, never in the browser. */
export async function POST(request) {
  if (getPackMode() === "off") return reply({ error: "Packs are not available right now." }, 503);

  try {
    const user = await getRequestUser(request);
    if (!user) return reply({ error: "Log in to open a pack." }, 401);

    const { clientSeed, pack: number } = await request.json().catch(() => ({}));
    const pack = await openPack(user, { clientSeed, pack: number });
    scheduleCleanup();
    return reply({ pack });
  } catch (error) {
    console.error("[packs] open failed:", error.message);
    return reply({ error: "The pack could not be opened. Please try again." }, 502);
  }
}
