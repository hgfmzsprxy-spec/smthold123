import { NextResponse } from "next/server";
import { getGifts, getPackMode, getRequestUser } from "../../../../lib/packs";

export const dynamic = "force-dynamic";

const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The discounts the signed-in user won and can still use, newest first. */
export async function GET(request) {
  if (getPackMode() === "off") return reply({ gifts: [] });

  try {
    const user = await getRequestUser(request);
    return reply({ gifts: await getGifts(user?.id) });
  } catch (error) {
    console.error("[packs] gifts failed:", error.message);
    return reply({ error: "Your gifts could not be loaded." }, 502);
  }
}
