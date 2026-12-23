// Fechas y horas en la zona del consultorio (Ciudad de México por defecto).
// Las fechas se manejan como texto "AAAA-MM-DD" y las horas como "HH:MM".

export const ZONA = 'America/Mexico_City';
const OFFSET = () => process.env.TZ_OFFSET || '-06:00';

const pad = (n) => String(n).padStart(2, '0');

export const minutos = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
};
export const hhmm = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

/** Instante real (Date) de una fecha y hora locales del consultorio. */
export const aInstante = (fecha, hora) => new Date(`${fecha}T${hora}:00${OFFSET()}`);

/** Fecha local de hoy en el consultorio, "AAAA-MM-DD". */
export const hoyLocal = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export const sumarDias = (fecha, n) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** 0 = domingo … 6 = sábado */
export const diaSemana = (fecha) => new Date(`${fecha}T12:00:00Z`).getUTCDay();

/** Fecha y hora locales de un instante. */
export const partesLocales = (instante) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date(instante)).map((x) => [x.type, x.value])
  );
  return { fecha: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
};

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** "martes 16 de diciembre" */
export const textoFecha = (instante) =>
  new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(instante));
export const textoFechaCap = (instante) => cap(textoFecha(instante));

/** "10:00 a.m." */
export const textoHora = (instante) =>
  new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(instante));

/** Rango de bloqueo para Postgres: "[inicio,fin)" incluyendo tiempo de limpieza. */
export const rangoBloqueo = (inicio, duracion, limpieza) => {
  const fin = new Date(inicio.getTime() + (duracion + limpieza) * 60000);
  return `[${inicio.toISOString()},${fin.toISOString()})`;
};
