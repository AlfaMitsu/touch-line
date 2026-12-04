import Link from "next/link";
import { notFound } from "next/navigation";
import { sports } from "@/lib/sports/catalog.mjs";
import { Picture } from "@/components/sport-classifications";
import { CalendarLink } from "@/components/calendar-link";
import nba from "@/data/sports/nba.json";
import nfl from "@/data/sports/nfl.json";
import mlb from "@/data/sports/mlb.json";
import f1 from "@/data/sports/f1.json";
import boxing from "@/data/sports/boxing.json";
import motogp from "@/data/sports/motogp.json";
import dota2 from "@/data/sports/dota2.json";
import mlbb from "@/data/sports/mlbb.json";
import lol from "@/data/sports/lol.json";
import cs2 from "@/data/sports/cs2.json";
import valorant from "@/data/sports/valorant.json";
import drivers from "@/data/people/drivers.json";
import constructors from "@/data/people/constructors.json";
import riders from "@/data/people/motogp.json";
import boxers from "@/data/people/boxing.json";
import f1Results from "@/data/people/f1-results.json";

export const dynamic = "force-dynamic";
const datasets = { nba, nfl, mlb, f1, boxing, motogp, dota2, mlbb, lol, cs2, valorant };
const clean = (value) => String(value || "").trim().toLocaleLowerCase();
const today = () => new Date().toISOString().slice(0, 10);
const scoreParts = (event) => {
  const game = event.score?.match(/([A-Z0-9]{2,4})\s+(\d+)\s*[·–-]\s*([A-Z0-9]{2,4})\s+(\d+)/);
  if (game) return [Number(game[2]), Number(game[4])];
  const series = event.score?.match(/^(\d+)\s*[–-]\s*(\d+)$/);
  return series ? [Number(series[1]), Number(series[2])] : null;
};
function recordFor(name, events, esport, logo) {
  const completed = events.filter((event) => event.status === "Final" && event.participants?.some((p) => clean(p.name) === clean(name)));
  let wins = 0, losses = 0, ties = 0;
  const form = [];
  for (const event of completed.sort((a,b)=>b.date.localeCompare(a.date))) {
    const scores = scoreParts(event);
    if (!scores) continue;
    let side;
    if (esport) side = event.participants.findIndex((p) => clean(p.name) === clean(name));
    else {
      const code = logo?.match(/\/([a-z0-9]+)\.png(?:\?|$)/i)?.[1]?.toUpperCase();
      const match = event.score?.match(/([A-Z0-9]{2,4})\s+\d+\s*[·–-]\s*([A-Z0-9]{2,4})\s+\d+/);
      side = match && code ? [match[1],match[2]].indexOf(code) : event.participants.findIndex((p) => clean(p.name) === clean(name));
    }
    if (side < 0 || side > 1) continue;
    const own = scores[side], other = scores[1-side];
    const result = own === other ? "T" : own > other ? "W" : "L";
    if(result==="W") wins++; else if(result==="L") losses++; else ties++;
    form.push({id:event.id,result,title:event.title});
    if(form.length===5) break;
  }
  return {wins,losses,ties,form};
}
function StatGrid({items}) {
  return <div className="profile-stat-grid">{items.map((item)=><div key={item.label}><strong>{item.value}</strong><small>{item.label}</small></div>)}</div>;
}
export async function generateMetadata({ searchParams }) {
  const { name } = await searchParams;
  return { title: (name || "Profile") + " · Touchline" };
}
export default async function ProfilePage({ searchParams }) {
  const { sport: sportId, name: rawName } = await searchParams;
  const sport = sports[sportId], name = String(rawName || "").slice(0, 120);
  if (!sport || !name) notFound();
  const board = datasets[sportId];
  let events = (board.events || []).filter((event) =>
    clean(event.title).includes(clean(name)) || event.participants?.some((person) => clean(person.name) === clean(name)),
  );
  const standing = (board.tables || []).flatMap((group) => group.rows.map((row, index) => ({group:group.name,position:index+1,row}))).find((entry) => clean(entry.row[0]) === clean(name));
  const isDriver = sportId === "f1" && f1Results.drivers.some((row) => clean(row[1]) === clean(name));
  const isConstructor = sportId === "f1" && f1Results.constructors.some((row) => clean(row[1]) === clean(name));
  const driver = isDriver && f1Results.drivers.find((row) => clean(row[1]) === clean(name));
  const constructor = isConstructor && f1Results.constructors.find((row) => clean(row[1]) === clean(name));
  if (isDriver || isConstructor) {
    const raceResults = f1Results.results.flatMap((race) =>
      race.rows
        .filter((row) => clean(isDriver ? row[1] : row[2]) === clean(name))
        .map((row) => ({
          id: "f1-profile-" + race.round + "-" + row[1],
          date: race.date,
          title: race.title,
          status: isDriver ? row[3] : "Race result",
          score: "P" + row[0] + " · " + row[4] + " pts",
          context: isDriver ? row[2] : row[1],
          url: sport.url,
        })),
    );
    const existingIds = new Set(events.map((event) => event.id));
    events = [...events, ...raceResults.filter((event) => !existingIds.has(event.id))].sort((a,b)=>b.date.localeCompare(a.date));
  }
  const rider = sportId === "motogp" && riders.find((item) => clean(item.name) === clean(name));
  let photo;
  if (isDriver) photo = Object.entries(drivers).find(([key]) => clean(name).includes(key))?.[1];
  else if (isConstructor) photo = constructors[name];
  else if (rider) photo = rider.img;
  else if (sportId === "boxing") photo = boxers[name];
  else photo = events.flatMap((event) => event.participants || []).find((person) => clean(person.name) === clean(name))?.image || standing?.row[5];

  const isEsport = sport.type === "esports";
  const teamRecord = standing ? recordFor(name, events, isEsport, standing.row[5]) : recordFor(name, events, isEsport);
  const upcoming = events.filter((event) => event.date.slice(0,10) >= today() && event.status !== "Final");
  const past = events.filter((event) => event.date.slice(0,10) < today() || event.status === "Final");
  const stats = [];
  if (standing) {
    stats.push({label:"League position",value:"#"+standing.position},{label:"Wins",value:standing.row[1]},{label:"Losses",value:standing.row[2]},{label:"Win percentage",value:standing.row[4]});
  }
  if (teamRecord.form.length) stats.push({label:"Recent form",value:teamRecord.form.map((entry)=>entry.result).join(" ")});
  if (isDriver) stats.push({label:"Championship position",value:"#"+driver[0]},{label:"Race wins",value:driver[3]},{label:"Season points",value:driver[4]},{label:"Constructor",value:driver[2]});
  if (isConstructor) stats.push({label:"Championship position",value:"#"+constructor[0]},{label:"Race wins",value:constructor[2]},{label:"Season points",value:constructor[3]});
  if (rider) stats.push({label:"Rider team",value:rider.team},{label:"Upcoming rounds",value:upcoming.length});
  if (sportId === "boxing") stats.push({label:"Upcoming bouts",value:upcoming.length},{label:"Past card listings",value:past.length});
  if (isEsport) stats.push({label:"Matches won",value:teamRecord.wins},{label:"Matches lost",value:teamRecord.losses},{label:"Upcoming matches",value:upcoming.length});
  if (!standing && !isDriver && !isConstructor && !rider && sportId !== "boxing" && !isEsport) stats.push({label:"Upcoming events",value:upcoming.length},{label:"Past events",value:past.length});

  return <main className="profile-page">
    <header><span className="crumb"><Link href={"/sport/"+sportId}>Workspace</Link><b>/</b><strong>{name}</strong></span></header>
    <section className="hero"><div className="profile-heading"><Picture large src={photo} name={name}/><div><div className="eyebrow"><span/>{sport.name} profile</div><h1>{name}</h1><div className="subtitle">{standing?.group || (driver||constructor ? f1Results.season+" season" : rider?.team || sport.name)}</div></div></div></section>
    {stats.length>0&&<section className="box profile-stats"><div className="bar"><h2>Season and recent stats</h2></div><StatGrid items={stats}/>{teamRecord.form.length>0&&<div className="profile-form" aria-label="Recent form">{teamRecord.form.map((entry)=><span title={entry.title} key={entry.id} className={"form-result "+entry.result.toLowerCase()}>{entry.result}</span>)}</div>}</section>}
    <section className="box profile-events"><div className="bar"><h2>Schedule and results</h2></div>{events.length?<ul className="event-list">{events.map((event)=><li className="match profile-match" key={event.id}><time>{new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:event.date.includes("T")?"short":undefined}).format(new Date(event.date))}</time><strong><Link href={"/event/"+sportId+"/"+encodeURIComponent(event.id)+"?date="+encodeURIComponent(event.date.slice(0,10))}>{event.title}</Link></strong><span className="score">{event.score||event.status||"Upcoming"}</span><CalendarLink event={event}/></li>)}</ul>:<p className="empty">No schedule items are currently listed for this profile.</p>}
    {(rider||sportId==="boxing")&&<p className="profile-data-note">The available feed lists rider and fight schedule details, but does not provide complete season standings or win-loss records.</p>}
    <div className="sports-source"><a href={sport.url} target="_blank" rel="noreferrer">Schedule source ↗</a><span>Times shown in your device’s local time zone.</span></div></section>
  </main>;
}
