// Datos del consultorio. Edita este archivo para cada cliente.
// No pongas aquí contraseñas ni claves: este archivo también llega al navegador.

export const CONSULTORIO = {
  nombre: 'Fisio Activa',
  fisio: 'Lic. Ana Torres',
  direccion: 'Av. Ejemplo 123, Col. Centro, CDMX',
  telefono: '56 6040 9621',
  whatsapp: '5660409621', // WhatsApp Business del consultorio, 10 dígitos (sin +52)
  iniciales: 'FA',
};

// Servicios que el paciente puede reservar. "min" es la duración en minutos.
export const SERVICIOS = [
  { id: 'valoracion', nombre: 'Valoración inicial', min: 60, desc: 'Primera visita: revisión y plan de tratamiento' },
  { id: 'rehabilitacion', nombre: 'Rehabilitación', min: 50, desc: 'Ejercicio terapéutico y recuperación' },
  { id: 'masaje', nombre: 'Masaje terapéutico', min: 50, desc: 'Alivio de tensión y dolor muscular' },
  { id: 'puncion', nombre: 'Punción seca', min: 40, desc: 'Para puntos gatillo y contracturas' },
  { id: 'electro', nombre: 'Electroterapia', min: 40, desc: 'Corrientes para dolor e inflamación' },
  { id: 'domicilio', nombre: 'Sesión a domicilio', min: 60, desc: 'Te visitamos en casa' },
];

// Horario por día de la semana (0 = domingo … 6 = sábado). null = cerrado.
export const HORARIO = {
  0: null,
  1: ['08:00', '20:00'],
  2: ['08:00', '20:00'],
  3: ['08:00', '20:00'],
  4: ['08:00', '20:00'],
  5: ['08:00', '20:00'],
  6: ['09:00', '14:00'],
};

// Días con descanso o vacaciones (AAAA-MM-DD). No se pueden reservar.
export const DIAS_BLOQUEADOS = ['2026-12-25', '2027-01-01'];

export const REGLAS = {
  limpiezaMin: 10,       // minutos libres después de cada sesión
  anticipacionMin: 180,  // el paciente no puede reservar con menos de 3 horas
  diasVisibles: 14,      // cuántos días hacia adelante se pueden reservar
  pasoMin: 30,           // cada cuánto se ofrecen horarios (8:00, 8:30, 9:00…)
  maxPendientes: 2,      // citas futuras en línea que puede tener un mismo WhatsApp
};

export const ESTADOS = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmó',
  asistio: 'Asistió',
  falto: 'No asistió',
  cancelada: 'Cancelada',
};

// Mensajes que el fisio envía a mano con los botones de WhatsApp del panel.
// Palabras disponibles: {nombre} {servicio} {dia} {hora} {clinica} {fisio} {direccion} {sesion} {paquete} {sitio}
export const MENSAJES = {
  confirmar:
    'Hola {nombre}, te saluda {fisio} de {clinica}. Recibí tu reserva de {servicio} para el {dia} a las {hora}\n¡Tu cita está confirmada!\nDirección: {direccion}\nSi necesitas cambiarla, responde este mensaje.',
  recordatorio:
    'Hola {nombre}, te recuerdo tu cita de {servicio} el {dia} a las {hora} en {clinica}. Trae ropa cómoda y llega 5 minutos antes. ¿Me confirmas tu asistencia?',
  seguimiento:
    'Hola {nombre}, ¿cómo te sentiste después de tu sesión? Recuerda hacer tus ejercicios en casa como los vimos. Llevas {sesion} de {paquete} sesiones. Cualquier molestia, escríbeme. {fisio}',
  reagendar:
    'Hola {nombre}, te extrañé en tu cita del {dia}. ¿Te gustaría reagendar? Puedes elegir un nuevo horario aquí: {sitio}',
  libre: 'Hola {nombre}, ',
};

// Mensaje para configurar en WhatsApp Business (Mensaje de bienvenida / de ausencia).
export const BIENVENIDA =
  'Hola, gracias por escribir a {clinica}. En este momento estoy atendiendo a un paciente.\n\nPuedes ver mi disponibilidad y agendar tu cita aquí en un minuto: {sitio}\n\nTe respondo en cuanto termine. {fisio}';

export const servicioPorId = (id) => SERVICIOS.find((s) => s.id === id);
