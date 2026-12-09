// Compativel com Edge (usado no middleware) - nao importar bcrypt nem next/headers aqui.
import { SignJWT, jwtVerify } from 'jose';

export const COOKIE = 'banner_session';
export const MAX_AGE = 60 * 60 * 8; // 8 horas

const key = () => new TextEncoder().encode(process.env.JWT_SECRET);

export function signToken() {
  return new SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
}

export async function verifyToken(token) {
  if (!token || !process.env.JWT_SECRET) return false;
  try {
    await jwtVerify(token, key());
    return true;
  } catch {
    return false;
  }
}
