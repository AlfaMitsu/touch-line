async function load(path, season) {
  const r = await fetch(
    "https://api.jolpi.ca/ergast/f1/" +
      season +
      "/" +
      path,
    {
      headers: {
        Accept: "application/json",
        "User-Agent":
          "Mozilla/5.0 (compatible; TouchlineSports/1.0; +https://alfamitsu-touchline.vercel.app)",
      },
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(25000),
    },
  );
  if (!r.ok) throw Error("F1 feed " + path + " returned HTTP " + r.status);
  return (await r.json()).MRData;
}
const list = (d) => d.StandingsTable.StandingsLists[0];
const name = (d) => d.givenName + " " + d.familyName;
export async function championship(season = new Date().getUTCFullYear()) {
  const year = Number(season);
  const [drivers, teams, first] = await Promise.all([
    load("driverstandings/", year),
    load("constructorstandings/", year),
    load("results/?limit=100", year),
  ]);
  const offsets = [];
  for (let offset = 100; offset < Number(first.total); offset += 100)
    offsets.push(offset);
  const pages = [
    first,
    ...(await Promise.all(
      offsets.map((offset) => load("results/?limit=100&offset=" + offset, year)),
    )),
  ];
  const races = new Map();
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
