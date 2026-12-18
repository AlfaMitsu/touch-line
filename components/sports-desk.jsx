"use client";
import { useState, useEffect } from "react";
import { WorkspaceNav } from "./workspace-nav";
import { Picture, Classification } from "./sport-classifications";
import { leagueDay, shiftDay, startOfWeek } from "@/lib/sports/period.mjs";
import { tournaments } from "@/lib/sports/tournaments.mjs";
import Link from "next/link";
import { sports } from "@/lib/sports/catalog.mjs";
import { Icon } from "./football";
import { SportRail } from "./sport-rail";
import { SportPicker } from "./sport-picker";
import { Button } from "./ui/button";
import { CalendarLink } from "./calendar-link";
const formatDate = (value, opts) =>
  new Intl.DateTimeFormat(undefined, opts).format(
    new Date(value),
  );
const dates = { day: "numeric", month: "short", year: "numeric" };
const defaultSeasonYear = (id) => {
  const year = new Date().getUTCFullYear();
  return id === "motogp" && new Date().getUTCMonth() >= 9 ? year + 1 : year;
};
const freshnessLimit = (id) =>
  ["nba", "nfl", "mlb", "dota2", "mlbb", "lol", "cs2", "valorant"].includes(id)
    ? 15 * 60_000
    : id === "boxing"
      ? 24 * 60 * 60_000
      : 6 * 60 * 60_000;
function ageLabel(value) {
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(value)) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.floor(hours / 24)} days ago`;
}
function Calendar({
  sportId,
  events,
  calendar,
  filter,
  source,
  photos,
  boxing,
  toggle,
  saved,
}) {
  const today = new Date().toISOString().slice(0, 10);
  const past = (e) => e.status === "Final" || e.date.slice(0, 10) < today;
  const visible = events.filter(
    (e) => filter === "all" || (filter === "past" ? past(e) : !past(e)),
  );
  if (filter === "past") visible.reverse();
  else if (filter === "all" && calendar)
    visible.sort(
      (a, b) =>
        Number(past(a)) - Number(past(b)) ||
        (past(a) ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)),
    );
  if (!visible.length)
    return (
      <p className="empty">
        No{" "}
        {filter === "upcoming" ? "upcoming " : filter === "past" ? "past " : ""}
        events listed by {source} for this selection.
      </p>
    );
  return (
    <ul className="event-list">
      {visible.map((e) => {
        const detailHref =
          "/event/" + sportId + "/" + encodeURIComponent(e.id) +
          "?date=" + encodeURIComponent(e.date.slice(0, 10));
        const names = boxing
          ? e.title
              .split(/\s+vs\.?\s+/i)
              .map((n) => n.replace(/\s+(?:II|III)$/, "").trim())
          : [];
        const pair =
          e.participants?.length === 2
            ? e.participants
            : names.length === 2
              ? names.map((name) => ({
                  name,
                  image:
                    photos[name] ||
                    "/api/boxer-photo?name=" + encodeURIComponent(name),
                }))
              : null;
        const score =
          e.score?.replace(/^.*? (\d+) · .*? (\d+)$/, "$1 – $2") || "vs";
        return (
          <li
            key={e.id}
            className={"match fixture-row " + (pair ? "" : "race-row")}
          >
            <time className="time" dateTime={e.date}>
              {formatDate(e.date, dates)}
              {e.date.includes("T") && (
                <small>
                  {formatDate(e.date, { hour: "2-digit", minute: "2-digit" })}
                </small>
              )}
            </time>
            {pair ? (
              <>
                <span className="team home">
                  <Link href={"/profile?sport="+sportId+"&name="+encodeURIComponent(pair[0].name)}>{pair[0].name}</Link>
                  <Picture
                    name={pair[0].name}
                    src={pair[0].image}
                    large={boxing}
                  />
                </span>
                <Link className="score" href={detailHref} aria-label={e.title + " · " + score}>{score}</Link>
                <span className="team">
                  <Picture
                    name={pair[1].name}
                    src={pair[1].image}
                    large={boxing}
                  />
                  <Link href={"/profile?sport="+sportId+"&name="+encodeURIComponent(pair[1].name)}>{pair[1].name}</Link>
                </span>
              </>
            ) : (
              <strong>
                <Link href={detailHref}>{e.title}</Link>
              </strong>
            )}
            <button
              className={"star " + (saved[e.id] ? "on" : "")}
              aria-pressed={!!saved[e.id]}
              aria-label={
                (saved[e.id] ? "Remove from" : "Add to") +
                " watchlist: " +
                e.title
              }
              onClick={() => toggle(e)}
            >
              {saved[e.id] ? "★" : "☆"}
            </button>
            {(e.status || e.context) && (
              <small className="fixture-note">
                {[e.status, e.context].filter(Boolean).join(" · ")}
              </small>
            )}
          </li>
        );
      })}
    </ul>
  );
}
export default function SportsDesk({
  id,
  snapshot,
  images = {},
  championship = null,
}) {
  const sport = sports[id],
    isLeague = sport.type === "league",
    racing = sport.type === "racing";
  const weekly = id === "nfl",
    esport = sport.type === "esports";
  const [seasonYear, setSeasonYear] = useState(() => defaultSeasonYear(id));
  const [day, setDay] = useState(
      isLeague ? snapshot.from || leagueDay(snapshot.asOf) : "",
    ),
    [remote, setRemote] = useState(null),
    [section, setSection] = useState("schedule"),
    [filter, setFilter] = useState("all"),
    [feedRefresh, setFeedRefresh] = useState(0);
  const [tournament, setTournament] = useState(""),
    [search, setSearch] = useState(""),
    [saved, setSaved] = useState({}),
    [champ, setChamp] = useState(championship);
  useEffect(() => {
    if (isLeague) {
      const today = leagueDay(new Date());
      setDay(weekly ? startOfWeek(today) : today);
    }
    if (id === "f1" || id === "motogp") setSeasonYear(defaultSeasonYear(id));
    try {
      setSaved(
        JSON.parse(localStorage.getItem("touchline-sport-" + id) || "{}"),
      );
    } catch {}
    const sync = () => setSection(location.hash.slice(1) || "schedule");
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [id, isLeague, weekly]);
  useEffect(() => {
    if (id !== "f1") return;
    let active = true;
    setChamp(null);
    fetch("/api/f1-championship?season=" + seasonYear)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active) setChamp(d?.season ? d : null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [id, seasonYear]);
  function navigate(key) {
    history.replaceState(null, "", "#" + key);
    setSection(key);
  }
  function toggle(e) {
    const next = { ...saved };
    if (next[e.id]) delete next[e.id];
    else next[e.id] = e;
    setSaved(next);
    try {
      localStorage.setItem("touchline-sport-" + id, JSON.stringify(next));
    } catch {}
  }
  useEffect(() => {
    let active = true,
      controller;
    const refresh = async () => {
      if (document.hidden) return;
      controller?.abort();
      controller = new AbortController();
      try {
        const params = new URLSearchParams();
        if (day) params.set("date", day);
        if (id === "f1" || id === "motogp") params.set("year", String(seasonYear));
        const query = params.size ? "?" + params.toString() : "";
        const r = await fetch("/api/sport/" + id + query, {
          signal: controller.signal,
        });
        if (!r.ok) throw Error();
        const board = await r.json();
        if (active) setRemote({ day, year: seasonYear, board });
      } catch (e) {
        if (active && e.name !== "AbortError")
          setRemote((old) => ({
            day,
            year: seasonYear,
            board: old?.day === day && (!(id === "f1" || id === "motogp") || old?.year === seasonYear) ? old.board : null,
            failed: true,
          }));
      }
    };
    refresh();
    const timer = setInterval(refresh, isLeague ? 60000 : 300000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      controller?.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [id, day, isLeague, feedRefresh, seasonYear]);
  const current =
    remote?.day === day &&
    (!(id === "f1" || id === "motogp") || remote?.year === seasonYear)
      ? remote
      : null;
  const snapshotMatchesSeason =
    id === "f1"
      ? seasonYear === new Date().getUTCFullYear()
      : id === "motogp"
        ? Number(snapshot?.season) === seasonYear
        : true;
  const board =
    current?.board ||
    ((!day || snapshot.from === day) && snapshotMatchesSeason ? snapshot : null);
  const lastUpdated = board?.asOf;
  const isDelayed =
    lastUpdated && Date.now() - Date.parse(lastUpdated) > freshnessLimit(id);
  const feedStatus = current?.failed
    ? "unavailable"
    : isDelayed
      ? "delayed"
      : current?.board
        ? "available"
        : "saved";
  const tabs = [
    [
      "schedule",
      id === "f1"
        ? seasonYear === new Date().getUTCFullYear()
          ? "Next Grand Prix"
          : seasonYear + " Grand Prix"
        : weekly
          ? "Weekly matches"
          : isLeague
            ? "Daily matches"
            : esport
              ? "Tournament matches"
              : racing
                ? "Race calendar"
                : "Fight calendar",
      "matches",
    ],
    ...(isLeague ? [["standings", "Standings", "standings"]] : []),
    ...(id === "f1"
      ? [
          ["drivers", "Driver standings", "players"],
          ["constructors", "Constructor standings", "standings"],
          ["results", "Race results", "matches"],
          ["calendar", "Race calendar", "grid"],
        ]
      : []),
    ...(id === "motogp" ? [["riders", "Riders", "players"]] : []),
    ["saved", "Watchlist", "saved"],
  ];
  const tab = tabs.find((t) => t[0] === section) || tabs[0];
  const tables = board?.tables?.length ? board.tables : snapshot.tables || [];
  const [conference, setConference] = useState("");
  const selectedTable = tables.find((g) => g.name === conference);
  const teamNames = new Set(selectedTable?.rows.map((row) => row[0]));
  const allEvents = board?.events || [];
  const sorted =
    section === "saved"
      ? Object.values(saved)
      : selectedTable
        ? allEvents.filter((e) =>
            e.participants?.some((p) => teamNames.has(p.name)),
          )
        : allEvents;
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const searched = sorted.filter((e) => {
    if (!normalizedSearch) return true;
    const haystack = [
      e.title,
      e.context,
      e.tournament,
      e.status,
      e.date,
      ...(e.participants || []).map((participant) => participant.name),
    ].filter(Boolean).join(" ").toLocaleLowerCase();
    return haystack.includes(normalizedSearch);
  });
  const groups = [
    ...new Set(
      searched.map(
        (e) => e.tournament || e.context?.split(" · ")[0] || "Other matches",
      ),
    ),
  ];
  const calendarProps = {
    sportId: id,
    calendar: racing,
    filter: section === "saved" ? "all" : filter,
    photos: images.boxing || {},
    boxing: id === "boxing",
    saved,
    toggle,
    source: board?.source || sport.source,
  };
  const currentSeason = seasonYear === defaultSeasonYear(id);
  const nextRace = searched.find((e) => new Date(e.date).getTime() >= Date.now());
  const event = tournaments[id];
  const options = isLeague
    ? [["", "All conferences"], ...tables.map((t) => [t.name, t.name])]
    : esport
      ? [["", "All tournaments"], ...groups.map((g) => [g, g])]
      : id === "f1"
        ? tabs.filter((t) => t[0] !== "saved")
        : [
            ["all", "All events"],
            ["upcoming", "Upcoming"],
            ["past", "Past events"],
          ];
  const active = isLeague
    ? conference
    : esport
      ? tournament
      : id === "f1"
        ? section
        : filter;
  function select(key) {
    if (id === "f1") return navigate(key);
    if (isLeague) setConference(key);
    else if (esport) setTournament(key);
    else setFilter(key);
    if (!(isLeague && section === "standings")) navigate("schedule");
  }
  const centre = racing
    ? "Race centre"
    : id === "boxing"
      ? "Fight centre"
      : "Match centre";
  const title = tab[0] === "schedule" ? centre : tab[1];
  const photo = esport && !["dota2", "lol"].includes(id) ? "esports" : id;
  const description =
    tab[0] === "schedule"
      ? isLeague
        ? (weekly ? "Weekly" : "Daily") +
          " fixtures, scores and standings from the " +
          sport.name +
          "."
        : esport
          ? sport.name + " fixtures and results, grouped by tournament."
          : id === "f1"
            ? currentSeason
              ? "The next Grand Prix, championship standings and race results."
              : "The " + seasonYear + " Grand Prix calendar, standings and race results."
            : id === "boxing"
              ? "Fight cards, boxers and venues."
              : id === "motogp"
                ? seasonYear + " Grand Prix calendar, circuits and riders."
                : "Grand Prix weekends, circuits and riders."
      : sport.name + " · " + tab[1];
  return (
    <>
      <aside>
        <Link className="brand" href="/">
          <b className="mark">≋</b> TOUCHLINE<span>.</span>
        </Link>
        <SportPicker value={id} />
        <WorkspaceNav
          active={tab[0]}
          items={tabs.map((t) =>
            t[0] === "schedule" ? [t[0], centre, t[2]] : t,
          )}
          onSelect={navigate}
        />
        <div className="railLabel">
          {isLeague
            ? "Conferences"
            : esport
              ? "Tournaments"
              : racing
                ? "Race calendar"
                : "Fight calendar"}
        </div>
        <div id="sideLeagues" className="sport-options">
          {options.slice(1).map(([key, name]) => (
            <button
              key={key}
              className={"navitem " + (active === key ? "active" : "")}
              onClick={() => select(key)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="sideFoot">
          <i /> {sport.name}
        </div>
      </aside>
      <main>
        <header>
          <span className="crumb">
            Workspace <b>/</b> <strong>{title}</strong>
          </span>
          <span className="season">
            <i />
            {sport.short || sport.name} ·{" "}
            {id === "f1" || id === "motogp" ? seasonYear : (board?.asOf || snapshot.asOf).slice(0, 4)}
          </span>
        </header>
        <section
          className="hero sport-hero"
          style={{ "--sport-photo": "url(/sports-banners/" + photo + ".webp)" }}
        >
          <div>
            <div className="eyebrow">
              <span />
              {sport.name} intelligence
            </div>
            <h1>{title}</h1>
            <div className="subtitle">{description}</div>
          </div>
        </section>
        <div className="leaguebar" aria-label="Competition filters">
          {options.map(([key, name], i) => (
            <Button
              variant="ghost"
              key={key}
              aria-pressed={key === active}
              className={"pill " + (key === active ? "sel" : "")}
              onClick={() => select(key)}
            >
              <Icon id={i === 0 ? "grid" : "matches"} />
              {name}
            </Button>
          ))}
        </div>
        {(id === "f1" || id === "motogp") && (
          <div className="f1-season-bar">
            <label htmlFor={id + "-season-select"}>
              {id === "f1" ? "F1 season" : "MotoGP season"}
            </label>
            <select
              id={id + "-season-select"}
              value={seasonYear}
              onChange={(e) => setSeasonYear(Number(e.target.value))}
            >
              {Array.from(
                {
                  length:
                    new Date().getUTCFullYear() +
                    2 -
                    (id === "motogp" ? 1949 : 1950),
                },
                (_, index) =>
                  new Date().getUTCFullYear() +
                  1 -
                  index,
              ).map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            <small>
              {id === "f1"
                ? "Calendar, standings and results follow the selected season."
                : "View the Grand Prix calendar for the selected season."}
            </small>
          </div>
        )}
        <div className="layout sport-layout">
          <section className="box">
            <div className="bar resp">
              <div>
                <h2>
                  {section === "schedule" && isLeague
                    ? "Match schedule"
                    : tab[1]}
                </h2>
                {section === "schedule" && isLeague && (
                  <small className="soft">
                    {formatDate(day, dates)}
                    {weekly
                      ? " – " + formatDate(shiftDay(day, 6), dates)
                      : ""}{" "}
                    · Local time
                  </small>
                )}
              </div>
              {section === "schedule" && isLeague && (
                <input
                  className="date"
                  aria-label="Game date"
                  type="date"
                  value={day}
                  onChange={(e) =>
                    e.target.value &&
                    setDay(
                      weekly ? startOfWeek(e.target.value) : e.target.value,
                    )
                  }
                />
              )}
              <button className="refresh-feed" onClick={() => setFeedRefresh(value => value + 1)}>↻ Refresh</button>
            </div>
            {["schedule", "saved"].includes(section) && (
              <div className="schedule-discovery">
                <label htmlFor="schedule-search">Search events</label>
                <div className="schedule-search-control">
                  <input
                    id="schedule-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Team, player, tournament, venue…"
                    autoComplete="off"
                  />
                  {search && (
                    <button type="button" onClick={() => setSearch("")} aria-label="Clear event search">Clear</button>
                  )}
                </div>
                <small aria-live="polite">{search ? searched.length + " matching events" : sorted.length + " events"}</small>
              </div>
            )}
            {section === "schedule" && isLeague && (
              <div className="days">
                {[-3, -2, -1, 0, 1, 2, 3].map((i) => {
                  const d = shiftDay(day, i * (weekly ? 7 : 1));
                  return (
                    <button
                      key={d}
                      className={"day " + (!i ? "sel" : "")}
                      aria-label={formatDate(d, dates)}
                      aria-pressed={!i}
                      onClick={() => setDay(d)}
                    >
                      {weekly
                        ? formatDate(d, { month: "short" })
                        : formatDate(d, { weekday: "short" })}
                      <strong>{Number(d.slice(-2))}</strong>
                    </button>
                  );
                })}
              </div>
            )}
            {section === "schedule" && !esport && (
              <div className="competition">
                <Icon id="matches" />
                {selectedTable?.name || sport.name}
              </div>
            )}
            {["drivers", "constructors", "results"].includes(section) &&
            id === "f1" ? (
              <Classification section={section} champ={champ} images={images} />
            ) : section === "riders" && id === "motogp" ? (
              <div className="playerGrid">
                {images.riders.map((r) => (
                  <div key={r.name + "-" + r.team} className="player">
                    <Picture large src={r.img} name={r.name} />
                    <span>
                      <strong>{r.name}</strong>
                      <small className="team">
                        <Picture src={r.logo} name={r.team} />
                        {r.team}
                      </small>
                    </span>
                  </div>
                ))}
              </div>
            ) : section === "standings" ? (
              tables.length ? (
                (selectedTable ? [selectedTable] : tables).map((group) => (
                  <div key={group.name}>
                    <div className="competition">{group.name}</div>
                    <div className="tablewrap">
                      <table>
                        <thead>
                          <tr>
                            {["Team", "W", "L", "T", "Win %"].map((x) => (
                              <th key={x}>{x}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {group.rows.map((row) => (
                            <tr key={row[0]}>
                              {row.slice(0, 5).map((v, i) => (
                                <td key={i}>
                                  {i === 0 ? (
                                    <span className="team">
                                      <Picture src={row[5]} name={v} />
                                      <Link href={"/profile?sport="+id+"&name="+encodeURIComponent(v)}>{v}</Link>
                                    </span>
                                  ) : (
                                    (v ?? "—")
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              ) : (
                <p className="empty">Standings unavailable.</p>
              )
            ) : board || section === "saved" ? (
              esport && section === "schedule" && groups.length ? (
                groups
                  .filter((g) => !tournament || g === tournament)
                  .map((g) => (
                    <div key={g}>
                      <div className="competition">{g}</div>
                      <Calendar
                        {...calendarProps}
                        events={searched.filter(
                          (e) =>
                            (e.tournament ||
                              e.context?.split(" · ")[0] ||
                              "Other matches") === g,
                        )}
                      />
                    </div>
                  ))
              ) : section === "schedule" && id === "f1" && currentSeason && !nextRace ? (
                <p className="empty">
                  No upcoming Grand Prix has been announced in this calendar.
                </p>
              ) : (
                <Calendar
                  {...calendarProps}
                  events={
                    id === "f1" && section === "schedule" && currentSeason
                      ? (nextRace ? [nextRace] : [])
                      : searched
                  }
                />
              )
            ) : (
              <p className="empty">
                {current?.failed
                  ? "The schedule feed is unavailable for this date."
                  : "Loading schedule…"}
              </p>
            )}
            {!(
              id === "f1" &&
              ["drivers", "constructors", "results"].includes(section)
            ) && (
              <div className="sports-source">
                <a
                  href={board?.sourceUrl || sport.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {board?.source || sport.source} ↗
                </a>
                <span className="feed-status-copy">
                  <b className={`feed-status ${feedStatus}`}>
                    {feedStatus === "available"
                      ? "Feed available"
                      : feedStatus === "delayed"
                        ? "Data may be delayed"
                        : feedStatus === "unavailable"
                          ? "Feed unavailable · showing saved data"
                          : "Showing saved data"}
                  </b>
                  {lastUpdated && (
                    <span>
                      Last refreshed {ageLabel(lastUpdated)} · {formatDate(lastUpdated, { ...dates, hour: "2-digit", minute: "2-digit" })}
                    </span>
                  )}
                  {(current?.board?.warnings || []).map((warning) => (
                    <span className="feed-warning" key={warning}>{warning}</span>
                  ))}
                </span>
              </div>
            )}
          </section>
          <SportRail
            id={id}
            tables={tables}
            events={sorted}
            champ={champ}
            images={images}
            featured={event}
            saved={saved}
            navigate={navigate}
            openTable={(name) => {
              setConference(name);
              navigate("standings");
            }}
          />
        </div>
        <a className="banner-credit" href="/sports-banners/credits.txt">
          Banner photography
        </a>
      </main>
    </>
  );
}
