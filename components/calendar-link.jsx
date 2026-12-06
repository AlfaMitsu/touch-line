"use client";

function escapeIcs(value = "") {
 return String(value).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}
function foldIcsLine(line) {
 const chunks = [];
 let current = "";
 let bytes = 0;
 for (const char of line) {
  const size = new TextEncoder().encode(char).length;
  if (bytes + size > 74) {
   chunks.push(current);
   current = " " + char;
   bytes = 1 + size;
  } else {
   current += char;
   bytes += size;
  }
 }
 chunks.push(current);
 return chunks.join("\r\n");
}
function utcStamp(date) {
 return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}
function dateOnlyStamp(value) {
 return String(value).slice(0, 10).replace(/-/g, "");
}
function plusCalendarDay(value) {
 const date = new Date(dateOnlyStamp(value) + "T00:00:00Z");
 date.setUTCDate(date.getUTCDate() + 1);
 return date.toISOString().slice(0, 10).replace(/-/g, "");
}
function googleStamp(value, isAllDay) {
 if (isAllDay) return dateOnlyStamp(value);
 return utcStamp(new Date(value));
}
function makeIcs(event) {
 const allDay = /^\d{4}-\d{2}-\d{2}$/.test(event.date);
 const start = new Date(event.date);
 const end = allDay ? null : new Date(start.getTime() + 2 * 60 * 60 * 1000);
 const uid = encodeURIComponent(String(event.id || event.title)).replace(/%/g, "-") + "@touchline";
 const description = [event.score && "Result: " + event.score, event.status && "Status: " + event.status, event.context, event.tournament, event.url && "Source: " + event.url].filter(Boolean).join("\n");
 const lines = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "PRODID:-//Touchline//Sports Event Calendar//EN",
  "CALSCALE:GREGORIAN",
  "METHOD:PUBLISH",
  "BEGIN:VEVENT",
  "UID:" + escapeIcs(uid),
  "DTSTAMP:" + utcStamp(new Date()),
  allDay ? "DTSTART;VALUE=DATE:" + dateOnlyStamp(event.date) : "DTSTART:" + utcStamp(start),
  allDay ? "DTEND;VALUE=DATE:" + plusCalendarDay(event.date) : "DTEND:" + utcStamp(end),
  "SUMMARY:" + escapeIcs(event.title),
  description && "DESCRIPTION:" + escapeIcs(description),
  event.context && "LOCATION:" + escapeIcs(event.context),
  event.url && "URL:" + event.url,
  "END:VEVENT",
  "END:VCALENDAR"
 ].filter(Boolean);
 return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}
export function CalendarLink({event}) {
 const start=new Date(event.date);
 const allDay=/^\d{4}-\d{2}-\d{2}$/.test(event.date);
 const end=allDay?plusCalendarDay(event.date):utcStamp(new Date(start.getTime()+2*60*60*1000));
 const href="https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent(event.title)+"&dates="+googleStamp(event.date,allDay)+"/"+end+"&details="+encodeURIComponent([event.score,event.context,event.url].filter(Boolean).join(" · "));
 function downloadCalendar() {
  const blob = new Blob([makeIcs(event)], {type:"text/calendar;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = (event.title || "touchline-event").replace(/[^a-z0-9-_]+/gi, "-").replace(/^-|-$/g, "") + ".ics";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
 }
 return <div className="calendar-actions"><a className="calendar-link" href={href} target="_blank" rel="noreferrer" aria-label={"Add "+event.title+" to Google Calendar"}>＋ Google Calendar</a><button className="calendar-link calendar-download" type="button" onClick={downloadCalendar} aria-label={"Download "+event.title+" calendar file"}>↓ Download .ics</button></div>
}
