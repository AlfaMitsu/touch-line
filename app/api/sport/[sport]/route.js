import { sports } from "@/lib/sports/catalog.mjs";
import { getBoard } from "@/lib/sports/feeds.mjs";

export async function GET(request, { params }) {
  const { sport } = await params;
  const query = new URL(request.url).searchParams;
  const day = query.get("date") || "";
  const yearText = query.get("year") || "";
  const year = yearText ? Number(yearText) : undefined;
  const maxYear = new Date().getUTCFullYear() + 1;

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
  if (
    yearText &&
    (sport !== "f1" ||
      !/^\d{4}$/.test(yearText) ||
      year < 1950 ||
      year > maxYear)
  )
    return Response.json({ error: "Invalid F1 season" }, { status: 400 });

  try {
    return Response.json(await getBoard(sport, day, year), {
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
