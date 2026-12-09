import { del } from '@vercel/blob';
import { db } from '@/lib/db';
import { isAuthed, unauthorized } from '@/lib/auth';
import { parseBanner } from '@/lib/banner';

const removeBlobs = async (urls) => {
  try {
    const list = urls.filter(Boolean);
    if (list.length) await del(list);
  } catch {}
};

export async function PUT(req, { params }) {
  if (!(await isAuthed())) return unauthorized();
  const { id } = await params;
  const { data, error } = parseBanner(await req.json().catch(() => null));
  if (error) return Response.json({ error }, { status: 400 });

  const sql = await db();
  const [old] = await sql`SELECT desktop_url, mobile_url FROM banners WHERE id = ${id}`;
  if (!old) return Response.json({ error: 'Banner não encontrado' }, { status: 404 });

  const [row] = await sql`
    UPDATE banners SET
      title = ${data.title}, alt = ${data.alt}, link_url = ${data.link_url},
      desktop_url = ${data.desktop_url}, mobile_url = ${data.mobile_url},
      position = ${data.position}, active = ${data.active},
      starts_at = ${data.starts_at}, ends_at = ${data.ends_at}
    WHERE id = ${id}
    RETURNING *`;

  // apaga do Blob as imagens que foram trocadas
  await removeBlobs([
    old.desktop_url !== data.desktop_url && old.desktop_url,
    old.mobile_url !== data.mobile_url && old.mobile_url,
  ]);
  return Response.json({ banner: row });
}

export async function DELETE(_req, { params }) {
  if (!(await isAuthed())) return unauthorized();
  const { id } = await params;
  const sql = await db();
  const [old] = await sql`DELETE FROM banners WHERE id = ${id} RETURNING desktop_url, mobile_url`;
  if (!old) return Response.json({ error: 'Banner não encontrado' }, { status: 404 });
  await removeBlobs([old.desktop_url, old.mobile_url]);
  return Response.json({ ok: true });
}
