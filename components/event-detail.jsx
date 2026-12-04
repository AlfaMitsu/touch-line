"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {Picture} from "./sport-classifications";
import {CalendarLink} from "./calendar-link";
function eventTime(value){return new Intl.DateTimeFormat(undefined,{weekday:"long",year:"numeric",month:"long",day:"numeric",hour:value?.includes("T")?"2-digit":undefined,minute:value?.includes("T")?"2-digit":undefined}).format(new Date(value));}
export default function EventDetail({sportId,sport,eventId,date,initialEvent}){
 const [event,setEvent]=useState(initialEvent),[loading,setLoading]=useState(!initialEvent),[failed,setFailed]=useState(false);
 useEffect(()=>{let active=true;const query=sport.type==="league"&&date?"?date="+encodeURIComponent(date):"";fetch("/api/sport/"+sportId+query).then(r=>r.ok?r.json():Promise.reject()).then(board=>{if(!active)return;const fresh=board.events?.find(item=>String(item.id)===eventId);if(fresh)setEvent(fresh);else if(!initialEvent)setFailed(true);setLoading(false)}).catch(()=>{if(active){setFailed(true);setLoading(false)}});return()=>{active=false}},[sportId,sport.type,eventId,date,initialEvent]);
 if(!event)return <section className="box event-detail-box"><p className="empty">{loading?"Loading event details…":"This event is not in the current feed. Return to the sport schedule to find current listings."}</p><Link className="link" href={sportId==="football"?"/":"/sport/"+sportId}>Back to {sport.name}</Link></section>;
 const pairs=event.participants||[];
 return <div className="event-detail-grid"><section className="box event-detail-box"><div className="bar"><h2>Event information</h2></div>
  {pairs.length===2?<div className="event-matchup">{pairs.map((participant)=><div className="event-side" key={participant.name}><Picture name={participant.name} src={participant.image} large={sportId==="boxing"}/><Link href={`/profile?sport=${sportId}&name=${encodeURIComponent(participant.name)}`}>{participant.name}</Link></div>)}</div>:null}
  {event.score&&<div className="event-final-score">{event.score}</div>}
  <dl className="event-facts"><div><dt>Date and time</dt><dd>{eventTime(event.date)}</dd></div>{event.status&&<div><dt>Status</dt><dd>{event.status}</dd></div>}{event.score&&<div><dt>Result</dt><dd>{event.score}</dd></div>}{event.context&&<div><dt>Venue / stage</dt><dd>{event.context}</dd></div>}{event.tournament&&<div><dt>Tournament</dt><dd>{event.tournament}</dd></div>}</dl>
  <div className="event-actions"><CalendarLink event={event}/>{event.url&&<a className="event-source-link" href={event.url} target="_blank" rel="noreferrer">Open source event ↗</a>}</div>
  <div className="sports-source"><span>{sport.source} · Times shown in your device’s local time zone</span><span>{failed?"Live refresh unavailable · showing saved event":"Event details refreshed from the schedule feed"}</span></div>
 </section><aside className="box event-related"><div className="bar"><h2>About this event</h2></div><p>{event.tournament?"Tournament match from "+event.tournament:event.context?event.context:sport.name+" schedule listing."}</p><Link href={sportId==="football"?"/":"/sport/"+sportId} className="link">Return to {sport.name} schedule</Link></aside></div>
}
