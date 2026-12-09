import { db } from '@/lib/db';
import { isAuthed, unauthorized } from '@/lib/auth';
import { parseBanner } from '@/lib/banner';

export async function GET() {
  if (!(await isAuthed())) return unauthorized();
  const sql = await db();
  const banners = await sql`SELECT * FROM banners ORDER BY position, id`;
  return Response.json({ banners });
}

export async function POST(req) {
  if (!(await isAuthed())) return unauthorized();
  const { data, error } = parseBanner(await req.json().catch(() => null));
  if (error) return Response.json({ error }, { status: 400 });

  const sql = await db();
  // banner novo entra no fim da fila (a ordem se ajusta arrastando no painel)
  const [row] = await sql`
    INSERT INTO banners (title, alt, link_url, desktop_url, mobile_url, position, active, starts_at, ends_at)
    VALUES (${data.title}, ${data.alt}, ${data.link_url}, ${data.desktop_url}, ${data.mobile_url},
            COALESCE((SELECT MAX(position) + 1 FROM banners), 0),
            ${data.active}, ${data.starts_at}, ${data.ends_at})
    RETURNING *`;
  return Response.json({ banner: row }, { status: 201 });
}
