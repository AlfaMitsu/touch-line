"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Picture } from "./sport-classifications";
import { CalendarLink } from "./calendar-link";

function eventTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: value?.includes("T") ? "2-digit" : undefined,
    minute: value?.includes("T") ? "2-digit" : undefined,
  }).format(new Date(value));
}

function recordText(row) {
  const base = [row[1], row[2]].filter((value) => value != null && value !== "").join("–");
  return row[3] && row[3] !== "—" ? base + "–" + row[3] : base;
}

function winRate(value) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? (parsed * 100).toFixed(1) + "% win rate" : "";
}

export default function EventDetail({ sportId, sport, eventId, date, initialEvent }) {
  const [event, setEvent] = useState(initialEvent);
  const [board, setBoard] = useState(null);
  const [championship, setChampionship] = useState(null);
  const [loading, setLoading] = useState(!initialEvent);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const query = sport.type === "league" && date ? "?date=" + encodeURIComponent(date) : "";
    fetch("/api/sport/" + sportId + query)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((freshBoard) => {
        if (!active) return;
        setBoard(freshBoard);
        const freshEvent = freshBoard.events?.find((item) => String(item.id) === eventId);
        if (freshEvent) setEvent(freshEvent);
        else if (!initialEvent) setFailed(true);
        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setFailed(true);
          setLoading(false);
        }
      });
    if (sportId === "f1") {
      fetch("/api/f1-championship")
        .then((response) => (response.ok ? response.json() : Promise.reject()))
        .then((data) => {
          if (active) setChampionship(data);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [sportId, sport.type, eventId, date, initialEvent]);

  if (!event)
    return (
      <section className="box event-detail-box">
        <p className="empty">
          {loading
            ? "Loading event details…"
            : "This event is not in the current feed. Return to the sport schedule to find current listings."}
        </p>
        <Link className="link" href={sportId === "football" ? "/" : "/sport/" + sportId}>
          Back to {sport.name}
        </Link>
      </section>
    );

  const participants = event.participants || [];
  const standings = (board?.tables || []).flatMap((group) =>
    (group.rows || []).map((row, index) => ({ group: group.name, row, position: index + 1 })),
  );
  const teamInsights =
    sport.type === "league"
      ? participants
          .map((participant) => {
            const name = participant.name.trim().toLocaleLowerCase();
            const found = standings.find(
              (entry) => String(entry.row[0]).trim().toLocaleLowerCase() === name,
            );
            return found ? { participant, ...found } : null;
          })
          .filter(Boolean)
      : [];
  const driverLeader = championship?.drivers?.[0];
  const constructorLeader = championship?.constructors?.[0];
  const showF1Snapshot = sportId === "f1" && (driverLeader || constructorLeader);

  return (
    <div className="event-detail-grid">
      <section className="box event-detail-box">
        <div className="bar">
          <h2>Event information</h2>
        </div>
        {participants.length === 2 ? (
          <div className="event-matchup">
            {participants.map((participant) => (
              <div className="event-side" key={participant.name}>
                <Picture
                  name={participant.name}
                  src={participant.image}
                  large={sportId === "boxing"}
                />
                <Link href={"/profile?sport=" + sportId + "&name=" + encodeURIComponent(participant.name)}>
                  {participant.name}
                </Link>
              </div>
            ))}
          </div>
        ) : null}
        {event.score && <div className="event-final-score">{event.score}</div>}
        <dl className="event-facts">
          <div>
            <dt>Date and time</dt>
            <dd>{eventTime(event.date)}</dd>
          </div>
          {event.status && (
            <div>
              <dt>Status</dt>
              <dd>{event.status}</dd>
            </div>
          )}
          {event.score && (
            <div>
              <dt>Result</dt>
              <dd>{event.score}</dd>
            </div>
          )}
          {event.context && (
            <div>
              <dt>Venue / stage</dt>
              <dd>{event.context}</dd>
            </div>
          )}
          {event.tournament && (
            <div>
              <dt>Tournament</dt>
              <dd>{event.tournament}</dd>
            </div>
          )}
        </dl>
        <div className="event-actions">
          <CalendarLink event={event} />
          {event.url && (
            <a className="event-source-link" href={event.url} target="_blank" rel="noreferrer">
              Open source event ↗
            </a>
          )}
        </div>
        <div className="sports-source">
          <span>{sport.source} · Times shown in your device’s local time zone</span>
          <span>
            {failed
              ? "Live refresh unavailable · showing saved event"
              : "Event details refreshed from the schedule feed"}
          </span>
        </div>
      </section>
      <aside className="box event-related">
        {teamInsights.length > 0 && (
          <>
            <div className="bar">
              <h2>Season snapshot</h2>
            </div>
            <div className="insight-grid">
              {teamInsights.map(({ participant, group, row, position }) => (
                <div className="insight-card" key={participant.name}>
                  <div className="insight-team">
                    <Picture name={participant.name} src={row[5] || participant.image} />
                    <strong>{participant.name}</strong>
                  </div>
                  <span>Position {position} · {group}</span>
                  <b>{recordText(row)}</b>
                  {winRate(row[4]) && <small>{winRate(row[4])}</small>}
                </div>
              ))}
            </div>
            <p className="insight-note">
              Standings and records from the latest available league feed.
            </p>
          </>
        )}
        {showF1Snapshot && (
          <>
            <div className="bar">
              <h2>Championship snapshot</h2>
            </div>
            <div className="insight-grid">
              {driverLeader && (
                <div className="insight-card">
                  <span>Drivers leader · {championship.season}</span>
                  <strong>{driverLeader[1]}</strong>
                  <b>{driverLeader[4]} points</b>
                </div>
              )}
              {constructorLeader && (
                <div className="insight-card">
                  <span>Constructors leader · {championship.season}</span>
                  <strong>{constructorLeader[1]}</strong>
                  <b>{constructorLeader[3]} points</b>
                </div>
              )}
            </div>
          </>
        )}
        <div className="bar">
          <h2>About this event</h2>
        </div>
        <p>
          {event.tournament
            ? "Tournament match from " + event.tournament
            : event.context
              ? event.context
              : sport.name + " schedule listing."}
        </p>
        <Link href={sportId === "football" ? "/" : "/sport/" + sportId} className="link">
          Return to {sport.name} schedule
        </Link>
      </aside>
    </div>
  );
}
