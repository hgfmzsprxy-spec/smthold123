import { requireAdmin } from "../../../../../lib/admin-auth";
import { getTickets, isStoreConnected } from "../../../../../lib/komerza-admin";
import { assertPermission } from "../../../../../lib/panel-permissions";
import { answerStoreError } from "../answer";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const auth = await requireAdmin(request);
  if (auth.error) return auth.error;
  const denied = assertPermission(auth.permissions, "tickets.read");
  if (denied) return denied;
  if (!isStoreConnected()) return Response.json({ error: "Komerza is not connected." }, { status: 503 });

  try {
    return Response.json({ ok: true, tickets: await getTickets() });
  } catch (error) {
    return answerStoreError(error, "Could not load the tickets from Komerza. Try again in a moment.");
  }
}
