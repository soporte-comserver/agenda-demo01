'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CONSULTORIO, ESTADOS, SERVICIOS, servicioPorId } from '@/lib/config';
import { textoBienvenida, waMensaje } from '@/lib/whatsapp-links';

/* ---------- fechas en hora de CDMX ---------- */
const ZONA = 'America/Mexico_City';
const hoy = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const sumar = (f, n) => {
  const d = new Date(`${f}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dow = (f) => new Date(`${f}T12:00:00Z`).getUTCDay();
const fD = (f) => new Date(`${f}T12:00:00-06:00`);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = (d, o) => new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, ...o }).format(d);
const local = (iso) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value])
  );
  return { fecha: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
};
const corta = (iso) => fmt(new Date(iso), { weekday: 'short', day: 'numeric', month: 'short' });
const larga = (iso) => cap(fmt(new Date(iso), { weekday: 'long', day: 'numeric', month: 'long' }));
const hora12 = (iso) => fmt(new Date(iso), { hour: 'numeric', minute: '2-digit', hour12: true });
const haceCuanto = (iso) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'hace un momento';
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ayer' : `hace ${d} días`;
};
const activa = (c) => c.estado === 'pendiente' || c.estado === 'confirmada';
const futura = (c) => new Date(c.inicio).getTime() > Date.now();

const Logo = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M16 11A17 17 0 1 0 32 11" fill="none" stroke="#2ea3da" strokeWidth="6.5" />
    <rect x="20.8" y="2" width="6.4" height="22" fill="#2ea3da" />
  </svg>
);
const IconoWA = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18">
    <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20Zm4.4-5.9c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.5 2.5 0 0 0 1.7-1.2 2 2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z" />
  </svg>
);

async function api(url, opciones) {
  const r = await fetch(url, { cache: 'no-store', ...opciones, headers: { 'Content-Type': 'application/json' } });
  if (r.status === 401) {
    window.location.href = '/login';
    throw new Error('Sesión vencida');
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Ocurrió un error');
  return j;
}

function sonido() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.4);
  } catch {
    /* sin sonido */
  }
}

export default function Panel() {
  const [tab, setTab] = useState('agenda');
  const [sel, setSel] = useState(hoy);
  const [datos, setDatos] = useState({ citas: [], recientes: [], cercanas: [] });
  const [pacientes, setPacientes] = useState([]);
  const [modal, setModal] = useState(null);
  const [aviso, setAviso] = useState('');
  const [borrar, setBorrar] = useState(null);
  const [buscar, setBuscar] = useState('');
  const [sitio, setSitio] = useState('');
  const conocidas = useRef(null);

  const lunes = sumar(sel, -((dow(sel) + 6) % 7));

  const cargarCitas = useCallback(async () => {
    try {
      const j = await api(`/api/admin/citas?desde=${lunes}&hasta=${sumar(lunes, 6)}`);
      setDatos(j);
      // Aviso cuando entra una reserva nueva mientras el panel está abierto.
      const ids = new Set(j.recientes.map((c) => c.id));
      if (conocidas.current) {
        const nuevas = j.recientes.filter((c) => !conocidas.current.has(c.id) && !c.visto);
        if (nuevas.length) {
          setAviso(`Nueva reserva de ${nuevas[0].pacientes?.nombre || 'un paciente'}`);
          sonido();
        }
      }
      conocidas.current = ids;
    } catch (e) {
      setAviso(e.message);
    }
  }, [lunes]);

  const cargarPacientes = useCallback(async () => {
    try {
      const j = await api('/api/admin/pacientes');
      setPacientes(j.pacientes);
    } catch (e) {
      setAviso(e.message);
    }
  }, []);

  useEffect(() => setSitio(window.location.origin), []);
  useEffect(() => {
    cargarCitas();
  }, [cargarCitas]);
  useEffect(() => {
    cargarPacientes();
  }, [cargarPacientes]);
  // Revisa reservas nuevas cada 30 segundos mientras la pestaña está visible.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') cargarCitas();
    }, 30000);
    const alVolver = () => document.visibilityState === 'visible' && cargarCitas();
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [cargarCitas]);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(''), 5000);
    return () => clearTimeout(t);
  }, [aviso]);

  const nuevas = datos.recientes.filter((c) => !c.visto && c.estado !== 'cancelada');
  useEffect(() => {
    document.title = nuevas.length ? `(${nuevas.length}) Agenda Fisio` : 'Agenda Fisio';
  }, [nuevas.length]);

  const recargar = () => {
    cargarCitas();
    cargarPacientes();
  };

  async function patch(id, cuerpo, texto) {
    try {
      await api(`/api/admin/citas/${id}`, { method: 'PATCH', body: JSON.stringify(cuerpo) });
      if (texto) setAviso(texto);
      recargar();
    } catch (e) {
      setAviso(e.message);
    }
  }

  async function eliminarCita(id) {
    try {
      await api(`/api/admin/citas/${id}`, { method: 'DELETE' });
      setBorrar(null);
      setAviso('Cita eliminada');
      recargar();
    } catch (e) {
      setAviso(e.message);
    }
  }

  async function salir() {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  /** Botón que abre WhatsApp con el mensaje escrito y lo marca como enviado. */
  const BotonWA = ({ tipo, cita, paciente, marca, texto }) => (
    <a
      className="btn wa sm"
      href={waMensaje(tipo, { cita, paciente: paciente || cita?.pacientes, sitio })}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => marca && cita && setTimeout(() => patch(cita.id, { marcar: marca }), 300)}
    >
      <IconoWA />
      {texto}
    </a>
  );

  /* ---------- bandeja "Por enviar" ---------- */
  const T = hoy();
  const M = sumar(T, 1);
  const hace2 = sumar(T, -2);
  const hace7 = sumar(T, -7);
  const bandeja = [];
  for (const c of datos.cercanas) {
    const f = local(c.inicio).fecha;
    if (activa(c) && futura(c) && c.origen === 'en_linea' && !c.conf_enviada)
      bandeja.push(['Reservas en línea por confirmar', c, 'confirmar', 'conf', 'Confirmar']);
    else if (activa(c) && f === M && !c.rec_enviado) bandeja.push(['Recordatorio para mañana', c, 'recordatorio', 'rec', 'Recordar']);
    if (c.estado === 'asistio' && f >= hace2 && !c.seg_enviado) bandeja.push(['Seguimiento después de la sesión', c, 'seguimiento', 'seg', 'Enviar']);
    if (c.estado === 'falto' && f >= hace7 && !c.reag_enviado) bandeja.push(['No asistió: ofrecer otra fecha', c, 'reagendar', 'reag', 'Enviar']);
  }
  const grupos = bandeja.reduce((g, x) => ((g[x[0]] ||= []).push(x), g), {});

  const delDia = datos.citas.filter((c) => local(c.inicio).fecha === sel);
  const citasHoy = datos.cercanas.filter((c) => local(c.inicio).fecha === T && c.estado !== 'cancelada');
  const confirmadasHoy = citasHoy.filter((c) => c.estado === 'confirmada' || c.estado === 'asistio').length;

  return (
    <>
      <header className="top band">
        <div className="wrap tbar">
          <div className="brand">
            <Logo />
            <div>
              <h1>Agenda Fisio</h1>
              <p>{CONSULTORIO.nombre} · {CONSULTORIO.fisio}</p>
            </div>
          </div>
          <div className="row">
            <a className="btn" href="/" target="_blank" rel="noopener noreferrer">Página de reservas</a>
            <button className="btn" type="button" onClick={salir}>Salir</button>
            <button className="btn pri" type="button" onClick={() => setModal({ tipo: 'cita', datos: { fecha: sel < T ? T : sel } })}>+ Nueva cita</button>
          </div>
        </div>
        <div className="wrap stats">
          <div><b className={nuevas.length ? 'hi' : ''}>{nuevas.length}</b><span>Reservas nuevas</span></div>
          <div><b>{citasHoy.length}</b><span>Citas hoy</span></div>
          <div><b>{confirmadasHoy} de {citasHoy.length}</b><span>Confirmadas hoy</span></div>
          <div><b>{bandeja.length}</b><span>Mensajes por enviar</span></div>
        </div>
        <nav className="wrap tabs scroll" aria-label="Secciones">
          {[
            ['agenda', 'Agenda'],
            ['reservas', `Reservas en línea${nuevas.length ? ` (${nuevas.length})` : ''}`],
            ['pacientes', 'Pacientes'],
            ['whatsapp', 'WhatsApp Business'],
          ].map(([k, t]) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>
          ))}
        </nav>
      </header>

      {/* ---------------- AGENDA ---------------- */}
      {tab === 'agenda' && (
        <main className="band">
          <div className="wrap grid2">
            <div>
              {!!nuevas.length && (
                <button type="button" className="alerta" onClick={() => setTab('reservas')}>
                  <b>{nuevas.length === 1 ? '1 reserva nueva' : `${nuevas.length} reservas nuevas`}</b>
                  <span>Última: {nuevas[0].pacientes?.nombre}, {haceCuanto(nuevas[0].creado)}. Toca para revisar.</span>
                </button>
              )}
              <div className="weekhd">
                <h2>{cap(fmt(fD(lunes), { month: 'long', year: 'numeric' }))}</h2>
                <button className="btn sm" type="button" aria-label="Semana anterior" onClick={() => setSel(sumar(sel, -7))}>‹</button>
                <button className="btn sm" type="button" onClick={() => setSel(T)}>Hoy</button>
                <button className="btn sm" type="button" aria-label="Semana siguiente" onClick={() => setSel(sumar(sel, 7))}>›</button>
              </div>
              <div className="week">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                  const f = sumar(lunes, i);
                  const n = datos.citas.filter((c) => local(c.inicio).fecha === f && c.estado !== 'cancelada').length;
                  return (
                    <button key={f} type="button" className={`${f === sel ? 'on' : ''} ${f === T ? 'tdy' : ''}`} aria-pressed={f === sel} onClick={() => setSel(f)}>
                      <small>{fmt(fD(f), { weekday: 'short' }).replace('.', '')}</small>
                      <strong>{fmt(fD(f), { day: 'numeric' })}</strong>
                      <i>{n ? `${n} ${n > 1 ? 'citas' : 'cita'}` : ''}</i>
                    </button>
                  );
                })}
              </div>
              <div className="dayhd">
                <h3>{sel === T ? 'Hoy, ' + fmt(fD(sel), { weekday: 'long', day: 'numeric', month: 'long' }) : cap(fmt(fD(sel), { weekday: 'long', day: 'numeric', month: 'long' }))}</h3>
                <p className="note">Se actualiza sola cada 30 segundos</p>
              </div>
              <ol className="day">
                {!delDia.length && <li className="empty">Sin citas este día.</li>}
                {delDia.map((c) => {
                  const p = c.pacientes || {};
                  const s = servicioPorId(c.servicio);
                  const flags = [
                    [c.origen === 'en_linea', 'Reservó en línea'],
                    [c.conf_enviada, 'Confirmación enviada'],
                    [c.rec_enviado, 'Recordatorio enviado'],
                    [c.seg_enviado, 'Seguimiento enviado'],
                    [c.reag_enviado, 'Reagenda ofrecida'],
                    [p.paquete > 0, `Paquete ${p.usadas}/${p.paquete}`],
                  ].filter((f) => f[0]);
                  return (
                    <li key={c.id} className={`cita ${c.estado} ${c.visto ? '' : 'nueva'}`}>
                      <div className="hr"><b>{local(c.inicio).hora}</b><span>{c.duracion} min</span></div>
                      <div>
                        <div className="ch">
                          <div>
                            <h4>{p.nombre}{!c.visto && <em className="pill">Nueva</em>}</h4>
                            <p>{s ? s.nombre : c.servicio}{c.nota ? ` · ${c.nota}` : ''} · {p.telefono}</p>
                          </div>
                          <select aria-label="Estado de la cita" value={c.estado} onChange={(e) => patch(c.id, { estado: e.target.value }, `Estado: ${ESTADOS[e.target.value]}`)}>
                            {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                        </div>
                        {!!flags.length && <div className="flags">{flags.map(([, t]) => <span key={t}>✓ {t}</span>)}</div>}
                        <div className="acts">
                          {activa(c) && futura(c) && <BotonWA tipo="confirmar" cita={c} marca="conf" texto={c.conf_enviada ? 'Reenviar confirmación' : 'Confirmar'} />}
                          {activa(c) && futura(c) && <BotonWA tipo="recordatorio" cita={c} marca="rec" texto="Recordatorio" />}
                          {c.estado === 'asistio' && <BotonWA tipo="seguimiento" cita={c} marca="seg" texto="Seguimiento" />}
                          {(c.estado === 'falto' || c.estado === 'cancelada') && <BotonWA tipo="reagendar" cita={c} marca="reag" texto="Ofrecer otra fecha" />}
                          <BotonWA tipo="libre" cita={c} texto="Escribir" />
                          {!c.visto && <button className="btn sm" type="button" onClick={() => patch(c.id, { visto: true }, 'Marcada como revisada')}>Revisada</button>}
                          {borrar === c.id ? (
                            <>
                              <button className="btn sm" type="button" onClick={() => eliminarCita(c.id)}>Sí, eliminar</button>
                              <button className="btn sm" type="button" onClick={() => setBorrar(null)}>No</button>
                            </>
                          ) : (
                            <button className="btn sm" type="button" onClick={() => setBorrar(c.id)}>Eliminar</button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <aside className="inbox">
              <h2>Por enviar en WhatsApp</h2>
              <p className="note">Cada botón abre WhatsApp con el mensaje escrito. Solo presiona enviar y aquí queda marcado.</p>
              {!bandeja.length && <div className="done">Todo al día.</div>}
              {Object.entries(grupos).map(([g, lista]) => (
                <div className="grp" key={g}>
                  <h3>{g} · {lista.length}</h3>
                  {lista.map(([, c, tipo, marca, texto]) => (
                    <div className="it" key={c.id + marca}>
                      <div>
                        <b>{c.pacientes?.nombre}</b>
                        <span>{corta(c.inicio)} · {hora12(c.inicio)}</span>
                      </div>
                      <BotonWA tipo={tipo} cita={c} marca={marca} texto={texto} />
                    </div>
                  ))}
                </div>
              ))}
            </aside>
          </div>
        </main>
      )}

      {/* ---------------- RESERVAS EN LÍNEA ---------------- */}
      {tab === 'reservas' && (
        <main className="band">
          <div className="wrap">
            <div className="weekhd">
              <h2>Reservas en línea</h2>
              <p className="note">Quién ha reservado en los últimos 7 días, de la más reciente a la más antigua.</p>
            </div>
            {!datos.recientes.length && <p className="empty">Aún no hay reservas en línea. Comparte la liga desde la pestaña WhatsApp Business.</p>}
            <ol className="day">
              {datos.recientes.map((c) => {
                const p = c.pacientes || {};
                const s = servicioPorId(c.servicio);
                return (
                  <li key={c.id} className={`res ${c.visto ? '' : 'nueva'} ${c.estado}`}>
                    <div className="ch">
                      <div>
                        <h4>{p.nombre}{!c.visto && <em className="pill">Nueva</em>}</h4>
                        <p>Reservó {haceCuanto(c.creado)} · WhatsApp {p.telefono}</p>
                      </div>
                      <span className="estado">{ESTADOS[c.estado]}</span>
                    </div>
                    <div className="sum">
                      <b>{s ? s.nombre : c.servicio}</b> · {c.duracion} min
                      <br />
                      {larga(c.inicio)}, {hora12(c.inicio)}
                      {c.nota && <><br /><small>Motivo: {c.nota}</small></>}
                    </div>
                    <div className="acts">
                      {activa(c) && futura(c) && <BotonWA tipo="confirmar" cita={c} marca="conf" texto={c.conf_enviada ? 'Reenviar confirmación' : 'Confirmar por WhatsApp'} />}
                      <BotonWA tipo="libre" cita={c} texto="Escribir" />
                      <button className="btn sm" type="button" onClick={() => { setSel(local(c.inicio).fecha); setTab('agenda'); }}>Ver en la agenda</button>
                      {!c.visto && <button className="btn sm" type="button" onClick={() => patch(c.id, { visto: true }, 'Marcada como revisada')}>Marcar como revisada</button>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </main>
      )}

      {/* ---------------- PACIENTES ---------------- */}
      {tab === 'pacientes' && (
        <main className="band">
          <div className="wrap">
            <div className="weekhd">
              <h2>Pacientes</h2>
              <input
                className="buscar"
                aria-label="Buscar paciente"
                placeholder="Buscar…"
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
              />
              <button className="btn pri" type="button" onClick={() => setModal({ tipo: 'paciente', datos: {} })}>+ Paciente</button>
            </div>
            <table className="stack">
              <thead>
                <tr><th>Paciente</th><th>WhatsApp</th><th>Paquete</th><th>Última visita</th><th>Próxima cita</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {pacientes
                  .filter((p) => (p.nombre + ' ' + p.telefono).toLowerCase().includes(buscar.toLowerCase()))
                  .map((p) => (
                    <tr key={p.id}>
                      <td data-l="Paciente"><b>{p.nombre}</b><small>{p.nota}</small></td>
                      <td data-l="WhatsApp">{p.telefono}</td>
                      <td data-l="Paquete">
                        {p.paquete ? (
                          <>{p.usadas} de {p.paquete}<div className="bar"><i style={{ width: `${Math.min(100, (p.usadas / p.paquete) * 100)}%` }} /></div></>
                        ) : <small>Sin paquete</small>}
                      </td>
                      <td data-l="Última visita">{p.ultima ? corta(p.ultima) : <small>Sin visitas</small>}</td>
                      <td data-l="Próxima cita">{p.proxima ? corta(p.proxima) : <small>Sin agendar</small>}</td>
                      <td data-l="Acciones">
                        <div className="row">
                          <BotonWA tipo="libre" paciente={p} texto="WhatsApp" />
                          <button className="btn sm" type="button" onClick={() => setModal({ tipo: 'cita', datos: { pacienteId: p.id, fecha: sel < T ? T : sel } })}>Agendar</button>
                          <button className="btn sm" type="button" onClick={() => setModal({ tipo: 'paciente', datos: p })}>Editar</button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {!pacientes.length && <p className="empty">Aún no hay pacientes. Se agregan solos cuando alguien reserva en línea.</p>}
          </div>
        </main>
      )}

      {/* ---------------- WHATSAPP BUSINESS ---------------- */}
      {tab === 'whatsapp' && <AjustesWhatsApp sitio={sitio} avisar={setAviso} />}

      {modal?.tipo === 'cita' && (
        <ModalCita
          datos={modal.datos}
          pacientes={pacientes}
          sitio={sitio}
          cerrar={() => setModal(null)}
          listo={(f) => { setModal(null); setAviso('Cita agendada'); setSel(f); setTab('agenda'); recargar(); }}
        />
      )}
      {modal?.tipo === 'paciente' && (
        <ModalPaciente datos={modal.datos} cerrar={() => setModal(null)} listo={() => { setModal(null); setAviso('Paciente guardado'); recargar(); }} />
      )}

      {aviso && <div className="toast" role="status">{aviso}</div>}
    </>
  );
}

function AjustesWhatsApp({ sitio, avisar }) {
  const texto = textoBienvenida(sitio);
  async function copiar(t, msg) {
    try {
      await navigator.clipboard.writeText(t);
      avisar(msg);
    } catch {
      avisar('No se pudo copiar. Selecciona el texto y cópialo a mano.');
    }
  }
  return (
    <main className="band">
      <div className="wrap wsp">
        <div>
          <h2>Mensaje automático de WhatsApp Business</h2>
          <p className="note">Pega este texto en tu WhatsApp Business para que cada paciente que te escriba reciba la liga de tu agenda.</p>
          <div className="bub">{texto}</div>
          <div className="row">
            <button className="btn pri" type="button" onClick={() => copiar(texto, 'Mensaje copiado')}>Copiar mensaje</button>
            <button className="btn" type="button" onClick={() => copiar(sitio, 'Liga copiada')}>Copiar solo la liga</button>
          </div>
        </div>
        <ol className="pasos">
          <li><b>Abre WhatsApp Business</b> en el celular del consultorio.</li>
          <li>Ve a <b>Configuración → Herramientas para la empresa</b>.</li>
          <li>Entra a <b>Mensaje de bienvenida</b>, actívalo y pega el texto. Le llega a quien te escribe por primera vez o después de 14 días sin escribir.</li>
          <li>Entra también a <b>Mensaje de ausencia</b>, pega el mismo texto y elige <b>Enviar siempre</b> o <b>Fuera del horario de atención</b>, para que también lo reciban tus pacientes frecuentes mientras atiendes.</li>
          <li>Pon la liga en tu <b>perfil de empresa</b> (campo Sitio web) y en tus redes sociales.</li>
        </ol>
      </div>
    </main>
  );
}

function ModalCita({ datos, pacientes, cerrar, listo }) {
  const [f, setF] = useState({
    pacienteId: datos.pacienteId || '',
    nombre: '',
    telefono: '',
    servicio: 'rehabilitacion',
    fecha: datos.fecha,
    hora: '10:00',
    nota: '',
  });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setError('');
    try {
      await api('/api/admin/citas', { method: 'POST', body: JSON.stringify(f) });
      listo(f.fecha);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="tc">
      <form onSubmit={guardar}>
        <h2 id="tc">Nueva cita</h2>
        <label className="fld">Paciente
          <select value={f.pacienteId} onChange={set('pacienteId')}>
            <option value="">+ Paciente nuevo</option>
            {pacientes.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </label>
        {!f.pacienteId && (
          <div className="two">
            <label className="fld">Nombre completo<input value={f.nombre} onChange={set('nombre')} required /></label>
            <label className="fld">WhatsApp (10 dígitos)<input value={f.telefono} onChange={set('telefono')} inputMode="tel" required /></label>
          </div>
        )}
        <label className="fld">Servicio
          <select value={f.servicio} onChange={set('servicio')}>
            {SERVICIOS.map((s) => <option key={s.id} value={s.id}>{s.nombre} · {s.min} min</option>)}
          </select>
        </label>
        <div className="two">
          <label className="fld">Fecha<input type="date" value={f.fecha} onChange={set('fecha')} required /></label>
          <label className="fld">Hora<input type="time" step="300" value={f.hora} onChange={set('hora')} required /></label>
        </div>
        <label className="fld">Nota<input value={f.nota} onChange={set('nota')} placeholder="Opcional" /></label>
        <p className="note">Después de guardar, usa el botón Confirmar de la cita para avisarle por WhatsApp.</p>
        {error && <p className="warn" role="alert">{error}</p>}
        <div className="dact">
          <button className="btn" type="button" onClick={cerrar}>Cancelar</button>
          <button className="btn pri" type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar cita'}</button>
        </div>
      </form>
    </div>
  );
}

function ModalPaciente({ datos, cerrar, listo }) {
  const [f, setF] = useState({
    nombre: datos.nombre || '',
    telefono: datos.telefono || '',
    paquete: datos.paquete ?? 0,
    usadas: datos.usadas ?? 0,
    nota: datos.nota || '',
  });
  const [error, setError] = useState('');
  const [confirmarBorrar, setConfirmarBorrar] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setError('');
    try {
      if (datos.id) await api(`/api/admin/pacientes/${datos.id}`, { method: 'PATCH', body: JSON.stringify(f) });
      else await api('/api/admin/pacientes', { method: 'POST', body: JSON.stringify(f) });
      listo();
    } catch (err) {
      setError(err.message);
    }
  }

  async function borrar() {
    try {
      await api(`/api/admin/pacientes/${datos.id}`, { method: 'DELETE' });
      listo();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="tp">
      <form onSubmit={guardar}>
        <h2 id="tp">{datos.id ? 'Editar paciente' : 'Nuevo paciente'}</h2>
        <div className="two">
          <label className="fld">Nombre completo<input value={f.nombre} onChange={set('nombre')} required /></label>
          <label className="fld">WhatsApp (10 dígitos)<input value={f.telefono} onChange={set('telefono')} inputMode="tel" required /></label>
        </div>
        <div className="two">
          <label className="fld">Sesiones del paquete<input type="number" min="0" value={f.paquete} onChange={set('paquete')} /></label>
          <label className="fld">Sesiones tomadas<input type="number" min="0" value={f.usadas} onChange={set('usadas')} /></label>
        </div>
        <label className="fld">Motivo de consulta<input value={f.nota} onChange={set('nota')} /></label>
        {error && <p className="warn" role="alert">{error}</p>}
        <div className="dact">
          {datos.id && (confirmarBorrar ? (
            <button className="btn" type="button" onClick={borrar}>Sí, borrar paciente y sus citas</button>
          ) : (
            <button className="btn" type="button" onClick={() => setConfirmarBorrar(true)}>Eliminar</button>
          ))}
          <button className="btn" type="button" onClick={cerrar}>Cancelar</button>
          <button className="btn pri" type="submit">Guardar</button>
        </div>
      </form>
    </div>
  );
}
