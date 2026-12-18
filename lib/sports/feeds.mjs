import { startOfWeek, shiftDay, leagueDay } from "./period.mjs";
import { sports } from "./catalog.mjs";
import { announced } from "./motogp-calendar.mjs";
async function request(url, seconds = 300, asText = false, headers = {}) {
  const r = await fetch(url, {
    headers,
    next: { revalidate: seconds },
    signal: AbortSignal.timeout(6500),
  });
  if (!r.ok) throw Error("Provider returned " + r.status);
  return asText ? r.text() : r.json();
}
function safeUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}
async function league(s, day) {
  const selected = day || leagueDay(new Date());
  const weekly = s.path === "football/nfl";
  const from = weekly ? startOfWeek(selected) : selected;
  const until = weekly ? shiftDay(from, 6) : from;
  const url =
    "https://site.api.espn.com/apis/site/v2/sports/" +
    s.path +
    "/scoreboard?dates=";
  const days = Array.from({ length: weekly ? 7 : 1 }, (_, i) =>
    shiftDay(from, i),
  );
  const [boards, standings] = await Promise.all([
    Promise.all(
      days.map((date) => request(url + date.replaceAll("-", ""), 60)),
    ),
    request(
      "https://site.api.espn.com/apis/v2/sports/" + s.path + "/standings",
      1800,
    ).catch(() => null),
  ]);
  const board = boards[0];
  const unique = [
    ...new Map(boards.flatMap((b) => b.events).map((e) => [e.id, e])).values(),
  ];
  const events = unique
    .filter((e) => {
      const d = leagueDay(e.date);
      return d >= from && d <= until;
    })
    .map((e) => {
      const c = e.competitions[0],
        teams = c.competitors,
        status = e.status.type;
      const scores =
        status.state !== "pre"
          ? teams.map((t) => t.team.abbreviation + " " + t.score).join(" · ")
          : "";
      return {
        id: e.id,
        date: e.date,
        title: e.name,
        participants: teams.map((t) => ({
          name: t.team.displayName,
          image: t.team.logo || t.team.logos?.[0]?.href,
        })),
        context: c.venue?.fullName,
        status: status.state === "pre" ? "Scheduled" : status.shortDetail,
        score: scores,
        url: safeUrl(e.links?.[0]?.href),
      };
    });
  const tables = (standings?.children || [])
    .map((g) => ({
      name: g.name,
      rows: (g.standings?.entries || [])
        .map((e) => {
          const stats = Object.fromEntries(
            e.stats.map((s) => [s.name, s.displayValue]),
          );
          return [
            e.team.displayName,
            stats.wins,
            stats.losses,
            stats.ties ?? "—",
            stats.winPercent ?? "—",
            e.team.logos?.[0]?.href || null,
          ];
        })
        .sort(
          (a, b) =>
            parseFloat(b[4]) - parseFloat(a[4]) || Number(b[1]) - Number(a[1]),
        ),
    }))
    .filter((g) => g.rows.length);
  return {
    events,
    tables,
    warnings: standings ? [] : ["Standings data is temporarily unavailable."],
    from,
    until,
    season: board.leagues?.[0]?.season?.displayName,
  };
}
async function jolpica(year) {
  const d = await request("https://api.jolpi.ca/ergast/f1/" + year + "/", 3600);
  return {
    events: d.MRData.RaceTable.Races.map((r) => ({
      id: r.season + "-" + r.round,
      title: r.raceName,
      date: r.date + (r.time ? "T" + r.time : ""),
      context: r.Circuit.circuitName + " · Round " + r.round,
      url: safeUrl(r.url),
    })),
  };
}
async function f1Season(year) {
  try {
    return await jolpica(year);
  } catch {
    const data = await request(
      "https://raw.githubusercontent.com/sportstimes/f1/master/_db/f1/" +
        year +
        ".json",
      3600,
    );
    return {
      source: "F1 Calendar",
      sourceUrl: "https://f1calendar.com/",
      events: data.races
        .filter((r) => r.sessions?.gp)
        .map((r) => ({
          id: String(r.round),
          date: r.sessions.gp,
          title: r.name + " Grand Prix",
          context: r.location + " · Round " + r.round,
        })),
    };
  }
}
async function f1(year = new Date().getUTCFullYear()) {
  const current = await f1Season(year);
  if (year !== new Date().getUTCFullYear()) return current;
  if (current.events.some((e) => Date.parse(e.date) >= Date.now()))
    return current;
  const next = await f1Season(year + 1).catch(() => null);
  return { ...current, events: [...current.events, ...(next?.events || [])] };
}
async function fights() {
  try {
    return {
      events: parseCalendar(
        await request(
          "https://www.cageside.nl/calendar/boxing.ics",
          3600,
          true,
        ),
      ),
    };
  } catch {
    return {
      source: "FightNews",
      sourceUrl: "https://schedule.fightnews.com/",
      events: parseCalendar(
        await request(
          "https://schedule.fightnews.com/fight-cards.ics",
          3600,
          true,
        ),
      ),
    };
  }
}
async function moto(year = new Date().getUTCFullYear()) {
  const root = "https://api.motogp.pulselive.com/motogp/v1/results/";
  const headers = {
    Accept: "application/json",
    "User-Agent":
      "Mozilla/5.0 (compatible; TouchlineSports/1.0; +https://alfamitsu-touchline.vercel.app)",
    Origin: "https://www.motogp.com",
    Referer: "https://www.motogp.com/",
  };
  const seasons = await request(root + "seasons", 86400, false, headers);
  const season = seasons.find((entry) => Number(entry.year) === Number(year));
  if (!season) throw Error("MotoGP season unavailable");
  const gp = await request(
    root + "events?seasonUuid=" + encodeURIComponent(season.id),
    3600,
    false,
    headers,
  );
  const events = gp
    .filter((e) => !e.test && e.date_end)
    .map((e) => ({
      id: e.id,
      date: e.date_end,
      title: e.sponsored_name || e.name,
      context: e.circuit?.name,
      url: safeUrl(e.event_files?.podiums?.url),
    }));
  const dates = new Set(events.map((e) => e.date));
  if (Number(year) === 2027)
    events.push(...announced.filter((e) => !dates.has(e.date)));
  if (!events.length) throw Error("Empty race calendar");
  return { events, season: String(season.year) };
}
function parseCalendar(text) {
  if (!text.includes("BEGIN:VCALENDAR")) throw Error("Invalid fight calendar");
  return [
    ...text
      .replace(/\r?\n[ \t]/g, "")
      .matchAll(/BEGIN:VEVENT([\s\S]*?)END:VEVENT/g),
  ]
    .map(([, block]) => {
      const fields = {};
      for (const line of block.trim().split(/\r?\n/)) {
        const split = line.indexOf(":");
        if (split < 0) continue;
        fields[line.slice(0, split).split(";")[0]] = line
          .slice(split + 1)
          .replace(/\\([,;\\])/g, "$1");
      }
      const parts = fields.DTSTART?.match(
        /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/,
      );
      if (!parts || !fields.SUMMARY) return null;
      const date =
        parts.slice(1, 4).join("-") +
        (parts[7] ? "T" + parts.slice(4, 7).join(":") + "Z" : "");
      return {
        id: fields.UID,
        date,
        title: fields.SUMMARY,
        context: fields.LOCATION,
        url: safeUrl(fields.URL),
      };
    })
    .filter(Boolean);
}
// Read the public schedule page's embedded match listing, without executing page scripts.
function matchListing(html) {
  for (const chunk of html.matchAll(
    /self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g,
  )) {
    const text = JSON.parse(chunk[1]);
    const marker = /"defaultMatches":\s*\{\s*"matches":\s*/.exec(text);
    if (!marker) continue;
    const start = marker.index + marker[0].length;
    if (text[start] !== "[") continue;
    let depth = 0,
      quoted = false;
    for (let i = start; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === "\\") i++;
        else if (c === '"') quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === "[") depth++;
      else if (c === "]" && !--depth)
        return JSON.parse(text.slice(start, i + 1));
    }
  }
  throw Error("Match listing unavailable");
}
async function esports(s) {
  const [fixtureResult, resultResult] = await Promise.allSettled(
    [s.url, s.url + "/results"].map(async (url) =>
      matchListing(await request(url, 300, true)),
    ),
  );
  const fixtures = fixtureResult.status === "fulfilled" ? fixtureResult.value : [];
  const results = resultResult.status === "fulfilled" ? resultResult.value : [];
  if (!fixtures.length && !results.length)
    throw Error("Tournament schedule unavailable");
  const events = new Map();
  for (const row of [...fixtures, ...results]) {
    if (!row.matchId || !row.startingAt) continue;
    const finished = row.team1Score != null && row.team2Score != null;
    events.set(row.matchId, {
      id: String(row.matchId),
      date: new Date(row.startingAt).toISOString(),
      tournament: row.parentName || "Other matches",
      participants: [
        { name: row.team1Name, image: row.team1Image },
        { name: row.team2Name, image: row.team2Image },
      ],
      title: [row.team1Name || "TBD", row.team2Name || "TBD"].join(" vs "),
      context: [row.parentName, row.roundName].filter(Boolean).join(" · "),
      score: finished ? row.team1Score + " – " + row.team2Score : "",
      status: finished ? "Final" : "Scheduled",
      url:
        row.parentId && row.parentUrlSafeName && row.matchUrlSafeName
          ? "https://www.gosugamers.net/" +
            s.slug +
            "/tournaments/" +
            row.parentId +
            "-" +
            encodeURIComponent(row.parentUrlSafeName) +
            "/matches/" +
            row.matchId +
            "-" +
            encodeURIComponent(row.matchUrlSafeName)
          : s.url,
    });
  }
  return {
    events: [...events.values()],
    warnings:
      fixtureResult.status === "rejected" || resultResult.status === "rejected"
        ? ["Some tournament fixtures or results could not be loaded."]
        : [],
  };
}
function normalizeBoard(board) {
  if (!board || !Array.isArray(board.events))
    throw Error("Invalid schedule response");
  const seen = new Set();
  let invalid = 0;
  let duplicates = 0;
  const events = [];
  for (const event of board.events) {
    const id = event?.id;
    const title = typeof event?.title === "string" ? event.title.trim() : "";
    const date = typeof event?.date === "string" ? event.date : "";
    if (
      (typeof id !== "string" && typeof id !== "number") ||
      !String(id).trim() ||
      !title ||
      !Number.isFinite(Date.parse(date))
    ) {
      invalid++;
      continue;
    }
    const key = String(id);
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    const participants = Array.isArray(event.participants)
      ? event.participants
          .filter((person) => typeof person?.name === "string" && person.name.trim())
          .map((person) => ({
            ...person,
            name: person.name.trim(),
            image: safeUrl(person.image),
          }))
      : [];
    events.push({
      ...event,
      id: key,
      title,
      date,
      context: typeof event.context === "string" ? event.context.trim() : "",
      tournament: typeof event.tournament === "string" ? event.tournament.trim() : "",
      status: typeof event.status === "string" ? event.status.trim() : "",
      score: typeof event.score === "string" ? event.score.trim() : "",
      url: safeUrl(event.url),
      participants,
    });
  }
  if (board.events.length && !events.length)
    throw Error("Schedule contained no valid event records");
  const warnings = Array.isArray(board.warnings)
    ? board.warnings.filter((warning) => typeof warning === "string")
    : [];
  if (invalid) warnings.push(invalid + " invalid event record(s) omitted.");
  if (duplicates) warnings.push(duplicates + " duplicate event record(s) omitted.");
  return {
    ...board,
    events,
    tables: Array.isArray(board.tables)
      ? board.tables.filter((table) => table && typeof table.name === "string" && Array.isArray(table.rows))
      : board.tables,
    warnings,
  };
}

export async function getBoard(id, day = "", seasonYear) {
  const s = sports[id];
  let board;
  if (s.type === "league") board = await league(s, day);
  else if (s.type === "esports") board = await esports(s);
  else if (id === "motogp")
    board = await moto(seasonYear || new Date().getUTCFullYear());
  else if (id === "f1") board = await f1(seasonYear || new Date().getUTCFullYear());
  else board = await fights();
  const normalized = normalizeBoard(board);
  return {
    ...normalized,
    events: normalized.events.sort((a, b) => Date.parse(a.date) - Date.parse(b.date)),
    asOf: new Date().toISOString(),
    source: normalized.source || s.source,
    sourceUrl: normalized.sourceUrl || s.url,
    warnings: normalized.warnings || [],
  };
}
