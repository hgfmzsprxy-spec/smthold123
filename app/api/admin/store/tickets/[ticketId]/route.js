import { requireAdmin } from "../../../../../../lib/admin-auth";
import { STORE_ORDER_ID, closeTicket, getTicket, isStoreConnected, replyToTicket } from "../../../../../../lib/komerza-admin";
import { assertPermission } from "../../../../../../lib/panel-permissions";
import { answerStoreError } from "../../answer";

export const dynamic = "force-dynamic";

/** The ID of the ticket when this admin may read it and has every one of `permissions`, else the answer to send. */
async function check(request, params, ...permissions) {
  const auth = await requireAdmin(request);
  if (auth.error) return { answer: auth.error };
  // Every answer holds the conversation, so reading it is always needed.
  for (const permission of ["tickets.read", ...permissions]) {
    const denied = assertPermission(auth.permissions, permission);
    if (denied) return { answer: denied };
  }
  if (!isStoreConnected()) return { answer: Response.json({ error: "Komerza is not connected." }, { status: 503 }) };
  const { ticketId } = await params;
  if (!STORE_ORDER_ID.test(ticketId)) return { answer: Response.json({ error: "This ticket does not exist." }, { status: 404 }) };
  return { ticketId };
}

export async function GET(request, { params }) {
  const { ticketId, answer } = await check(request, params);
  if (answer) return answer;

  try {
    const ticket = await getTicket(ticketId);
    if (!ticket) return Response.json({ error: "This ticket does not exist." }, { status: 404 });
    return Response.json({ ok: true, ticket });
  } catch (error) {
    return answerStoreError(error, "Could not load this ticket from Komerza. Try again in a moment.");
  }
}

/** Answers the customer. */
export async function POST(request, { params }) {
  const { ticketId, answer } = await check(request, params, "tickets.reply");
  if (answer) return answer;

  try {
    const input = await request.json().catch(() => null);
    return Response.json({ ok: true, ticket: await replyToTicket(ticketId, input?.message) });
  } catch (error) {
    return answerStoreError(error, "Komerza did not confirm the answer. Check the conversation before you send it again.");
  }
}

/** Closes the ticket. Komerza has no way to open it again from the store's side. */
export async function DELETE(request, { params }) {
  const { ticketId, answer } = await check(request, params, "tickets.close");
  if (answer) return answer;

  try {
    return Response.json({ ok: true, ticket: await closeTicket(ticketId) });
  } catch (error) {
    return answerStoreError(error, "Could not close the ticket in Komerza. Try again in a moment.");
  }
}
