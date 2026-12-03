import {searchIndex} from "@/lib/search-index.mjs";
import {GlobalSearch} from "@/components/global-search";
import "./globals.css";
export const metadata = {
  title: "Touchline · Sports tracker",
  description:
    "Football, North American leagues, motorsport, boxing and esports schedules and results.",
};
export const viewport = { themeColor: "#101211" };
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body><GlobalSearch index={searchIndex}/>{children}</body>
    </html>
  );
}
