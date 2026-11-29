"use client";
import { useState, useEffect } from "react";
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
function Calendar({ events, calendar, filter, source }) {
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
            {formatDate(e.date, { day: "numeric", month: "short" })}
            <small>
              {e.date.includes("T")
                ? formatDate(e.date, { hour: "2-digit", minute: "2-digit" }) +
                  " UTC"
                : e.date.slice(0, 4)}
            </small>
          </time>
          <div>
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
          </div>
        </li>
      ))}
    </ul>
  );
}
export default function SportsDesk({ id, snapshot }) {
  const sport = sports[id],
    isLeague = sport.type === "league",
    racing = sport.type === "racing";
  const [day, setDay] = useState(""),
    [remote, setRemote] = useState(null),
    [section, setSection] = useState("schedule"),
    [filter, setFilter] = useState("all");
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
  const board = current?.board || (!day ? snapshot : null);
  const tabs = [
    [
      "schedule",
      racing ? "Race calendar" : id === "boxing" ? "Fight calendar" : "Matches",
    ],
    ...(isLeague ? [["standings", "Standings"]] : []),
  ];
  const nav = sportGroups[sport.type === "esports" ? 1 : 0][1];
  const sorted = board?.events || [];
  const event = tournaments[id];
  return (
    <>
      <aside className="sports-rail">
        <Link className="brand" href="/">
          <b className="mark">≋</b> TOUCHLINE<span>.</span>
        </Link>
        <SportPicker value={id} />
        <div className="railLabel">
          {sport.type === "esports" ? "Esports" : "Sports"}
        </div>
        <nav aria-label="Competitions">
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
        </nav>
      </aside>
      <main>
        <header>
          <span className="crumb">
            {sport.type === "esports" ? "Esports" : "Sports"} <b>/</b>{" "}
            <strong>{sport.name}</strong>
          </span>
        </header>
        <section className={"sport-heading theme-" + sport.type}>
          <h1>{sport.name}</h1>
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
        <div className="leaguebar">
          {tabs.map(([key, name]) => (
            <Button
              key={key}
              variant="ghost"
              className={"pill " + (section === key ? "sel" : "")}
              aria-pressed={section === key}
              onClick={() => setSection(key)}
            >
              {name}
            </Button>
          ))}
        </div>
        {event && event.end >= new Date().toISOString().slice(0, 10) && (
          <section className="box">
            <div className="bar resp">
              <div>
                <small className="soft">Tournament calendar</small>
                <h2>
                  <a href={event.url} target="_blank" rel="noopener noreferrer">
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
            <h2>{section === "standings" ? "League standings" : tabs[0][1]}</h2>
            {section === "schedule" && (
              <div className="actions">
                {isLeague ? (
                  <>
                    <input
                      aria-label="Game date"
                      type="date"
                      value={day}
                      onChange={(e) => setDay(e.target.value)}
                    />
                    {day && (
                      <button className="link" onClick={() => setDay("")}>
                        Latest games
                      </button>
                    )}
                  </>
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
          {section === "standings" ? (
            board?.tables?.length ? (
              board.tables.map((group) => (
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
                            {row.map((v, i) => (
                              <td key={i}>{v ?? "—"}</td>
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
          ) : board ? (
            <Calendar
              events={sorted}
              filter={filter}
              calendar={racing}
              source={board?.source || sport.source}
            />
          ) : (
            <p className="empty">
              {current?.failed
                ? "The schedule feed is unavailable for this date."
                : "Loading schedule…"}
            </p>
          )}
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
        </section>
      </main>
    </>
  );
}
