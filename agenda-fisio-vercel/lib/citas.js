import { NextResponse } from 'next/server';
import { db, tel10 } from './db';
import { REGLAS, servicioPorId } from './config';
import { horarioLibre } from './slots';
import { aInstante, rangoBloqueo, textoFecha, textoHora } from './tiempo';

export class ErrorApp extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function respuestaError(e) {
  if (e instanceof ErrorApp) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error(e);
  return NextResponse.json({ error: 'Ocurrió un error. Intenta de nuevo.' }, { status: 500 });
}

const fechaValida = (f) => /^\d{4}-\d{2}-\d{2}$/.test(f || '');
const horaValida = (h) => /^\d{2}:\d{2}$/.test(h || '');

/** Busca al paciente por teléfono o lo crea. */
async function pacientePorTelefono(nombre, telefono, nota) {
  const tel = tel10(telefono);
  if (tel.length !== 10) throw new ErrorApp(400, 'Escribe un WhatsApp de 10 dígitos.');
  const { data: existe, error } = await db().from('pacientes').select('*').eq('telefono', tel).maybeSingle();
  if (error) throw error;
  if (existe) return existe;
  if (!nombre || nombre.trim().length < 3) throw new ErrorApp(400, 'Escribe el nombre completo.');
  const { data, error: e2 } = await db()
    .from('pacientes')
    .insert({ nombre: nombre.trim().slice(0, 120), telefono: tel, nota: (nota || '').slice(0, 300) })
    .select()
    .single();
  if (e2) throw e2;
  return data;
}

/** Evita que un mismo WhatsApp aparte muchos horarios desde la página pública. */
async function revisarLimite(pacienteId) {
  const { count, error } = await db()
    .from('citas')
    .select('id', { count: 'exact', head: true })
    .eq('paciente_id', pacienteId)
    .eq('origen', 'en_linea')
    .in('estado', ['pendiente', 'confirmada'])
    .gte('inicio', new Date().toISOString());
  if (error) throw error;
  if ((count || 0) >= REGLAS.maxPendientes) {
    throw new ErrorApp(409, 'Ya tienes citas próximas agendadas. Si necesitas otra, escríbenos por WhatsApp.');
  }
}

/**
 * Crea una cita.
 * publico = true cuando la reserva viene de la página del paciente
 * (aplica horario, anticipación mínima, días visibles y límite por WhatsApp).
 */
export async function crearCita({ pacienteId, nombre, telefono, servicioId, fecha, hora, nota = '', origen, publico }) {
  const s = servicioPorId(servicioId);
  if (!s) throw new ErrorApp(400, 'Servicio no válido.');
  if (!fechaValida(fecha) || !horaValida(hora)) throw new ErrorApp(400, 'Fecha u hora no válidas.');
  if (publico && !(await horarioLibre(fecha, hora, s.min, { publico: true }))) {
    throw new ErrorApp(409, 'Ese horario se acaba de ocupar. Elige otro, por favor.');
  }

  let paciente;
  if (pacienteId) {
    const { data, error } = await db().from('pacientes').select('*').eq('id', pacienteId).single();
    if (error || !data) throw new ErrorApp(404, 'Paciente no encontrado.');
    paciente = data;
  } else {
    paciente = await pacientePorTelefono(nombre, telefono, nota);
  }
  if (publico) await revisarLimite(paciente.id);

  const inicio = aInstante(fecha, hora);
  const { data: cita, error } = await db()
    .from('citas')
    .insert({
      paciente_id: paciente.id,
      servicio: s.id,
      inicio: inicio.toISOString(),
      duracion: s.min,
      bloqueo: rangoBloqueo(inicio, s.min, REGLAS.limpiezaMin),
      origen,
      visto: !publico, // lo que agenda el propio fisio ya está revisado
      nota: String(nota || '').slice(0, 300),
    })
    .select()
    .single();
  if (error) {
    if (error.code === '23P01') throw new ErrorApp(409, 'Ese horario se empalma con otra cita.');
    throw error;
  }
  return { cita, paciente };
}

/** Textos legibles de una cita. */
export function datosCita(cita, paciente) {
  const s = servicioPorId(cita.servicio);
  return {
    nombreCorto: (paciente.nombre || '').split(' ')[0],
    servicio: s ? s.nombre : cita.servicio,
    fecha: textoFecha(cita.inicio),
    hora: textoHora(cita.inicio),
  };
}
