import { requireAdmin } from "../../../../lib/admin-auth";
import { getStoreOverview, isStoreConnected } from "../../../../lib/komerza-admin";
import { assertPermission, hasPermission } from "../../../../lib/panel-permissions";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** The store data this admin may read. The other store tabs need the orders for their figures, but not who bought what. */
function limitToPermissions(overview, permissions) {
  const can = (key) => hasPermission(permissions, key);
  const buyers = new Map();
  const alias = (email) => {
    if (!buyers.has(email)) buyers.set(email, `buyer-${buyers.size + 1}`);
    return buyers.get(email);
  };
  return {
    ...overview,
    orders: overview.orders.map((order, index) => ({
      ...order,
      ...(can("orders.read") ? {} : { id: `order-${index + 1}`, email: order.email ? alias(order.email) : "" }),
      ...(can("orders.read") || can("discounts.read") ? {} : { coupon: null }),
    })),
    customers: can("store.read") ? overview.customers : null,
    traffic: can("store.read") ? overview.traffic : null,
  };
}

export async function GET(request) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;
  if (!["orders.read", "discounts.read"].some((key) => hasPermission(auth.permissions, key))) {
    const denied = assertPermission(auth.permissions, "store.read");
    if (denied) return denied;
  }

  if (!isStoreConnected()) return Response.json({ ok: true, connected: false });

  try {
    const force = new URL(request.url).searchParams.get("refresh") === "1";
    return Response.json({ ok: true, connected: true, ...limitToPermissions(await getStoreOverview({ force }), auth.permissions) });
  } catch (error) {
    console.error("[admin store] overview failed:", error.message);
    return Response.json({ error: "Could not load the store data from Komerza. Try again in a moment." }, { status: 502 });
  }
}
