# Touchline

A sports tracker for European football, NBA, NFL, MLB, Formula 1, MotoGP, boxing and five esports titles. Built with Next.js App Router, React, Tailwind CSS and shadcn/ui components.

Run `npm ci` and `npm run dev` for local development. Use `npm run build` and `npm start` for production.

Match scores, standings and selected club squads refresh from ESPN. Transfers refresh from The Guardian. Bundled snapshots provide fallback data, and the watchlist is stored in the browser.

The sport selector opens each competition at a shareable URL. North American leagues use ESPN scoreboards and standings, Formula 1 uses Jolpica, MotoGP uses its results service and published calendar, boxing uses the Cageside fight calendar, and esports uses GosuGamers match listings. Pages include dated snapshots for provider outages.

[Open Touchline](https://alfamitsu-touchline.vercel.app)
