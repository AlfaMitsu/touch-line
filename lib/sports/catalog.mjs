export const sports = {
  nba: {
    name: "NBA",
    type: "league",
    path: "basketball/nba",
    source: "ESPN",
    url: "https://www.espn.com/nba/scoreboard",
  },
  nfl: {
    name: "NFL",
    type: "league",
    path: "football/nfl",
    source: "ESPN",
    url: "https://www.espn.com/nfl/scoreboard",
  },
  mlb: {
    name: "MLB",
    type: "league",
    path: "baseball/mlb",
    source: "ESPN",
    url: "https://www.espn.com/mlb/scoreboard",
  },
  f1: {
    name: "Formula 1",
    short: "F1",
    type: "racing",
    source: "Jolpica F1",
    url: "https://www.formula1.com/en/racing/2026",
  },
  boxing: {
    name: "Boxing",
    type: "combat",
    source: "Cageside",
    url: "https://www.cageside.nl/calendar",
  },
  motogp: {
    name: "MotoGP",
    type: "racing",
    source: "MotoGP",
    url: "https://www.motogp.com/en/calendar",
  },
  ...Object.fromEntries(
    [
      ["dota2", "Dota 2", "dota2"],
      ["mlbb", "Mobile Legends: Bang Bang", "mobile-legends"],
      ["lol", "League of Legends", "lol"],
      ["cs2", "Counter-Strike 2", "counterstrike"],
      ["valorant", "VALORANT", "valorant"],
    ].map(([id, name, slug]) => [
      id,
      {
        name,
        type: "esports",
        slug,
        source: "GosuGamers",
        url: "https://www.gosugamers.net/" + slug + "/matches",
      },
    ]),
  ),
};
export const sportGroups = [
  [
    "Sports",
    [
      ["football", "European football"],
      ...Object.entries(sports)
        .filter(([, s]) => s.type !== "esports")
        .map(([id, s]) => [id, s.name]),
    ],
  ],
  [
    "Esports",
    Object.entries(sports)
      .filter(([, s]) => s.type === "esports")
      .map(([id, s]) => [id, s.name]),
  ],
];
