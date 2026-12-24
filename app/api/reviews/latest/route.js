import { fetchLatestReviews } from "../../../../lib/myvouches";

export const revalidate = 300;

export async function GET() {
  try {
    return Response.json(await fetchLatestReviews());
  } catch {
    return Response.json({ error: "Failed to load reviews." }, { status: 502 });
  }
}
