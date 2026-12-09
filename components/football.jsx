"use client";
import { useState } from "react";
import {
  leagues,
  api,
  entries,
  prep,
  moves,
  fee,
  at,
  fmt,
  today,
  icons,
} from "@/lib/football";
import { useFeed } from "@/lib/use-feed";
import { Button } from "./ui/button";
export const leagueName = (k) => leagues.find((l) => l[0] === k)?.[1];
export function Flag({ id }) {
  return <span aria-hidden="true" className={"flag " + id.split(".")[0]} />;
}
export function Icon({ id }) {
  return (
    <svg
      className="ico"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[id]} />
    </svg>
  );
}
function Crest({ id }) {
  return (
    <img
      className="crest"
      alt=""
      src={"/assets/t" + Number(id) + ".png"}
      onError={(e) => {
        const fallback =
          "https://a.espncdn.com/i/teamlogos/soccer/500/" + Number(id) + ".png";
        if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
      }}
    />
  );
}
function Message({ children }) {
  return <p className="empty">{children}</p>;
}
export function Standings({ id, small, change, open }) {
  const { data, label, stale } = useFeed(
    id + "-table",
    "https://site.api.espn.com/apis/v2/sports/soccer/" + id + "/standings",
  );
  const all = entries(data),
    cols = small
      ? ["gamesPlayed", "pointDifferential", "points"]
      : [
          "gamesPlayed",
          "wins",
          "ties",
          "losses",
          "pointDifferential",
          "points",
        ];
  return (
    <section className="box">
      <div className="bar">
        {small ? (
          <h3>
            <Icon id="standings" />
            League standings
          </h3>
        ) : (
          <>
            <h2>
              <Flag id={id} /> {leagueName(id)}
            </h2>
            <small className="soft">{label}</small>
          </>
        )}
      </div>
      {stale && <p className="feed-warning" role="status">Refresh failed; showing the last successful standings. Last update: {label}.</p>}
      {small && (
        <select
          className="sideSelect"
          aria-label="Standings league"
          value={id}
          onChange={(e) => change(e.target.value)}
        >
          {leagues.map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
      )}
      {all.length ? (
        <div className="tablewrap">
          <table className={small ? "mini" : ""}>
            <thead>
              <tr>
                {[
                  "#",
                  "Club",
                  "P",
                  ...(small ? [] : ["W", "D", "L"]),
                  "GD",
                  "Pts",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(small ? all.slice(0, 5) : all).map((r, i) => {
                const stats = Object.fromEntries(
                  r.stats.map((x) => [x.name, x.displayValue]),
                );
                return (
                  <tr key={r.team.id}>
                    <td className="rank">{stats.rank || i + 1}</td>
                    <td>
                      <span className="team">
                        <Crest id={r.team.id} />
                        {r.team.shortDisplayName}
                      </span>
                    </td>
                    {cols.map((k) => (
                      <td key={k} className={k === "points" ? "pts" : ""}>
                        {stats[k]}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Message>
          {label === "Loading…" ? label : "Standings are unavailable."}
        </Message>
      )}
      {small && (
        <Button variant="ghost" className="link" onClick={open}>
          View full table
        </Button>
      )}
    </section>
  );
}
function validateScoreboard(data) {
  if (!data || !Array.isArray(data.events))
    throw Error("Invalid fixture response");
  const valid = data.events.filter((event) => {
    const competitors = event?.competitions?.[0]?.competitors;
    return (
      (typeof event.id === "string" || typeof event.id === "number") &&
      Number.isFinite(Date.parse(event.date)) &&
      Array.isArray(competitors) &&
      competitors.some((team) => team.homeAway === "home" && team.team?.id) &&
      competitors.some((team) => team.homeAway === "away" && team.team?.id) &&
      typeof event.status?.type?.state === "string"
    );
  });
  if (data.events.length && !valid.length)
    throw Error("Fixture response contained no valid matches");
  return {
    ...data,
    events: valid,
    integrityWarning: valid.length < data.events.length
      ? (data.events.length - valid.length) + " incomplete fixture record(s) omitted."
      : "",
  };
}
function useBoard(id, date) {
  const day = date.replaceAll("-", "");
  return useFeed(id + "-" + day, api + id + "/scoreboard?dates=" + day, 60000, validateScoreboard);
}
function Match({ event: e, saved, toggle, detail }) {
  const pre = e.state === "pre",
    live = e.state === "in" ? " live" : "";
  return (
    <div className="match" role="group">
      <span className={"time" + live}>{pre ? at(e.date) : e.detail}</span>
      <span className="team home">
        {e.home}
        <Crest id={e.hid} />
      </span>
      <button
        className={"score" + live}
        aria-label={"Match details for " + e.home + " versus " + e.away}
        onClick={() => detail({ match: e })}
      >
        {pre ? "vs" : e.hs + " : " + e.as}
      </button>
      <span className="team">
        <Crest id={e.aid} />
        {e.away}
      </span>
      <button
        className={"star " + (saved[e.id] ? "on" : "")}
        aria-pressed={!!saved[e.id]}
        aria-label={(saved[e.id] ? "Remove from" : "Add to") + " watchlist"}
        onClick={() => toggle(e)}
      >
        {saved[e.id] ? "★" : "☆"}
      </button>
    </div>
  );
}
function Board({ id, date, query = "", ...actions }) {
  const { data, label, stale } = useBoard(id, date);
  const search = query.trim().toLocaleLowerCase();
  const rows = (data?.events || [])
    .filter((e) => e.date.slice(0, 10) === date)
    .map((e) => prep(e, id, label))
    .filter(Boolean)
    .filter((e) =>
      !search ||
      [e.home, e.away, leagueName(id), e.detail, date]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase()
        .includes(search),
    );
  return (
    <>
      <div className="competition">
        <Flag id={id} />
        {leagueName(id)}
        <small>{label}</small>
      </div>
      {stale && <p className="feed-warning" role="status">Schedule refresh failed; showing the last successful feed.</p>}
      {data?.integrityWarning && <p className="feed-warning" role="status">{data.integrityWarning}</p>}
      {rows.length ? (
        rows.map((e) => <Match key={e.id} event={e} {...actions} />)
      ) : (
        <p className="fine">
          {data
            ? search
              ? "No matches found for this search."
              : "No fixtures scheduled for this date."
            : label}
        </p>
      )}
    </>
  );
}
export function Schedule({ selected, date, setDate, ...actions }) {
  const [query, setQuery] = useState("");
  return (
    <section className="box">
      <div className="bar">
        <div>
          <h2>Match schedule</h2>
          <small className="soft">
            {fmt(date, { day: "numeric", month: "long", year: "numeric" })} ·
            UTC
          </small>
        </div>
        <input
          className="date"
          type="date"
          aria-label="Match date in UTC"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
      </div>
      <div className="schedule-discovery football-schedule-search">
        <label htmlFor="football-schedule-search">Search fixtures</label>
        <div className="schedule-search-control">
          <input
            id="football-schedule-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Team or league…"
            autoComplete="off"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear fixture search">Clear</button>
          )}
        </div>
      </div>
      <div className="days">
        {Array.from({ length: 7 }, (_, i) => {
          const d = new Date(date + "T12:00Z");
          d.setUTCDate(d.getUTCDate() + i - 3);
          const key = d.toISOString().slice(0, 10);
          return (
            <button
              key={key}
              aria-pressed={date === key}
              className={"day " + (date === key ? "sel" : "")}
              onClick={() => setDate(key)}
            >
              {key === today() ? "Today" : fmt(d, { weekday: "short" })}
              <strong>{d.getUTCDate()}</strong>
            </button>
          );
        })}
      </div>
      {selected.map(([id]) => (
        <Board key={id} id={id} date={date} query={query} {...actions} />
      ))}
      <div className="endline">Kickoffs in UTC</div>
    </section>
  );
}
export function SavedMatch({ event, ...actions }) {
  const { data, label } = useBoard(event.k, event.date.slice(0, 10)),
    live = data?.events?.find((x) => x.id === event.id);
  return (
    <>
      <div className="competition">
        {leagueName(event.k)} ·{" "}
        {fmt(event.date, { day: "numeric", month: "short", year: "numeric" })}
      </div>
      <Match
        event={(live && prep(live, event.k, label)) || event}
        {...actions}
      />
    </>
  );
}
const parseTransfers = (x) => {
  if (!Array.isArray(x.sheets?.transfers)) throw Error("Invalid market");
  return x.sheets;
};
export function Market({ league, small, open }) {
  const [query, setQuery] = useState(""),
    [limit, setLimit] = useState(60);
  const now = new Date(),
    year = now.getUTCFullYear(),
    season = now.getUTCMonth() < 5 ? "winter" : "summer";
  const { data, label } = useFeed(
    "transfers",
    "https://interactive.guim.co.uk/2024/07/transfers/men-" +
      season +
      "-" +
      year +
      ".json",
    86400000,
    parseTransfers,
  );
  const window = label.startsWith("Updated")
    ? season[0].toUpperCase() + season.slice(1) + " " + year
    : "Summer 2026";
  const rows = moves(data, league).filter((x) =>
    [x.name, x.from, x.to]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  if (small)
    return (
      <section className="box">
        <div className="bar">
          <h3>
            <Icon id="transfers" />
            Transfer watch
          </h3>
        </div>
        <div className="market">
          <div className="subhead">{window}</div>
          {rows.slice(0, 3).map((x, i) => (
            <div className="deal" key={i}>
              <strong>{x.name}</strong>
              <small>
                {x.from} → {x.to}
              </small>
            </div>
          ))}
        </div>
        <button className="link" onClick={open}>
          Explore transfers
        </button>
      </section>
    );
  return (
    <section className="box">
      <div className="bar resp">
        <h2>{window} transfers</h2>
        <Search
          value={query}
          change={(v) => {
            setQuery(v);
            setLimit(60);
          }}
        />
      </div>
      <div className="fine">
        {rows.length} moves · The Guardian · {label}
      </div>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              {["Player", "From", "To", "Fee / type", "Announced"].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((x, i) => (
              <tr key={i}>
                {[x.name, x.from, x.to, fee(x), x.date].map((v, j) => (
                  <td key={j}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <More rows={rows} limit={limit} setLimit={setLimit} />
    </section>
  );
}
function Search({ value, change }) {
  return (
    <input
      type="search"
      aria-label="Search players or clubs"
      placeholder="Search players or clubs"
      value={value}
      onChange={(e) => change(e.target.value)}
    />
  );
}
function More({ rows, limit, setLimit }) {
  return rows.length > limit ? (
    <Button
      variant="ghost"
      className="link"
      onClick={() => setLimit((n) => n + 60)}
    >
      Show more
    </Button>
  ) : rows.length === 0 ? (
    <Message>No matching entries.</Message>
  ) : null;
}
const parseRoster = (d) =>
  d.athletes.map((x) => [
    x.id,
    x.displayName,
    d.team.shortDisplayName,
    String(d.team.id),
    x.position?.displayName,
    x.citizenship,
    x.jersey,
    x.age,
  ]);
function Directory({ all, selected, detail }) {
  const [query, setQuery] = useState(""),
    [club, setClub] = useState(""),
    [limit, setLimit] = useState(60);
  const teams = [...new Map(all.map((x) => [x[3], x[2]])).entries()].sort(
    (a, b) => a[1].localeCompare(b[1]),
  );
  const id = selected.find(([, rows]) => rows.some((x) => x[3] === club))?.[0];
  const roster = useFeed(
    null,
    id ? api + id + "/teams/" + club + "/roster" : null,
    180000,
    parseRoster,
  );
  const rows = (id && roster.data ? roster.data : all)
    .filter(
      (x) =>
        (!club || x[3] === club) &&
        [x[1], x[2], x[4], x[5]]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => a[1].localeCompare(b[1]));
  return (
    <section className="box">
      <div className="bar resp">
        <h2>Player directory</h2>
        <div className="actions">
          <Search
            value={query}
            change={(v) => {
              setQuery(v);
              setLimit(60);
            }}
          />
          <select
            value={club}
            aria-label="Club"
            onChange={(e) => {
              setClub(e.target.value);
              setLimit(60);
            }}
          >
            <option value="">All clubs</option>
            {teams.map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="fine">
        {rows.length} players ·{" "}
        {id && roster.data ? roster.label : "Directory saved 29 Nov 2026"}
      </p>
      <div className="playerGrid">
        {rows.slice(0, limit).map((x) => (
          <button
            key={x[3] + "-" + x[0]}
            className="player"
            onClick={() => detail({ player: x })}
          >
            <Crest id={x[3]} />
            <span>
              <strong>{x[1]}</strong>
              <small>
                {x[2]} · {x[4]}
              </small>
            </span>
          </button>
        ))}
      </div>
      <More rows={rows} limit={limit} setLimit={setLimit} />
    </section>
  );
}
export function Players({ directories, league, detail }) {
  const selected = Object.entries(directories).filter(
    ([id]) => league === "all" || id === league,
  );
  return (
    <Directory
      key={league}
      selected={selected}
      all={selected.flatMap(([, rows]) => rows)}
      detail={detail}
    />
  );
}
