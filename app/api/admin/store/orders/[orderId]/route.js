import { requireAdmin } from "../../../../../../lib/admin-auth";
import { getStoreOrder, isStoreConnected } from "../../../../../../lib/komerza-admin";
import { assertPermission } from "../../../../../../lib/panel-permissions";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;
  const denied = assertPermission(auth.permissions, "orders.details");
  if (denied) return denied;

  if (!isStoreConnected()) return Response.json({ error: "Komerza is not connected." }, { status: 503 });

  try {
    const { orderId } = await params;
    const order = await getStoreOrder(orderId);
    if (!order) return Response.json({ error: "This order does not exist." }, { status: 404 });
    return Response.json({ ok: true, order });
  } catch (error) {
    console.error("[admin store] order failed:", error.message);
    return Response.json({ error: "Could not load this order from Komerza. Try again in a moment." }, { status: 502 });
  }
}
