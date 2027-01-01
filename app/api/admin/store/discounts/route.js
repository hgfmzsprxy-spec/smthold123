import { requireAdmin } from "../../../../../lib/admin-auth";
import { createDiscount, getDiscounts, isStoreConnected } from "../../../../../lib/komerza-admin";
import { assertPermission } from "../../../../../lib/panel-permissions";
import { answerStoreError } from "../answer";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;
  const denied = assertPermission(auth.permissions, "discounts.read");
  if (denied) return denied;
  if (!isStoreConnected()) return Response.json({ error: "Komerza is not connected." }, { status: 503 });

  try {
    return Response.json({ ok: true, ...(await getDiscounts()) });
  } catch (error) {
    return answerStoreError(error, "Could not load the discounts from Komerza. Try again in a moment.");
  }
}

export async function POST(request) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;
  const denied = assertPermission(auth.permissions, "discounts.edit");
  if (denied) return denied;
  if (!isStoreConnected()) return Response.json({ error: "Komerza is not connected." }, { status: 503 });

  try {
    const input = await request.json().catch(() => ({}));
    return Response.json({ ok: true, discount: await createDiscount(input || {}) });
  } catch (error) {
    return answerStoreError(error, "Could not create the code in Komerza. Reload the list before you try again.");
  }
}
