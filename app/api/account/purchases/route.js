import { NextResponse } from "next/server";
import { arePurchasesConnected, listAccountPurchases } from "../../../../lib/account-purchases";
import { requireSiteUser } from "../../../../lib/loader-binary";

export const dynamic = "force-dynamic";

const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The signed-in user's store orders. `available` is false until the store API key is set. */
export async function GET(request) {
  try {
    const auth = await requireSiteUser(request);
    if (auth.error) return reply({ error: auth.error }, auth.status);
    if (!arePurchasesConnected()) return reply({ available: false, purchases: [] });
    return reply({ available: true, purchases: await listAccountPurchases(auth.user) });
  } catch (error) {
    console.error("[account] purchases failed:", error.message);
    return reply({ error: "Your purchases could not be loaded." }, 502);
  }
}
