"use client";
export function CalendarLink({event}) {
 const start=new Date(event.date);
 const end=new Date(start.getTime()+(event.date.includes("T")?2*60*60*1000:24*60*60*1000));
 const stamp=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
 const href="https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent(event.title)+"&dates="+stamp(start)+"/"+stamp(end)+"&details="+encodeURIComponent([event.score,event.context,event.url].filter(Boolean).join(" · "));
 return <a className="calendar-link" href={href} target="_blank" rel="noreferrer" aria-label={"Add "+event.title+" to calendar"}>＋ Calendar</a>
}
