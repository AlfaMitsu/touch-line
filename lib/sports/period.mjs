export function shiftDay(day, offset) {
  const d = new Date(day + "T12:00Z");
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
// NFL game weeks run Tuesday through Monday in the league's Eastern time zone.
export function startOfWeek(day) {
  const weekday = new Date(day + "T12:00Z").getUTCDay();
  return shiftDay(day, -((weekday + 5) % 7));
}
export function leagueDay(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date));
}
