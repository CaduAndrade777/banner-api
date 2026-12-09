import bcrypt from 'bcryptjs';
import { startSession } from '@/lib/auth';

export async function POST(req) {
  const { username, password } = await req.json().catch(() => ({}));

  let passOk = false;
  try {
    passOk = await bcrypt.compare(String(password ?? ''), process.env.ADMIN_PASSWORD_HASH ?? '');
  } catch {}
  const userOk = typeof username === 'string' && username === process.env.ADMIN_USER;

  if (!userOk || !passOk) {
    await new Promise((r) => setTimeout(r, 500)); // atrasa tentativas de forca bruta
    return Response.json({ error: 'Usuário ou senha incorretos' }, { status: 401 });
  }

  await startSession();
  return Response.json({ ok: true });
}
