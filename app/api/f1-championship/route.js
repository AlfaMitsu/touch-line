import { championship } from "@/lib/sports/f1-results.mjs";
import saved from "@/data/people/f1-results.json";

export const maxDuration = 30;

export async function GET(request) {
  const seasonText = new URL(request.url).searchParams.get("season") || "";
  const season = seasonText ? Number(seasonText) : new Date().getUTCFullYear();
  const currentYear = new Date().getUTCFullYear();
  if (
    (seasonText && !/^\d{4}$/.test(seasonText)) ||
    season < 1950 ||
    season > currentYear + 1
  )
    return Response.json({ error: "Invalid F1 season" }, { status: 400 });

  try {
    return Response.json(await championship(season), {
      headers: { "Cache-Control": "public, s-maxage=1800" },
    });
  } catch (error) {
    console.error("F1 season archive fetch failed:", error);
    if (season === currentYear) {
      return Response.json(saved, {
        headers: { "Cache-Control": "public, s-maxage=300" },
      });
    }
    return Response.json(
      { error: "Season data temporarily unavailable", detail: error instanceof Error ? error.message : String(error) },
      { status: 503 },
    );
  }
}
