import { notFound } from "next/navigation";
import { readFile } from "node:fs/promises";
import { sports } from "@/lib/sports/catalog.mjs";
import SportsDesk from "@/components/sports-desk";
export const dynamicParams = false;
export const generateStaticParams = () =>
  Object.keys(sports).map((sport) => ({ sport }));
export async function generateMetadata({ params }) {
  const { sport } = await params;
  return { title: (sports[sport]?.name || "Sports") + " · Touchline" };
}
export default async function SportPage({ params }) {
  const { sport } = await params;
  if (!Object.hasOwn(sports, sport)) notFound();
  const snapshot = JSON.parse(
    await readFile(process.cwd() + "/data/sports/" + sport + ".json", "utf8"),
  );
  return <SportsDesk key={sport} id={sport} snapshot={snapshot} />;
}
