// Resolve newly listed opponents against the publisher's fighter profile.
export async function GET(request) {
  const name = new URL(request.url).searchParams.get("name") || "";
  if (!name || name.length > 80) return new Response(null, { status: 404 });
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  try {
    const r = await fetch("https://www.boxingscene.com/fighters/" + slug, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5000),
    });
    if (r.ok) {
      const html = await r.text(),
        tag = html.match(/<meta property="og:image" content="([^"]+)"/);
      if (tag) {
        const src = new URL(tag[1]).searchParams.get("src");
        if (src && /^https:\/\/photo\d*\.boxingscene\.com\/uploads\//.test(src))
          return Response.redirect(src, 302);
      }
    }
  } catch {}
  return new Response(null, { status: 404 });
}
