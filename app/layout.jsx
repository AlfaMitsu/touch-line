import "./globals.css";
export const metadata = {
  title: "Touchline · Football tracker",
  description:
    "Fixtures, standings, players and transfers across Europe's top five football leagues.",
};
export const viewport = { themeColor: "#101211" };
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
