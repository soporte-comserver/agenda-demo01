import { NextResponse } from 'next/server';
import { db, tel10 } from '@/lib/db';
import { respuestaError, ErrorApp } from '@/lib/citas';

// PATCH /api/admin/pacientes/:id  { nombre?, telefono?, paquete?, usadas?, nota? }
export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const b = await req.json().catch(() => ({}));
    const cambios = {};
    if (b.nombre !== undefined) cambios.nombre = String(b.nombre).trim().slice(0, 120);
    if (b.telefono !== undefined) {
      cambios.telefono = tel10(b.telefono);
      if (cambios.telefono.length !== 10) throw new ErrorApp(400, 'El WhatsApp debe tener 10 dígitos.');
    }
    if (b.paquete !== undefined) cambios.paquete = Math.max(0, parseInt(b.paquete, 10) || 0);
    if (b.usadas !== undefined) cambios.usadas = Math.max(0, parseInt(b.usadas, 10) || 0);
    if (b.nota !== undefined) cambios.nota = String(b.nota).slice(0, 300);
    const { error } = await db().from('pacientes').update(cambios).eq('id', id);
    if (error) {
      if (error.code === '23505') throw new ErrorApp(409, 'Ya existe un paciente con ese WhatsApp.');
      throw error;
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return respuestaError(e);
  }
}

// DELETE /api/admin/pacientes/:id  (borra también sus citas)
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    const { error } = await db().from('pacientes').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return respuestaError(e);
  }
}
