import { StoreInputError } from "../../../../lib/komerza-admin";

/** A StoreInputError is meant for the admin. Anything else is logged and answered with `fallback`. */
export function answerStoreError(error, fallback) {
  if (error instanceof StoreInputError) return Response.json({ error: error.message }, { status: error.status });
  console.error("[admin store] request failed:", error.message);
  return Response.json({ error: fallback }, { status: 502 });
}
