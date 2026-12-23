import { db } from './db';
import { HORARIO, DIAS_BLOQUEADOS, REGLAS, servicioPorId } from './config';
import { aInstante, diaSemana, hoyLocal, hhmm, minutos, sumarDias } from './tiempo';

/** Citas activas entre dos fechas locales (incluye ambas). */
async function citasActivas(desde, hasta) {
  const { data, error } = await db()
    .from('citas')
    .select('inicio, duracion')
    .neq('estado', 'cancelada')
    .gte('inicio', aInstante(sumarDias(desde, -1), '00:00').toISOString())
    .lt('inicio', aInstante(sumarDias(hasta, 1), '00:00').toISOString());
  if (error) throw error;
  return data.map((c) => {
    const ini = new Date(c.inicio).getTime();
    return [ini, ini + (c.duracion + REGLAS.limpiezaMin) * 60000];
  });
}

/** Horarios libres de un día para una duración, dadas las citas ocupadas. */
function libresDelDia(fecha, duracion, ocupadas, { publico }) {
  const rango = HORARIO[diaSemana(fecha)];
  if (!rango || DIAS_BLOQUEADOS.includes(fecha)) return [];
  const minimo = publico ? Date.now() + REGLAS.anticipacionMin * 60000 : 0;
  const libres = [];
  for (let m = minutos(rango[0]); m + duracion <= minutos(rango[1]); m += REGLAS.pasoMin) {
    const ini = aInstante(fecha, hhmm(m)).getTime();
    if (ini < minimo) continue;
    const fin = ini + (duracion + REGLAS.limpiezaMin) * 60000;
    if (ocupadas.some(([a, b]) => ini < b && fin > a)) continue;
    libres.push(hhmm(m));
  }
  return libres;
}

/** Disponibilidad pública de los próximos días para un servicio. */
export async function disponibilidad(servicioId) {
  const s = servicioPorId(servicioId);
  if (!s) return [];
  const hoy = hoyLocal();
  const hasta = sumarDias(hoy, REGLAS.diasVisibles - 1);
  const ocupadas = await citasActivas(hoy, hasta);
  const dias = [];
  for (let i = 0; i < REGLAS.diasVisibles; i++) {
    const fecha = sumarDias(hoy, i);
    if (!HORARIO[diaSemana(fecha)]) continue; // días cerrados no se muestran
    dias.push({ fecha, horas: libresDelDia(fecha, s.min, ocupadas, { publico: true }) });
  }
  return dias;
}

/** ¿Sigue libre este horario? (se revisa justo antes de guardar) */
export async function horarioLibre(fecha, hora, duracion, { publico }) {
  const hoy = hoyLocal();
  if (publico && (fecha < hoy || fecha > sumarDias(hoy, REGLAS.diasVisibles - 1))) return false;
  const ocupadas = await citasActivas(fecha, fecha);
  return libresDelDia(fecha, duracion, ocupadas, { publico }).includes(hora);
}
