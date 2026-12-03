import Link from "next/link";
import {notFound} from "next/navigation";
import {readFile} from "node:fs/promises";
import {sports} from "@/lib/sports/catalog.mjs";
import {Picture} from "@/components/sport-classifications";
import {CalendarLink} from "@/components/calendar-link";
export const dynamic="force-dynamic";
const clean=s=>String(s||"").trim().toLocaleLowerCase();
export async function generateMetadata({searchParams}) {
 const {name}=await searchParams;
 return {title:(name||"Profile")+" · Touchline"};
}
export default async function ProfilePage({searchParams}) {
 const {sport:sportId,name:rawName}=await searchParams;
 const sport=sports[sportId],name=String(rawName||"").slice(0,120);
 if(!sport||!name)notFound();
 const board=JSON.parse(await readFile(process.cwd()+"/data/sports/"+sportId+".json","utf8"));
 const events=(board.events||[]).filter(e=>clean(e.title).includes(clean(name))||e.participants?.some(p=>clean(p.name)===clean(name)));
 const standing=(board.tables||[]).flatMap(t=>t.rows.map((row,i)=>({group:t.name,position:i+1,row}))).find(x=>clean(x.row[0])===clean(name));
 const people=async file=>JSON.parse(await readFile(process.cwd()+"/data/people/"+file+".json","utf8").catch(()=>"{ }"));
 let photo;
 if(sportId==="f1"){
  const [drivers,constructors]=await Promise.all([people("drivers"),people("constructors")]);
  photo=Object.entries(drivers).find(([key])=>clean(name).includes(key))?.[1]||constructors[name];
 }else if(sportId==="motogp"){
  const riders=await people("motogp");photo=riders.find(r=>clean(r.name)===clean(name))?.img;
 }else if(sportId==="boxing"){const boxers=await people("boxing");photo=boxers[name];}
 else photo=events.flatMap(e=>e.participants||[]).find(p=>clean(p.name)===clean(name))?.image||standing?.row[5];
 return <main className="profile-page">
  <header><span className="crumb"><Link href={"/sport/"+sportId}>Workspace</Link> <b>/</b> <strong>{name}</strong></span></header>
  <section className="hero"><div className="profile-heading"><Picture large src={photo} name={name}/><div><div className="eyebrow"><span/>{sport.name} profile</div><h1>{name}</h1><div className="subtitle">{standing?standing.group+" · "+standing.position+" in standings":events.length+" listed events"}</div></div></div></section>
  {standing&&<section className="box profile-stats"><div className="bar"><h2>Season standing</h2></div><div className="profile-stat-grid">{standing.row.slice(1,5).map((value,i)=><div key={i}><strong>{value}</strong><small>{["Wins","Losses","Draws","Win %"][i]}</small></div>)}</div></section>}
  <section className="box profile-events"><div className="bar"><h2>Schedule and results</h2></div>{events.length?<ul className="event-list">{events.map(e=><li className="match profile-match" key={e.id}><time>{new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:e.date.includes("T")?"short":undefined}).format(new Date(e.date))}</time><strong>{e.title}</strong><span className="score">{e.score||e.status||"Upcoming"}</span><CalendarLink event={e}/></li>)}</ul>:<p className="empty">No schedule items are currently listed for this profile.</p>}
  <div className="sports-source"><a href={sport.url} target="_blank" rel="noreferrer">Schedule source ↗</a><span>Times shown in your device’s local time zone.</span></div></section>
 </main>
}
