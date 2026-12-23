import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

// GET /api/salud
// Vercel la llama una vez al día (vercel.json) para que el proyecto gratuito
// de Supabase no se pause por falta de uso. También sirve para revisar que todo esté conectado.
export async function GET() {
  try {
    const { error } = await db().from('citas').select('id', { head: true, count: 'exact' }).limit(1);
    if (error) throw error;
    return NextResponse.json({ ok: true, hora: new Date().toISOString() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false, error: 'Sin conexión a la base de datos' }, { status: 500 });
  }
}
