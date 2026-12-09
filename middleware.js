import { NextResponse } from 'next/server';
import { COOKIE, verifyToken } from './lib/token';

// Protege as paginas do painel. As rotas /api/admin/* tambem checam a sessao por conta propria.
export async function middleware(req) {
  if (await verifyToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  return NextResponse.redirect(new URL('/login', req.url));
}

export const config = { matcher: ['/admin/:path*'] };
