import { NextResponse } from 'next/server';
import { disponibilidad } from '@/lib/slots';
import { respuestaError } from '@/lib/citas';

export const dynamic = 'force-dynamic';

// GET /api/disponibilidad?servicio=rehabilitacion
// → { dias: [{ fecha: "2026-12-16", horas: ["08:00", "08:30", …] }, …] }
export async function GET(req) {
  try {
    const servicio = req.nextUrl.searchParams.get('servicio');
    const dias = await disponibilidad(servicio);
    return NextResponse.json({ dias }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return respuestaError(e);
  }
}
