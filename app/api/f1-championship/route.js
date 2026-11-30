import { championship } from "@/lib/sports/f1-results.mjs";
import saved from "@/data/people/f1-results.json";
export async function GET() {
  try {
    return Response.json(await championship(), {
      headers: { "Cache-Control": "public, s-maxage=1800" },
    });
  } catch {
    return Response.json(saved, {
      headers: { "Cache-Control": "public, s-maxage=300" },
    });
  }
}
