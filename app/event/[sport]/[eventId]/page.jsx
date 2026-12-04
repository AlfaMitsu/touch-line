import { notFound } from "next/navigation";
import Link from "next/link";
import { sports } from "@/lib/sports/catalog.mjs";
import { Picture } from "@/components/sport-classifications";
import EventDetail from "@/components/event-detail";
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
const boards={nba,nfl,mlb,f1,boxing,motogp,dota2,mlbb,lol,cs2,valorant};
export async function generateMetadata({params}) {
 const {sport,eventId}=await params;
 const event=boards[sport]?.events?.find(item=>String(item.id)===decodeURIComponent(eventId));
 return {title:(event?.title||"Event details")+" · Touchline"};
}
export default async function EventPage({params,searchParams}) {
 const {sport:sportId,eventId}=await params;
 const {date}=await searchParams;
 const sport=sports[sportId];
 if(!sport)notFound();
 const event=boards[sportId]?.events?.find(item=>String(item.id)===decodeURIComponent(eventId))||null;
 return <main className="event-detail-page">
  <header><span className="crumb"><Link href={sportId==="football"?"/":"/sport/"+sportId}>Workspace</Link><b>/</b><strong>Event details</strong></span></header>
  {event?<section className="hero event-hero"><div><div className="eyebrow"><span/>{sport.name} event</div><h1>{event.title}</h1><p className="subtitle">{event.tournament||event.context||sport.name}</p></div></section>:<section className="hero event-hero"><div><div className="eyebrow"><span/>{sport.name} event</div><h1>Event details</h1><p className="subtitle">Loading event information…</p></div></section>}
  <EventDetail sportId={sportId} sport={sport} eventId={decodeURIComponent(eventId)} date={date||event?.date?.slice(0,10)||""} initialEvent={event}/>
 </main>
}
