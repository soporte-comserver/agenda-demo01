import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ESTADOS } from '@/lib/config';
import { respuestaError, ErrorApp } from '@/lib/citas';

// Mensajes que el fisio marca como enviados al tocar un botón de WhatsApp.
const MARCAS = { conf: 'conf_enviada', rec: 'rec_enviado', seg: 'seg_enviado', reag: 'reag_enviado' };

// PATCH /api/admin/citas/:id  { estado?, nota?, visto?, marcar?: 'conf'|'rec'|'seg'|'reag' }
export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const b = await req.json().catch(() => ({}));
    const { data: cita, error } = await db().from('citas').select('*, pacientes(id, usadas)').eq('id', id).single();
    if (error || !cita) throw new ErrorApp(404, 'Cita no encontrada.');

    const cambios = {};
    if (b.nota !== undefined) cambios.nota = String(b.nota).slice(0, 300);
    if (b.visto !== undefined) cambios.visto = Boolean(b.visto);
    if (b.marcar) {
      if (!MARCAS[b.marcar]) throw new ErrorApp(400, 'Marca no válida.');
      cambios[MARCAS[b.marcar]] = new Date().toISOString();
      cambios.visto = true;
    }
    if (b.estado !== undefined) {
      if (!ESTADOS[b.estado]) throw new ErrorApp(400, 'Estado no válido.');
      cambios.estado = b.estado;
      cambios.visto = true;
    }
    if (!Object.keys(cambios).length) return NextResponse.json({ ok: true });

    const { error: e2 } = await db().from('citas').update(cambios).eq('id', id);
    if (e2) {
      if (e2.code === '23P01') throw new ErrorApp(409, 'Ese horario ya lo ocupa otra cita.');
      throw e2;
    }

    // Lleva la cuenta de sesiones del paquete.
    if (cambios.estado && cita.pacientes) {
      const antes = cita.estado === 'asistio';
      const ahora = cambios.estado === 'asistio';
      if (antes !== ahora) {
        const usadas = Math.max(0, (cita.pacientes.usadas || 0) + (ahora ? 1 : -1));
        await db().from('pacientes').update({ usadas }).eq('id', cita.pacientes.id);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return respuestaError(e);
  }
}

// DELETE /api/admin/citas/:id
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    const { error } = await db().from('citas').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return respuestaError(e);
  }
}
