import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { aInstante, sumarDias } from '@/lib/tiempo';
import { crearCita, respuestaError, ErrorApp } from '@/lib/citas';

export const dynamic = 'force-dynamic';

const CAMPOS = '*, pacientes(id, nombre, telefono, paquete, usadas, nota)';

// GET /api/admin/citas?desde=2026-12-21&hasta=2026-12-27
// Devuelve las citas de esas fechas, las reservas en línea de los últimos 7 días
// y lo que hay que enviar hoy por WhatsApp (recordatorios, seguimientos, reagendar).
export async function GET(req) {
  try {
    const p = req.nextUrl.searchParams;
    const desde = p.get('desde');
    const hasta = p.get('hasta') || desde;
    if (!desde) throw new ErrorApp(400, 'Falta la fecha.');

    const ahora = Date.now();
    const hace7 = new Date(ahora - 7 * 864e5).toISOString();
    const en2 = new Date(ahora + 2 * 864e5).toISOString();

    const [semana, recientes, pendientes] = await Promise.all([
      db()
        .from('citas')
        .select(CAMPOS)
        .gte('inicio', aInstante(desde, '00:00').toISOString())
        .lt('inicio', aInstante(sumarDias(hasta, 1), '00:00').toISOString())
        .order('inicio'),
      db()
        .from('citas')
        .select(CAMPOS)
        .eq('origen', 'en_linea')
        .gte('creado', hace7)
        .order('creado', { ascending: false })
        .limit(30),
      // Citas de los últimos 7 días y próximos 2: de aquí sale la bandeja "Por enviar".
      db().from('citas').select(CAMPOS).gte('inicio', hace7).lt('inicio', en2).order('inicio'),
    ]);
    for (const r of [semana, recientes, pendientes]) if (r.error) throw r.error;

    return NextResponse.json({ citas: semana.data, recientes: recientes.data, cercanas: pendientes.data });
  } catch (e) {
    return respuestaError(e);
  }
}

// POST /api/admin/citas  (el fisio agenda desde el panel)
// { pacienteId | nombre + telefono, servicio, fecha, hora, nota }
export async function POST(req) {
  try {
    const b = await req.json().catch(() => ({}));
    const { cita, paciente } = await crearCita({
      pacienteId: b.pacienteId || null,
      nombre: b.nombre,
      telefono: b.telefono,
      servicioId: b.servicio,
      fecha: b.fecha,
      hora: b.hora,
      nota: b.nota,
      origen: 'panel',
      publico: false,
    });
    return NextResponse.json({ ok: true, cita: { ...cita, pacientes: paciente } });
  } catch (e) {
    return respuestaError(e);
  }
}
