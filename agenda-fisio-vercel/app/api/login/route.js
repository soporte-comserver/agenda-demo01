import { NextResponse } from 'next/server';
import { COOKIE, tokenEsperado } from '@/lib/auth';

export async function POST(req) {
  const { password } = await req.json().catch(() => ({}));
  const token = await tokenEsperado();
  if (!token) {
    return NextResponse.json({ error: 'Faltan ADMIN_PASSWORD o SESSION_SECRET en la configuración.' }, { status: 500 });
  }
  // Pequeña pausa para frenar intentos repetidos.
  await new Promise((r) => setTimeout(r, 400));
  if (!password || password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Contraseña incorrecta.' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
