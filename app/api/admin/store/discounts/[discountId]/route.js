import { requireAdmin } from "../../../../../../lib/admin-auth";
import { STORE_ORDER_ID, deleteDiscount, isStoreConnected, updateDiscount } from "../../../../../../lib/komerza-admin";
import { assertPermission } from "../../../../../../lib/panel-permissions";
import { answerStoreError } from "../../answer";

export const dynamic = "force-dynamic";

const FIELDS = ["code", "percent", "amount", "maximumUses", "isEnabled", "variantIds", "emails"];

/** The ID of the discount when this admin may change it, else the answer to send. */
async function check(request, params) {
  const auth = await requireAdmin(request);
  if (auth.error) return { answer: auth.error };
  const denied = assertPermission(auth.permissions, "discounts.edit");
  if (denied) return { answer: denied };
  if (!isStoreConnected()) return { answer: Response.json({ error: "Komerza is not connected." }, { status: 503 }) };
  const { discountId } = await params;
  if (!STORE_ORDER_ID.test(discountId)) return { answer: Response.json({ error: "This code does not exist." }, { status: 404 }) };
  return { discountId };
}

/** Takes only the fields that change. */
export async function PUT(request, { params }) {
  const { discountId, answer } = await check(request, params);
  if (answer) return answer;

  try {
    const input = (await request.json().catch(() => ({}))) || {};
    const changes = Object.fromEntries(FIELDS.filter((field) => field in input).map((field) => [field, input[field]]));
    return Response.json({ ok: true, discount: await updateDiscount(discountId, changes) });
  } catch (error) {
    return answerStoreError(error, "Could not save the code in Komerza. Try again in a moment.");
  }
}

export async function DELETE(request, { params }) {
  const { discountId, answer } = await check(request, params);
  if (answer) return answer;

  try {
    await deleteDiscount(discountId);
    return Response.json({ ok: true });
  } catch (error) {
    return answerStoreError(error, "Could not delete the code in Komerza. Try again in a moment.");
  }
}
