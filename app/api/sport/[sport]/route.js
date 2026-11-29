import { sports } from "@/lib/sports/catalog.mjs";
import { getBoard } from "@/lib/sports/feeds.mjs";
export async function GET(request, { params }) {
  const { sport } = await params,
    day = new URL(request.url).searchParams.get("date") || "";
  if (!Object.hasOwn(sports, sport))
    return Response.json({ error: "Unknown sport" }, { status: 404 });
  if (
    day &&
    (sports[sport].type !== "league" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !Number.isFinite(Date.parse(day)) ||
      new Date(day).toISOString().slice(0, 10) !== day)
  )
    return Response.json({ error: "Invalid date" }, { status: 400 });
  try {
    return Response.json(await getBoard(sport, day), {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch {
    return Response.json(
      { error: "Source temporarily unavailable" },
      { status: 503 },
    );
  }
}
