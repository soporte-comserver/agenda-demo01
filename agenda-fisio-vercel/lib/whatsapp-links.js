// Ligas de WhatsApp (wa.me) con el mensaje ya escrito.
// No necesitan API ni costo: abren WhatsApp y el fisio solo presiona "Enviar".
import { BIENVENIDA, CONSULTORIO, MENSAJES, servicioPorId } from './config';

const ZONA = 'America/Mexico_City';

const textoFecha = (iso) =>
  new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso));
const textoHora = (iso) =>
  new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso));

/** Rellena las {palabras} de una plantilla. */
export function rellenar(plantilla, { cita, paciente, sitio }) {
  const s = cita ? servicioPorId(cita.servicio) : null;
  const v = {
    nombre: String(paciente?.nombre || '').split(' ')[0],
    servicio: s ? s.nombre : cita?.servicio || 'tu sesión',
    dia: cita ? textoFecha(cita.inicio) : '',
    hora: cita ? textoHora(cita.inicio) : '',
    clinica: CONSULTORIO.nombre,
    fisio: CONSULTORIO.fisio,
    direccion: CONSULTORIO.direccion,
    sesion: paciente?.usadas ?? '',
    paquete: paciente?.paquete ?? '',
    sitio: sitio || '',
  };
  return plantilla.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
}

/** Liga wa.me a un número mexicano de 10 dígitos. */
export const waLink = (telefono, texto) =>
  `https://wa.me/52${String(telefono || '').replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(texto)}`;

/** Liga con una de las plantillas de MENSAJES. */
export const waMensaje = (tipo, datos) => waLink(datos.paciente?.telefono, rellenar(MENSAJES[tipo] || MENSAJES.libre, datos));

/** Texto de bienvenida para WhatsApp Business. */
export const textoBienvenida = (sitio) => rellenar(BIENVENIDA, { sitio });
