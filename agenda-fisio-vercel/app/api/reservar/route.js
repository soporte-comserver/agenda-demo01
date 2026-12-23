import { NextResponse } from 'next/server';
import { crearCita, datosCita, respuestaError, ErrorApp } from '@/lib/citas';

export const dynamic = 'force-dynamic';

// POST /api/reservar  (página pública del paciente)
// { servicio, fecha, hora, nombre, telefono, nota, empresa }
export async function POST(req) {
  try {
    const b = await req.json().catch(() => ({}));
    // "empresa" es un campo oculto: si viene lleno, lo llenó un robot.
    if (b.empresa) throw new ErrorApp(400, 'No se pudo registrar la cita.');
    const { cita, paciente } = await crearCita({
      nombre: b.nombre,
      telefono: b.telefono,
      servicioId: b.servicio,
      fecha: b.fecha,
      hora: b.hora,
      nota: b.nota,
      origen: 'en_linea',
      publico: true,
    });
    const d = datosCita(cita, paciente);
    return NextResponse.json({
      ok: true,
      cita: { nombre: paciente.nombre, nombreCorto: d.nombreCorto, servicio: d.servicio, fecha: d.fecha, hora: d.hora },
    });
  } catch (e) {
    return respuestaError(e);
  }
}
