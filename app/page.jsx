import Touchline from "@/components/touchline";
import { leagues } from "@/lib/football";
import { readFile } from "node:fs/promises";
import path from "node:path";
export default async function Page() {
  const directories = Object.fromEntries(
    await Promise.all(
      leagues.map(async ([id]) => [
        id,
        JSON.parse(
          await readFile(
            path.join(process.cwd(), "public/data", id + "-players.json"),
            "utf8",
          ),
        ),
      ]),
    ),
  );
  return <Touchline directories={directories} />;
}
