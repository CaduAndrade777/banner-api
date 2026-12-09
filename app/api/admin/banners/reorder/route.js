import { db } from '@/lib/db';
import { isAuthed, unauthorized } from '@/lib/auth';

// Recebe a lista de ids na nova ordem e grava a posicao (1, 2, 3...).
export async function PUT(req) {
  if (!(await isAuthed())) return unauthorized();

  const { ids } = (await req.json().catch(() => null)) ?? {};
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every(Number.isInteger)) {
    return Response.json({ error: 'Lista inválida' }, { status: 400 });
  }

  const sql = await db();
  await sql`
    UPDATE banners b SET position = v.pos
    FROM unnest(${ids}::int[]) WITH ORDINALITY AS v(id, pos)
    WHERE b.id = v.id`;

  return Response.json({ ok: true });
}
