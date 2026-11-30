async function load(path) {
  const r = await fetch(
    "https://api.jolpi.ca/ergast/f1/" +
      new Date().getUTCFullYear() +
      "/" +
      path,
    { next: { revalidate: 1800 }, signal: AbortSignal.timeout(9000) },
  );
  if (!r.ok) throw Error("Formula 1 feed unavailable");
  return (await r.json()).MRData;
}
const list = (d) => d.StandingsTable.StandingsLists[0];
const name = (d) => d.givenName + " " + d.familyName;
export async function championship() {
  const [drivers, teams, first] = await Promise.all([
    load("driverstandings/"),
    load("constructorstandings/"),
    load("results/?limit=100"),
  ]);
  const races = new Map();
  const pages = [first];
  for (let offset = 100; offset < Number(first.total); offset += 100)
    pages.push(await load("results/?limit=100&offset=" + offset));
  for (const page of pages)
    for (const r of page.RaceTable.Races) {
      if (!races.has(r.round))
        races.set(r.round, {
          round: r.round,
          date: r.date,
          title: r.raceName,
          rows: [],
        });
      for (const x of r.Results)
        races
          .get(r.round)
          .rows.push([
            x.position,
            name(x.Driver),
            x.Constructor.name,
            x.Time?.time || x.status,
            x.points,
          ]);
    }
  return {
    season: drivers.StandingsTable.season,
    round: list(drivers)?.round,
    asOf: new Date().toISOString(),
    drivers: (list(drivers)?.DriverStandings || []).map((x) => [
      x.position,
      name(x.Driver),
      x.Constructors.map((c) => c.name).join(", "),
      x.wins,
      x.points,
    ]),
    constructors: (list(teams)?.ConstructorStandings || []).map((x) => [
      x.position,
      x.Constructor.name,
      x.wins,
      x.points,
    ]),
    results: [...races.values()].reverse(),
  };
}
