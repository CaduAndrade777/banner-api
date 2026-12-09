import { cookies } from 'next/headers';
import { COOKIE, MAX_AGE, signToken, verifyToken } from './token';

export async function isAuthed() {
  const jar = await cookies();
  return verifyToken(jar.get(COOKIE)?.value);
}

export async function startSession() {
  const jar = await cookies();
  jar.set(COOKIE, await signToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export const unauthorized = () =>
  Response.json({ error: 'Não autorizado' }, { status: 401 });
