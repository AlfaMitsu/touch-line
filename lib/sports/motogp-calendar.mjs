// Published 25 September 2026. Dates refer to the Grand Prix race day.
export const calendarSource =
  "https://www.motogp.com/en/news/2026/01/16/kalender-motogp-2027-resmi-diumumkan/1092589";
export const announced = [
  ["03-07", "Thailand", "Buriram"],
  ["03-14", "Qatar", "Lusail"],
  ["04-04", "Brazil", "Goiânia"],
  ["04-11", "Argentina", "Buenos Aires"],
  ["04-25", "USA", "Austin"],
  ["05-09", "Spain", "Jerez"],
  ["05-16", "France", "Le Mans"],
  ["05-30", "Italy", "Mugello"],
  ["06-13", "Catalonia", "Barcelona"],
  ["06-27", "Netherlands", "Assen"],
  ["07-11", "Germany", "Sachsenring"],
  ["07-18", "Czechia", "Brno"],
  ["08-15", "Great Britain", "Silverstone"],
  ["08-29", "Austria", "Spielberg"],
  ["09-12", "San Marino", "Misano"],
  ["09-19", "Aragon", "MotorLand"],
  ["10-03", "Portugal", "Portimão"],
  ["10-17", "Japan", "Motegi"],
  ["10-24", "Malaysia", "Sepang"],
  ["10-31", "Indonesia", "Mandalika"],
  ["11-14", "Australia", "Adelaide"],
  ["11-28", "Valencia", "Cheste"],
].map(([day, name, circuit]) => ({
  id: "2027-" + day,
  date: "2027-" + day,
  title: name + " Grand Prix",
  context: circuit,
  url: calendarSource,
}));
