import { NextResponse } from 'next/server';
import { db, tel10 } from '@/lib/db';
import { respuestaError, ErrorApp } from '@/lib/citas';

export const dynamic = 'force-dynamic';

// GET /api/admin/pacientes → lista con última visita y próxima cita
export async function GET() {
  try {
    const { data: pacientes, error } = await db().from('pacientes').select('*').order('nombre');
    if (error) throw error;
    const haceUnAnio = new Date(Date.now() - 365 * 864e5).toISOString();
    const { data: citas, error: e2 } = await db()
      .from('citas')
      .select('paciente_id, inicio, estado')
      .gte('inicio', haceUnAnio)
      .order('inicio');
    if (e2) throw e2;

    const ahora = Date.now();
    const info = {};
    for (const c of citas) {
      const i = (info[c.paciente_id] ||= { ultima: null, proxima: null });
      const t = new Date(c.inicio).getTime();
      if (c.estado === 'asistio' && t <= ahora) i.ultima = c.inicio;
      if (t > ahora && !i.proxima && (c.estado === 'pendiente' || c.estado === 'confirmada')) i.proxima = c.inicio;
    }
    return NextResponse.json({
      pacientes: pacientes.map((p) => ({ ...p, ultima: info[p.id]?.ultima || null, proxima: info[p.id]?.proxima || null })),
    });
  } catch (e) {
    return respuestaError(e);
  }
}

// POST /api/admin/pacientes  { nombre, telefono, paquete, usadas, nota }
export async function POST(req) {
  try {
    const b = await req.json().catch(() => ({}));
    const telefono = tel10(b.telefono);
    if (!b.nombre || telefono.length !== 10) throw new ErrorApp(400, 'Escribe nombre y WhatsApp de 10 dígitos.');
    const { data, error } = await db()
      .from('pacientes')
      .insert({
        nombre: String(b.nombre).trim().slice(0, 120),
        telefono,
        paquete: Math.max(0, parseInt(b.paquete, 10) || 0),
        usadas: Math.max(0, parseInt(b.usadas, 10) || 0),
        nota: String(b.nota || '').slice(0, 300),
      })
      .select()
      .single();
    if (error) {
      if (error.code === '23505') throw new ErrorApp(409, 'Ya existe un paciente con ese WhatsApp.');
      throw error;
    }
    return NextResponse.json({ ok: true, paciente: data });
  } catch (e) {
    return respuestaError(e);
  }
}
