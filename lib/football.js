const leagues = [
  ["eng.1", "Premier League", "England"],
  ["esp.1", "La Liga", "Spain"],
  ["ger.1", "Bundesliga", "Germany"],
  ["ita.1", "Serie A", "Italy"],
  ["fra.1", "Ligue 1", "France"],
];
const views = {
  matches: "Match centre",
  standings: "Standings",
  players: "Players",
  transfers: "Transfer market",
  saved: "Watchlist",
};
const descriptions = {
  matches:
    "Fixtures, live scores and results across Europe’s top five leagues.",
  standings: "League positions, goal differences and points for every club.",
  players: "Explore club squads and player profiles across the five leagues.",
  transfers: "Explore completed moves, loan deals and reported fees.",
  saved: "Follow the matches you have starred.",
};
const icons = {
  matches: "M3 5h18v14H3z M12 5v14 M3 9h3v6H3 M21 9h-3v6h3",
  standings: "M3 19h18 M5 16V9h3v7 M11 16V4h3v12 M17 16v-5h3v5",
  players:
    "M15 18v-2c0-4-12-4-12 0v2 M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M16 5c4 0 4 6 0 6 M17 13c3 0 4 2 4 5",
  transfers: "M3 7h17l-4-4 M21 17H4l4 4 M20 7l-4 4 M4 17l4-4",
  saved:
    "m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
};

const snap = "2026-11-29",
  stamp = "29 Nov 2026",
  today = () => new Date().toISOString().slice(0, 10),
  fmt = (d, opt) =>
    new Date(d).toLocaleDateString("en-GB", { ...opt, timeZone: "UTC" }),
  at = (d) =>
    new Date(d).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });

const api = "https://site.api.espn.com/apis/site/v2/sports/soccer/";

function entries(d) {
  return d?.children?.flatMap((c) => c.standings?.entries || []) || [];
}

function prep(e, k, label) {
  const c = e.competitions?.[0],
    h = c?.competitors.find((t) => t.homeAway === "home"),
    a = c?.competitors.find((t) => t.homeAway === "away");
  if (!h || !a) return null;
  return {
    id: e.id,
    k,
    date: e.date,
    home: h.team.shortDisplayName,
    away: a.team.shortDisplayName,
    hid: h.id,
    aid: a.id,
    hs: h.score,
    as: a.score,
    state: e.status.type.state,
    detail: e.status.type.shortDetail,
    venue: c.venue?.fullName,
    label,
  };
}

function moves(s, k) {
  if (!s) return [];
  let clubs = new Set((s[L(k)?.[1]] || []).map((x) => x.team_name));
  return (s.transfers || [])
    .map((x) => ({
      name: x["Player name"],
      from: x["What was the previous club?"],
      to: x["What is the new club?"],
      date: x["On what date was the transfer announced?"],
      fee: x.Price,
      type: (x["Transfer type"] || "").trim(),
    }))
    .filter((x) => k === "all" || clubs.has(x.from) || clubs.has(x.to))
    .sort((a, b) =>
      b.date
        ?.split("-")
        .reverse()
        .join("")
        .localeCompare(a.date?.split("-").reverse().join("")),
    );
}
function fee(x) {
  return x.fee
    ? "£" +
        (Number(String(x.fee).replaceAll(",", "")) / 1e6).toLocaleString(
          "en-GB",
          { maximumFractionDigits: 3 },
        ) +
        "m"
    : x.type;
}

const L = (k) => leagues.find((row) => row[0] === k);
export {
  leagues,
  views,
  descriptions,
  icons,
  stamp,
  today,
  fmt,
  at,
  api,
  entries,
  prep,
  moves,
  fee,
};
