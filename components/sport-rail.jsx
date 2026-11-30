"use client";
import { useState } from "react";
import { Icon } from "./football";
import { Picture, driverPhoto } from "./sport-classifications";

function Panel({ title, icon = "matches", children, onOpen, label }) {
  return (
    <section className="box">
      <div className="bar">
        <h3>
          <Icon id={icon} />
          {title}
        </h3>
      </div>
      {children}
      {onOpen && (
        <button className="link" onClick={onOpen}>
          {label}
        </button>
      )}
    </section>
  );
}
function Entry({ name, src, value }) {
  return (
    <div className="rail-entry">
      <span className="team">
        {src && <Picture src={src} name={name} />} {name}
      </span>
      <strong>{value}</strong>
    </div>
  );
}
function EventEntry({ event }) {
  return (
    <div className="rail-entry">
      <span>
        {event.url ? (
          <a href={event.url} target="_blank" rel="noreferrer">
            {event.title} ↗
          </a>
        ) : (
          event.title
        )}
      </span>
      <small>{event.score || event.date.slice(0, 10)}</small>
    </div>
  );
}
export function SportRail({
  id,
  tables,
  events,
  champ,
  images,
  featured,
  saved,
  navigate,
  openTable,
}) {
  const [conference, setConference] = useState("");
  const group = tables.find((t) => t.name === conference) || tables[0];
  const today = new Date().toISOString().slice(0, 10);
  const future = events
    .filter((e) => e.date.slice(0, 10) >= today && e.status !== "Final")
    .sort((a, b) => a.date.localeCompare(b.date));
  const recent = events
    .filter((e) => e.status === "Final" || e.date.slice(0, 10) < today)
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="rightcol sport-rail">
      {group ? (
        <Panel
          title="League standings"
          icon="standings"
          onOpen={() => openTable(group.name)}
          label="View full table"
        >
          <select
            className="sideSelect"
            aria-label="Standings conference"
            value={group.name}
            onChange={(e) => setConference(e.target.value)}
          >
            {tables.map((t) => (
              <option key={t.name}>{t.name}</option>
            ))}
          </select>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  {["#", "Team", "W", "L", "Win %"].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {group.rows.slice(0, 5).map(([name, w, l, , pct, img], i) => (
                  <tr key={name}>
                    <td>{i + 1}</td>
                    <td>
                      <span className="team">
                        <Picture src={img} name={name} />
                        {name}
                      </span>
                    </td>
                    <td>{w}</td>
                    <td>{l}</td>
                    <td>{pct}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : id === "f1" ? (
        <>
          <Panel
            title="Driver standings"
            icon="players"
            onOpen={() => navigate("drivers")}
            label="View driver standings"
          >
            {champ?.drivers?.slice(0, 5).map(([pos, name, , , pts]) => (
              <Entry
                key={pos}
                name={name}
                src={driverPhoto(name, images.drivers || {})}
                value={pts + " pts"}
              />
            ))}
          </Panel>
          <Panel
            title="Constructor standings"
            icon="standings"
            onOpen={() => navigate("constructors")}
            label="View constructor standings"
          >
            {champ?.constructors?.slice(0, 3).map(([pos, name, , pts]) => (
              <Entry
                key={pos}
                name={name}
                src={images.teams?.[name]}
                value={pts + " pts"}
              />
            ))}
          </Panel>
        </>
      ) : id === "motogp" ? (
        <Panel
          title="Riders"
          icon="players"
          onOpen={() => navigate("riders")}
          label="View all riders"
        >
          {images.riders?.slice(0, 5).map((r) => (
            <Entry key={r.name} name={r.name} value={r.team} src={r.img} />
          ))}
        </Panel>
      ) : (
        <Panel
          title={
            future.length
              ? id === "boxing"
                ? "Upcoming bouts"
                : "Upcoming matches"
              : id === "boxing"
                ? "Recent bouts"
                : "Recent matches"
          }
        >
          {(future.length ? future : recent).slice(0, 4).map((e) => (
            <EventEntry key={e.id} event={e} />
          ))}
          {!events.length && <p className="empty">No fixtures available.</p>}
        </Panel>
      )}
      {featured && featured.end >= today && (
        <Panel title="Tournament calendar">
          <div className="rail-entry">
            <a href={featured.url} target="_blank" rel="noreferrer">
              {featured.title} ↗
            </a>
            <small>
              {featured.start} – {featured.end}
            </small>
          </div>
        </Panel>
      )}
      <Panel
        title="Watchlist"
        icon="saved"
        onOpen={() => navigate("saved")}
        label="Open watchlist"
      >
        {Object.values(saved).length ? (
          Object.values(saved)
            .slice(-3)
            .reverse()
            .map((e) => <EventEntry key={e.id} event={e} />)
        ) : (
          <p className="empty">
            Select the star beside an event to follow it here.
          </p>
        )}
      </Panel>
    </div>
  );
}
