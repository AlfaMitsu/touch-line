import Link from "next/link";
import {notFound} from "next/navigation";
import {sports} from "@/lib/sports/catalog.mjs";
import {Picture} from "@/components/sport-classifications";
import {CalendarLink} from "@/components/calendar-link";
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
export const dynamic="force-dynamic";
const datasets={nba,nfl,mlb,f1,boxing,motogp,dota2,mlbb,lol,cs2,valorant};
const clean=s=>String(s||"").trim().toLocaleLowerCase();
export async function generateMetadata({searchParams}) {
 const {name}=await searchParams;
 return {title:(name||"Profile")+" · Touchline"};
}
export default async function ProfilePage({searchParams}) {
 const {sport:sportId,name:rawName}=await searchParams;
 const sport=sports[sportId],name=String(rawName||"").slice(0,120);
 if(!sport||!name)notFound();
 const board=datasets[sportId];
 const events=(board.events||[]).filter(e=>clean(e.title).includes(clean(name))||e.participants?.some(p=>clean(p.name)===clean(name)));
 const standing=(board.tables||[]).flatMap(t=>t.rows.map((row,i)=>({group:t.name,position:i+1,row}))).find(x=>clean(x.row[0])===clean(name));
 let photo;
 if(sportId==="f1") photo=Object.entries(drivers).find(([key])=>clean(name).includes(key))?.[1]||constructors[name];
 else if(sportId==="motogp") photo=riders.find(r=>clean(r.name)===clean(name))?.img;
 else if(sportId==="boxing") photo=boxers[name];
 else photo=events.flatMap(e=>e.participants||[]).find(p=>clean(p.name)===clean(name))?.image||standing?.row[5];
 return <main className="profile-page">
  <header><span className="crumb"><Link href={"/sport/"+sportId}>Workspace</Link> <b>/</b> <strong>{name}</strong></span></header>
  <section className="hero"><div className="profile-heading"><Picture large src={photo} name={name}/><div><div className="eyebrow"><span/>{sport.name} profile</div><h1>{name}</h1><div className="subtitle">{standing?standing.group+" · "+standing.position+" in standings":events.length+" listed events"}</div></div></div></section>
  {standing&&<section className="box profile-stats"><div className="bar"><h2>Season standing</h2></div><div className="profile-stat-grid">{standing.row.slice(1,5).map((value,i)=><div key={i}><strong>{value}</strong><small>{["Wins","Losses","Draws","Win %"][i]}</small></div>)}</div></section>}
  <section className="box profile-events"><div className="bar"><h2>Schedule and results</h2></div>{events.length?<ul className="event-list">{events.map(e=><li className="match profile-match" key={e.id}><time>{new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:e.date.includes("T")?"short":undefined}).format(new Date(e.date))}</time><strong>{e.title}</strong><span className="score">{e.score||e.status||"Upcoming"}</span><CalendarLink event={e}/></li>)}</ul>:<p className="empty">No schedule items are currently listed for this profile.</p>}
  <div className="sports-source"><a href={sport.url} target="_blank" rel="noreferrer">Schedule source ↗</a><span>Times shown in your device’s local time zone.</span></div></section>
 </main>
}