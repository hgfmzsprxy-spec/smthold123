import { NextResponse } from "next/server";
import { getCalendarCards, getPackMode, getRequestUser } from "../../../../lib/packs";

export const dynamic = "force-dynamic";

const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The cards the signed-in user opened during the running Christmas calendar, by day. */
export async function GET(request) {
  if (getPackMode() === "off") return reply({ cards: {} });

  try {
    const user = await getRequestUser(request);
    return reply({ cards: await getCalendarCards(user?.id) });
  } catch (error) {
    console.error("[packs] calendar failed:", error.message);
    return reply({ error: "Your cards could not be loaded." }, 502);
  }
}
