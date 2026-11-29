"use client";
import { useEffect, useRef, useState } from "react";
import { leagues, views, descriptions, today, fmt, at } from "@/lib/football";
import {
  Flag,
  Icon,
  Schedule,
  Standings,
  Market,
  Players,
  SavedMatch,
  leagueName,
} from "./football";
import { SportPicker } from "./sport-picker";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
export default function Touchline({ directories }) {
  const [view, setView] = useState("matches"),
    [league, setLeague] = useState("all"),
    [mini, setMini] = useState("eng.1"),
    [date, setDate] = useState(null),
    [saved, setSaved] = useState({}),
    [detail, setDetail] = useState(null);
  const previousFocus = useRef(null);
  useEffect(() => {
    const syncHash = () => {
      const v = location.hash.slice(1);
      setView(Object.hasOwn(views, v) ? v : "matches");
    };
    syncHash();
    setDate(today());
    try {
      const items = JSON.parse(localStorage.getItem("touchline-stars") || "{}");
      if (items && typeof items === "object") setSaved(items);
    } catch {}
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);
  function navigate(v) {
    setView(v);
    history.replaceState(null, "", "#" + v);
  }
  function select(k) {
    setLeague(k);
    if (k !== "all") setMini(k);
  }
  function toggle(event) {
    const next = { ...saved };
    if (next[event.id]) delete next[event.id];
    else next[event.id] = event;
    setSaved(next);
    try {
      localStorage.setItem("touchline-stars", JSON.stringify(next));
    } catch {}
  }
  const selected = leagues.filter(([k]) => league === "all" || league === k);
  const actions = {
    saved,
    toggle,
    detail: (value) => {
      previousFocus.current = document.activeElement;
      setDetail(value);
    },
  };
  const followed = Object.values(saved).filter(
    (e) => e?.date && leagueName(e.k) && (league === "all" || e.k === league),
  );
  const now = date ? new Date(date + "T12:00Z") : null,
    y = now && now.getUTCFullYear() - (now.getUTCMonth() < 6 ? 1 : 0);
  const match = detail?.match,
    player = detail?.player;
  return (
    <>
      <aside>
        <a
          className="brand"
          href="#matches"
          onClick={() => navigate("matches")}
        >
          <b className="mark">≋</b> TOUCHLINE<span>.</span>
        </a>
        <SportPicker />
        <div className="railLabel">Workspace</div>
        <nav aria-label="Workspace">
          {Object.entries(views).map(([k, n]) => (
            <button
              key={k}
              className={"navitem " + (view === k ? "active" : "")}
              aria-current={view === k ? "page" : undefined}
              onClick={() => navigate(k)}
            >
              <Icon id={k} />
              {n}
            </button>
          ))}
        </nav>
        <div className="railLabel">Competitions</div>
        <div id="sideLeagues">
          {leagues.map(([k, n]) => (
            <button
              key={k}
              className={"navitem " + (league === k ? "active" : "")}
              onClick={() => select(k)}
            >
              <Flag id={k} />
              {n}
            </button>
          ))}
        </div>
        <div className="sideFoot">
          <i /> European football
        </div>
      </aside>
      <main>
        <header>
          <span className="crumb">
            Workspace <b>/</b> <strong>{views[view]}</strong>
          </span>
          {y && (
            <span className="season">
              <i />
              {y}/{String(y + 1).slice(-2)} season
            </span>
          )}
        </header>
        <section className="hero">
          <div>
            <div className="eyebrow">
              <span />
              Football intelligence
            </div>
            <h1>{views[view]}</h1>
            <div className="subtitle">{descriptions[view]}</div>
          </div>
        </section>
        <div className="leaguebar">
          {[["all", "All leagues"], ...leagues].map(([k, n]) => (
            <Button
              variant="ghost"
              key={k}
              aria-pressed={k === league}
              className={"pill " + (k === league ? "sel" : "")}
              onClick={() => select(k)}
            >
              {k === "all" ? <Icon id="grid" /> : <Flag id={k} />} {n}
            </Button>
          ))}
        </div>
        {view === "matches" &&
          (date ? (
            <div className="layout">
              <Schedule
                selected={selected}
                date={date}
                setDate={setDate}
                {...actions}
              />
              <div className="rightcol">
                <Standings
                  id={mini}
                  small
                  change={setMini}
                  open={() => {
                    select(mini);
                    navigate("standings");
                  }}
                />
                <Market
                  league={league}
                  small
                  open={() => navigate("transfers")}
                />
              </div>
            </div>
          ) : (
            <p className="empty">Loading match data…</p>
          ))}
        {view === "standings" &&
          selected.map(([id]) => <Standings key={id} id={id} />)}
        {view === "players" && (
          <Players
            directories={directories}
            league={league}
            detail={actions.detail}
          />
        )}
        {view === "transfers" && <Market key={league} league={league} />}
        {view === "saved" && (
          <section className="box">
            <div className="bar">
              <h2>Saved matches</h2>
            </div>
            {followed.length ? (
              followed.map((e) => (
                <SavedMatch key={e.id} event={e} {...actions} />
              ))
            ) : (
              <div className="empty">
                Star a fixture in the match centre to follow it here.
              </div>
            )}
          </section>
        )}
        <footer>
          Touchline{" "}
          <span>Football data by ESPN · Transfers by The Guardian</span>
        </footer>
      </main>
      <Dialog
        open={!!detail}
        onOpenChange={(v) => {
          if (!v) setDetail(null);
        }}
      >
        {detail && (
          <DialogContent
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              previousFocus.current?.focus();
            }}
          >
            <div className="subhead">
              {match ? leagueName(match.k) : "Player profile"}
            </div>
            <DialogTitle className="text-2xl font-bold">
              {match ? match.home + " vs " + match.away : player[1]}
            </DialogTitle>
            <DialogDescription className="text-neutral-300">
              {match
                ? fmt(match.date, { dateStyle: "long" }) +
                  " · " +
                  at(match.date) +
                  " UTC"
                : player[2] + " · " + player[4]}
            </DialogDescription>
            {match ? (
              <>
                <strong>
                  {match.state === "pre"
                    ? "Scheduled"
                    : match.hs + " – " + match.as + " · " + match.detail}
                </strong>
                <p>{match.venue}</p>
                <small>{match.label}</small>
              </>
            ) : (
              <p>
                {[
                  player[5],
                  player[7] && player[7] + " years old",
                  player[6] && "Shirt #" + player[6],
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            <a
              target="_blank"
              rel="noopener noreferrer"
              className="detailsLink"
              href={
                match
                  ? "https://www.espn.com/soccer/match/_/gameId/" + match.id
                  : "https://www.espn.com/soccer/player/_/id/" + player[0]
              }
            >
              {match ? "Match coverage" : "Player stats"} on ESPN
            </a>
            <DialogClose asChild>
              <Button className="justify-self-start">Close</Button>
            </DialogClose>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
