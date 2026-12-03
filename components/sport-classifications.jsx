"use client";
import { useState } from "react";
import Link from "next/link";
export function Picture({ src, name, large = false }) {
  const [failed, setFailed] = useState("");
  return src && failed !== src ? (
    <img
      className={large ? "athlete-photo" : "sports-logo"}
      loading="lazy"
      src={src}
      alt={name}
      onError={() => setFailed(src)}
    />
  ) : (
    <span
      className={
        large ? "athlete-photo photo-initials" : "sports-logo photo-initials"
      }
      aria-label={name + " image unavailable"}
    >
      {name
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}
export function driverPhoto(name, photos) {
  const normalize = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const key = Object.keys(photos).find((k) =>
    normalize(name).endsWith(normalize(k)),
  );
  return photos[key];
}
export function Classification({ section, champ, images }) {
  const [race, setRace] = useState("");
  if (!champ) return <p className="empty">Championship data unavailable.</p>;
  const results = section === "results",
    teams = section === "constructors";
  const selected =
    champ.results.find((r) => r.round === race) || champ.results[0];
  const rows = results
    ? selected?.rows
    : teams
      ? champ.constructors
      : champ.drivers;
  const headers = results
    ? ["Pos", "Driver", "Constructor", "Time / status", "Pts"]
    : teams
      ? ["Pos", "Constructor", "Wins", "Pts"]
      : ["Pos", "Driver", "Constructor", "Wins", "Pts"];
  return (
    <>
      <div className="fine">
        {champ.season} season · Standings after round {champ.round} · Jolpica F1
        · Updated{" "}
        {new Date(champ.asOf).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        })}
      </div>
      {results && selected && (
        <select
          aria-label="Grand Prix result"
          className="sideSelect"
          value={selected.round}
          onChange={(e) => setRace(e.target.value)}
        >
          {champ.results.map((r) => (
            <option key={r.round} value={r.round}>
              {r.date} · {r.title}
            </option>
          ))}
        </select>
      )}
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows?.map((row) => (
              <tr key={row[1]}>
                {row.map((v, i) => (
                  <td key={i}>
                    {i === 1 ? (
                      <span className="team">
                        <Picture
                          src={
                            teams
                              ? images.teams?.[v]
                              : driverPhoto(v, images.drivers)
                          }
                          name={v}
                        />
                        <Link href={"/profile?sport=f1&name=" + encodeURIComponent(v)}>{v}</Link>
                      </span>
                    ) : i === 2 && !teams && images.teams?.[v] ? (
                      <span className="team">
                        <Picture src={images.teams[v]} name={v} />
                        <Link href={"/profile?sport=f1&name=" + encodeURIComponent(v)}>{v}</Link>
                      </span>
                    ) : (
                      v
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
