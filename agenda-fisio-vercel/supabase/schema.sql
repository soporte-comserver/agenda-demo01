-- Agenda Fisio · esquema de base de datos
-- Pégalo completo en Supabase > SQL Editor > New query y presiona "Run".
-- Se puede correr más de una vez sin borrar datos.

create extension if not exists btree_gist;

-- Pacientes ---------------------------------------------------------------
create table if not exists pacientes (
  id        uuid primary key default gen_random_uuid(),
  nombre    text not null,
  telefono  text not null unique,          -- 10 dígitos, sin lada de país
  paquete   int  not null default 0,       -- sesiones compradas en paquete
  usadas    int  not null default 0,       -- sesiones tomadas del paquete
  nota      text not null default '',
  creado    timestamptz not null default now()
);

-- Citas -------------------------------------------------------------------
create table if not exists citas (
  id            uuid primary key default gen_random_uuid(),
  paciente_id   uuid not null references pacientes(id) on delete cascade,
  servicio      text not null,             -- id del servicio (ver lib/config.js)
  inicio        timestamptz not null,
  duracion      int not null,              -- minutos
  bloqueo       tstzrange not null,        -- inicio → fin + tiempo de limpieza
  estado        text not null default 'pendiente'
                check (estado in ('pendiente','confirmada','asistio','falto','cancelada')),
  origen        text not null default 'panel'
                check (origen in ('panel','en_linea')),
  nota          text not null default '',
  visto         boolean not null default false,  -- el fisio ya revisó la reserva en línea
  conf_enviada  timestamptz,               -- el fisio envió la confirmación por WhatsApp
  rec_enviado   timestamptz,               -- envió el recordatorio
  seg_enviado   timestamptz,               -- envió el seguimiento
  reag_enviado  timestamptz,               -- ofreció reagendar
  creado        timestamptz not null default now(),
  -- Regla clave: nunca dos citas activas en el mismo horario.
  constraint sin_empalmes exclude using gist (bloqueo with &&) where (estado <> 'cancelada')
);

-- Si ya habías creado la tabla con la versión anterior, esto agrega lo nuevo.
alter table citas add column if not exists visto        boolean not null default false;
alter table citas add column if not exists conf_enviada timestamptz;
alter table citas add column if not exists rec_enviado  timestamptz;
alter table citas add column if not exists seg_enviado  timestamptz;
alter table citas add column if not exists reag_enviado timestamptz;

create index if not exists citas_inicio_idx   on citas (inicio);
create index if not exists citas_paciente_idx on citas (paciente_id);
create index if not exists citas_nuevas_idx   on citas (creado desc) where origen = 'en_linea';

-- Seguridad: solo el servidor (clave service_role) puede leer y escribir.
-- Sin políticas públicas, nadie más tiene acceso a los datos de los pacientes.
alter table pacientes enable row level security;
alter table citas     enable row level security;
