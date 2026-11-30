"use client";
import { useState, useEffect } from "react";
import { WorkspaceNav } from "./workspace-nav";
import { Picture, Classification } from "./sport-classifications";
import { leagueDay, shiftDay, startOfWeek } from "@/lib/sports/period.mjs";
import { tournaments } from "@/lib/sports/tournaments.mjs";
import Link from "next/link";
import { sports, sportGroups } from "@/lib/sports/catalog.mjs";
import { SportPicker } from "./sport-picker";
import { Button } from "./ui/button";
const formatDate = (value, opts) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(
    new Date(value),
  );
const dates = { day: "numeric", month: "short", year: "numeric" };
function Calendar({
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
      {visible.map((e) => (
        <li key={e.id} className="sport-event">
          <time dateTime={e.date}>
            {formatDate(e.date, dates)}
            <small>
              {e.date.includes("T")
                ? formatDate(e.date, { hour: "2-digit", minute: "2-digit" }) +
                  " UTC"
                : ""}
            </small>
          </time>
          <div>
            {e.participants?.length > 0 && (
              <div className="event-faces">
                {e.participants.map((p, i) => (
                  <Picture key={i} name={p.name || "TBD"} src={p.image} />
                ))}
              </div>
            )}
            {boxing && (
              <div className="event-faces">
                {e.title.split(/\s+vs\.?\s+/i).map((n) => {
                  const name = n.replace(/\s+(?:II|III)$/, "").trim();
                  return (
                    <Picture
                      key={name}
                      name={name}
                      large
                      src={
                        photos[name] ||
                        "/api/boxer-photo?name=" + encodeURIComponent(name)
                      }
                    />
                  );
                })}
              </div>
            )}
            <strong>
              {e.url ? (
                <a href={e.url} target="_blank" rel="noopener noreferrer">
                  {e.title}
                </a>
              ) : (
                e.title
              )}
            </strong>
            {e.context && <small>{e.context}</small>}
          </div>
          <div className="event-result">
            {e.score && <b>{e.score}</b>}
            <small>{e.status || (calendar ? "Race weekend" : "")}</small>
            <button
              className={"star " + (saved[e.id] ? "on" : "")}
              aria-label={
                (saved[e.id] ? "Remove from" : "Add to") + " watchlist"
              }
              onClick={() => toggle(e)}
            >
              {saved[e.id] ? "★" : "☆"}
            </button>
          </div>
        </li>
      ))}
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
  const [day, setDay] = useState(
      isLeague ? snapshot.from || leagueDay(snapshot.asOf) : "",
    ),
    [remote, setRemote] = useState(null),
    [section, setSection] = useState("schedule"),
    [filter, setFilter] = useState("all");
  const [tournament, setTournament] = useState(""),
    [saved, setSaved] = useState({}),
    [champ, setChamp] = useState(championship);
  useEffect(() => {
    if (isLeague) {
      const today = leagueDay(new Date());
      setDay(weekly ? startOfWeek(today) : today);
    }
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
    fetch("/api/f1-championship")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.results?.length) setChamp(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [id]);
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
        const r = await fetch(
          "/api/sport/" + id + (day ? "?date=" + day : ""),
          { signal: controller.signal },
        );
        if (!r.ok) throw Error();
        const board = await r.json();
        if (active) setRemote({ day, board });
      } catch (e) {
        if (active && e.name !== "AbortError")
          setRemote((old) => ({
            day,
            board: old?.day === day ? old.board : null,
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
  }, [id, day, isLeague]);
  const current = remote?.day === day ? remote : null;
  const board =
    current?.board || (!day || snapshot.from === day ? snapshot : null);
  const tabs = [
    [
      "schedule",
      id === "f1"
        ? "Next Grand Prix"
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
  const nav = sportGroups[sport.type === "esports" ? 1 : 0][1];
  const sorted =
    section === "saved" ? Object.values(saved) : board?.events || [];
  const groups = [
    ...new Set(
      sorted.map(
        (e) => e.tournament || e.context?.split(" · ")[0] || "Other matches",
      ),
    ),
  ];
  const calendarProps = {
    calendar: racing,
    filter: section === "saved" ? "all" : filter,
    photos: images.boxing || {},
    boxing: id === "boxing",
    saved,
    toggle,
    source: board?.source || sport.source,
  };
  const nextRace = sorted.find((e) => new Date(e.date).getTime() >= Date.now());
  const event = tournaments[id];
  return (
    <>
      <aside>
        <Link className="brand" href="/">
          <b className="mark">≋</b> TOUCHLINE<span>.</span>
        </Link>
        <SportPicker value={id} />
        <WorkspaceNav active={tab[0]} items={tabs} onSelect={navigate} />
        <div className="railLabel">
          {sport.type === "esports" ? "Esports" : "Sports"}
        </div>
        <div id="sideLeagues">
          {nav.map(([k, name]) => (
            <Link
              key={k}
              className={"navitem " + (k === id ? "active" : "")}
              aria-current={k === id ? "page" : undefined}
              href={k === "football" ? "/" : "/sport/" + k}
            >
              {name}
            </Link>
          ))}
        </div>
      </aside>
      <main>
        <header>
          <span className="crumb">
            {sport.type === "esports" ? "Esports" : "Sports"} <b>/</b>{" "}
            <strong>
              {sport.name} / {tab[1]}
            </strong>
          </span>
        </header>
        <section className={"sport-heading theme-" + sport.type}>
          <h1>{tab[1]}</h1>
          <strong>{sport.name}</strong>
          <p>
            {sport.type === "esports"
              ? "Tournament fixtures and match results"
              : racing
                ? "Grand Prix calendar and circuits"
                : isLeague
                  ? "Game schedules, scores and standings"
                  : "Fight cards and venues"}
          </p>
        </section>
        <div className="leaguebar" aria-label="Competitions">
          {nav.map(([k, label]) => (
            <Link
              className={"pill " + (id === k ? "sel" : "")}
              key={k}
              href={k === "football" ? "/" : "/sport/" + k}
            >
              {label}
            </Link>
          ))}
        </div>
        {section === "schedule" &&
          event &&
          event.end >= new Date().toISOString().slice(0, 10) && (
            <section className="box">
              <div className="bar resp">
                <div>
                  <small className="soft">Tournament calendar</small>
                  <h2>
                    <a
                      href={event.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {event.title} ↗
                    </a>
                  </h2>
                </div>
                <small>
                  {formatDate(event.start, dates)}
                  {event.end !== event.start
                    ? " – " + formatDate(event.end, dates)
                    : ""}{" "}
                  · {event.venue}
                </small>
              </div>
            </section>
          )}
        <section className="box">
          <div className="bar resp">
            <h2>{tab[1]}</h2>
            {section === "schedule" && (
              <div className="actions">
                {isLeague ? (
                  <>
                    <button
                      aria-label="Previous period"
                      onClick={() => setDay(shiftDay(day, weekly ? -7 : -1))}
                    >
                      ‹
                    </button>
                    <strong>
                      {formatDate(day, dates)}
                      {weekly
                        ? " – " + formatDate(shiftDay(day, 6), dates)
                        : ""}
                    </strong>
                    <input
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
                    <button
                      aria-label="Next period"
                      onClick={() => setDay(shiftDay(day, weekly ? 7 : 1))}
                    >
                      ›
                    </button>
                    <small>Eastern time</small>
                  </>
                ) : id === "f1" ? null : esport ? (
                  <select
                    aria-label="Tournament"
                    value={tournament}
                    onChange={(e) => setTournament(e.target.value)}
                  >
                    <option value="">All tournaments</option>
                    {groups.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                ) : (
                  <select
                    aria-label="Event period"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="all">All events</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="past">Past events</option>
                  </select>
                )}
              </div>
            )}
          </div>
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
            (board?.tables || snapshot.tables)?.length ? (
              (board?.tables || snapshot.tables).map((group) => (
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
                                    {v}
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
                      events={sorted.filter(
                        (e) =>
                          (e.tournament ||
                            e.context?.split(" · ")[0] ||
                            "Other matches") === g,
                      )}
                    />
                  </div>
                ))
            ) : section === "schedule" && id === "f1" && !nextRace ? (
              <p className="empty">
                No upcoming Grand Prix has been announced in this calendar.
              </p>
            ) : (
              <Calendar
                {...calendarProps}
                events={
                  id === "f1" && section === "schedule" ? [nextRace] : sorted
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
              <span>
                {board
                  ? (current?.board && !current.failed
                      ? "Feed checked "
                      : "Saved data from ") +
                    formatDate(board.asOf, {
                      ...dates,
                      hour: "2-digit",
                      minute: "2-digit",
                    }) +
                    " UTC"
                  : ""}
                {current?.failed && board ? " · Refresh unavailable" : ""}
              </span>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
