# Agenda Fisio · reservas en línea + WhatsApp Business

Sistema de citas para un consultorio de fisioterapia, listo para publicarse gratis en **Vercel**.
Desarrollado por **COMSERVER** (www.comserver.com.mx · soporte@comserver.com.mx · 55 3210 9989).

## Cómo funciona

```
1. El paciente escribe al WhatsApp Business del consultorio
        ↓
2. WhatsApp Business responde solo con un saludo y la liga de la agenda
        ↓
3. El paciente abre la liga, ve los horarios libres y reserva (servicio, día y hora)
        ↓
4. La cita aparece al instante en el panel del fisioterapeuta como "Nueva"
        ↓
5. El fisio toca "Confirmar" → se abre WhatsApp con el mensaje escrito → presiona Enviar
```

No usa la API de Meta: no hay plantillas que aprobar ni costo por mensaje. Los mensajes los envía el
fisioterapeuta desde su propio WhatsApp con un toque.

### Página del paciente (`/`)
- Elige servicio, día y hora; solo ve horarios realmente libres.
- Escribe su nombre y WhatsApp, sin crear cuenta.
- Al terminar, puede avisar al consultorio por WhatsApp con un mensaje ya escrito.

### Panel del fisioterapeuta (`/panel`, con contraseña)
- **Reservas nuevas:** se marcan como "Nueva", suenan y aparecen en el título de la pestaña.
  El panel revisa cada 30 segundos.
- **Reservas en línea:** quién reservó en los últimos 7 días, cuándo reservó, servicio, fecha y motivo.
- **Agenda semanal y del día** con el estado de cada cita (pendiente, confirmó, asistió, no asistió,
  cancelada) y el conteo del paquete de sesiones.
- **Botones de WhatsApp** con el mensaje ya escrito: Confirmar, Recordatorio, Seguimiento,
  Ofrecer otra fecha y Escribir. Al tocarlos queda marcado "enviado".
- **Por enviar en WhatsApp:** lista del día con confirmaciones pendientes, recordatorios para mañana,
  seguimientos y pacientes que faltaron.
- **Pacientes:** paquete, última visita, próxima cita y botón de WhatsApp.
- **WhatsApp Business:** el mensaje de bienvenida ya escrito con la liga, listo para copiar.

### Reglas de la agenda (se cambian en `lib/config.js`)
Horario por día, días de descanso, 10 minutos de limpieza entre sesiones, mínimo 3 horas de
anticipación, 14 días visibles y máximo 2 citas próximas por WhatsApp desde la página pública.
La base de datos impide que haya dos citas en el mismo horario, aunque dos pacientes reserven al mismo tiempo.

---

## Instalación paso a paso

Necesitas cuentas gratuitas en **GitHub**, **Vercel** y **Supabase**. Tiempo aproximado: 30 minutos.

### 1. Personaliza el consultorio
Edita `lib/config.js`:
- `CONSULTORIO`: nombre, fisioterapeuta, dirección, teléfono y **WhatsApp Business** (10 dígitos).
- `SERVICIOS`: nombre, duración y descripción.
- `HORARIO` y `DIAS_BLOQUEADOS`.
- `MENSAJES`: los textos de los botones de WhatsApp.
- `BIENVENIDA`: el texto del mensaje automático.

### 2. Base de datos en Supabase
1. Entra a supabase.com → **New project**. En región elige **East US (North Virginia)**,
   que es la misma región donde corre el proyecto en Vercel (`iad1`), para que responda más rápido.
2. Ve a **SQL Editor → New query**, pega todo `supabase/schema.sql` y presiona **Run**.
   (Si ya habías corrido la versión anterior, córrelo de nuevo: solo agrega las columnas nuevas.)
3. En **Project Settings → API** copia la **Project URL** y la clave **service_role** (es secreta).

### 3. Sube el código a GitHub
```bash
git init
git add .
git commit -m "Agenda Fisio"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/agenda-fisio.git
git push -u origin main
```

### 4. Publica en Vercel (plan gratuito)
1. En vercel.com → **Add New → Project** → importa el repositorio. Vercel detecta Next.js solo.
2. En **Environment Variables** captura las 4 variables de `.env.example`:
   `ADMIN_PASSWORD`, `SESSION_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
3. Presiona **Deploy**. En un par de minutos tendrás tu liga, por ejemplo `https://agenda-fisio.vercel.app`.
4. Revisa que todo esté conectado abriendo `https://TU-SITIO.vercel.app/api/salud` → debe decir `"ok": true`.
5. (Opcional) En **Settings → Domains** conecta un dominio propio, por ejemplo `agenda.fisioactiva.mx`.

### 5. Configura WhatsApp Business
1. Entra a `https://TU-SITIO.vercel.app/panel` con tu contraseña.
2. Abre la pestaña **WhatsApp Business** y toca **Copiar mensaje**.
3. En el celular: **WhatsApp Business → Configuración → Herramientas para la empresa**.
   - **Mensaje de bienvenida:** actívalo y pega el texto.
   - **Mensaje de ausencia:** pega el mismo texto y elige *Enviar siempre* o *Fuera del horario*,
     para que también les llegue a pacientes frecuentes mientras atiendes.
4. Pon la liga en el **perfil de empresa** (campo Sitio web) y en tus redes sociales.

### 6. Lista de pruebas
- [ ] Escribir "Hola" al WhatsApp Business → llega el saludo con la liga.
- [ ] Abrir la liga, reservar una cita → aparece como "Nueva" en el panel (máximo 30 segundos).
- [ ] Tocar **Confirmar** → se abre WhatsApp con el mensaje escrito; al volver, la cita dice "Confirmación enviada".
- [ ] Intentar reservar el mismo horario dos veces → la segunda vez pide elegir otro.
- [ ] Marcar una cita como "Asistió" → sube el conteo del paquete del paciente.
- [ ] Al día siguiente, revisar la lista **Por enviar** → aparecen los recordatorios de mañana.

### Pruebas en tu computadora (opcional)
```bash
npm install
cp .env.example .env.local   # y llena los valores
npm run dev                  # abre http://localhost:3000
```

---

## Optimización para Vercel
- **Sin servidor propio:** páginas y APIs corren como funciones de Vercel; los datos viven en Supabase,
  porque Vercel no guarda archivos entre visitas.
- **Región `iad1`** (`vercel.json`), la misma de Supabase East US, para respuestas rápidas.
- **Página del paciente estática:** se sirve desde la red de Vercel y solo consulta horarios libres.
- **Panel sin caché y fuera de buscadores**, con encabezados de seguridad (`next.config.mjs`).
- **Revisión diaria `/api/salud`** (`vercel.json`): evita que el proyecto gratuito de Supabase se pause
  por falta de uso. Una tarea al día entra en el plan gratuito de Vercel.
- **Contraseña del panel** con sesión firmada (`middleware.js`); los datos de pacientes solo se leen
  desde el servidor.

## Costos y avisos
- **Vercel:** el plan Hobby es gratuito y está pensado para proyectos personales. Para cobrarle el servicio
  a un cliente, Vercel pide el plan Pro; revisa sus condiciones vigentes.
- **Supabase:** el plan gratuito alcanza de sobra para un consultorio.
- **WhatsApp Business:** la app es gratuita y los mensajes con los botones del panel no tienen costo.
- **Datos personales:** el sistema guarda nombre, WhatsApp y motivo de consulta. Publica un aviso de
  privacidad del consultorio.

## Estructura
```
app/page.js                     Página de reservas del paciente
app/panel/page.js               Panel del fisioterapeuta
app/login/page.js               Entrada al panel
app/api/disponibilidad          Horarios libres
app/api/reservar                Registrar cita (público)
app/api/admin/...               Datos del panel (protegidos)
app/api/salud                   Revisión diaria de conexión
components/Reserva.js           Pantalla del paciente
components/Panel.js             Pantalla del fisio
lib/config.js                   ← Consultorio, servicios, horarios y mensajes
lib/whatsapp-links.js           Ligas de WhatsApp con mensaje escrito
lib/slots.js                    Cálculo de horarios libres
supabase/schema.sql             Tablas de la base de datos
middleware.js                   Protege el panel
```

## Siguientes mejoras sugeridas
- Varios consultorios en una sola instalación (micro SaaS con una liga por cliente).
- Anticipo en línea para apartar la cita.
- Cancelación o cambio de cita por parte del paciente con una liga personal.
- Envío automático de recordatorios con la API de WhatsApp de Meta (versión anterior del proyecto).
