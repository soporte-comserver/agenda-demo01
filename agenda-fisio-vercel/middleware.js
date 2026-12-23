import { NextResponse } from 'next/server';
import { COOKIE, sesionValida } from './lib/auth';

// Protege el panel del fisioterapeuta y sus rutas de API.
export async function middleware(req) {
  const ok = await sesionValida(req.cookies.get(COOKIE)?.value);
  if (ok) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Sesión no válida' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/panel/:path*', '/api/admin/:path*'],
};
