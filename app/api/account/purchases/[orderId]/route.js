import { NextResponse } from "next/server";
import { arePurchasesConnected, getAccountPurchase, removeAccountPurchase } from "../../../../../lib/account-purchases";
import { requireSiteUser } from "../../../../../lib/loader-binary";

export const dynamic = "force-dynamic";

const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** One order of the signed-in user, with the delivered product. Someone else's order looks like a missing one. */
export async function GET(request, { params }) {
  try {
    const auth = await requireSiteUser(request);
    if (auth.error) return reply({ error: auth.error }, auth.status);

    const { orderId } = await params;
    const purchase = arePurchasesConnected() ? await getAccountPurchase(auth.user, orderId) : null;
    return purchase ? reply({ purchase }) : reply({ error: "This order could not be found." }, 404);
  } catch (error) {
    console.error("[account] purchase failed:", error.message);
    return reply({ error: "This order could not be loaded." }, 502);
  }
}

/** Removes an expired order from the user's list. Orders that are open or paid stay. */
export async function DELETE(request, { params }) {
  try {
    const auth = await requireSiteUser(request);
    if (auth.error) return reply({ error: auth.error }, auth.status);

    const { orderId } = await params;
    const isRemoved = arePurchasesConnected() && (await removeAccountPurchase(auth.user, orderId));
    return isRemoved ? reply({ ok: true }) : reply({ error: "Only expired orders can be removed." }, 409);
  } catch (error) {
    console.error("[account] removing a purchase failed:", error.message);
    return reply({ error: "This order could not be removed. Please try again." }, 502);
  }
}
