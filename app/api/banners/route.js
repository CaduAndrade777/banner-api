import { db } from '@/lib/db';

// API PUBLICA consumida pelo site: GET /api/banners
const cors = {
  'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

export async function GET() {
  const sql = await db();
  const rows = await sql`
    SELECT id, alt, link_url, desktop_url, mobile_url
    FROM banners
    WHERE active
      AND (starts_at IS NULL OR starts_at <= now())
      AND (ends_at   IS NULL OR ends_at   >  now())
    ORDER BY position, id`;

  const banners = rows.map((r) => ({
    id: r.id,
    alt: r.alt,
    link: r.link_url,
    desktop: r.desktop_url,
    mobile: r.mobile_url,
  }));

  return Response.json(
    { banners },
    {
      headers: {
        ...cors,
        // cache na CDN por 1 min; mudancas do marketing aparecem em ate ~1 min
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    },
  );
}
