'use client';

import { useRef, useState } from 'react';
import { CONSULTORIO, SERVICIOS, servicioPorId } from '@/lib/config';
import { minutos } from '@/lib/tiempo';
import { waLink } from '@/lib/whatsapp-links';

const ZONA = 'America/Mexico_City';
const fechaDate = (f) => new Date(`${f}T12:00:00-06:00`);
const diaCorto = (f) => new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, weekday: 'short' }).format(fechaDate(f)).replace('.', '');
const diaNum = (f) => new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, day: 'numeric' }).format(fechaDate(f));
const fechaLarga = (f) => {
  const t = new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long' }).format(fechaDate(f));
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const hora12 = (h) => {
  let [a, b] = h.split(':').map(Number);
  const ap = a >= 12 ? 'p.m.' : 'a.m.';
  a = a % 12 || 12;
  return `${a}:${String(b).padStart(2, '0')} ${ap}`;
};

export default function Reserva() {
  const [servicio, setServicio] = useState(null);
  const [dias, setDias] = useState(null);
  const [fecha, setFecha] = useState(null);
  const [hora, setHora] = useState(null);
  const [form, setForm] = useState({ nombre: '', telefono: '', nota: '', empresa: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(null);
  const pasos = useRef([]);

  const irA = (i) =>
    setTimeout(() => pasos.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);

  async function cargar(id) {
    setDias(null);
    try {
      const r = await fetch(`/api/disponibilidad?servicio=${encodeURIComponent(id)}`, { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setDias(j.dias);
    } catch {
      setDias([]);
      setError('No pudimos cargar los horarios. Intenta de nuevo en un momento.');
    }
  }

  function elegirServicio(id) {
    setServicio(id);
    setFecha(null);
    setHora(null);
    setError('');
    cargar(id);
    irA(1);
  }

  async function reservar(e) {
    e.preventDefault();
    setError('');
    if (form.nombre.trim().length < 3) return setError('Escribe tu nombre completo.');
    if (form.telefono.replace(/\D/g, '').length < 10) return setError('Escribe tu WhatsApp a 10 dígitos.');
    setEnviando(true);
    try {
      const r = await fetch('/api/reservar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ servicio, fecha, hora, ...form }),
      });
      const j = await r.json();
      if (r.status === 409) {
        setHora(null);
        await cargar(servicio);
        setError(j.error);
        irA(2);
        return;
      }
      if (!r.ok) throw new Error(j.error || 'No se pudo registrar la cita.');
      setListo(j.cita);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  function otraCita() {
    setListo(null);
    setServicio(null);
    setDias(null);
    setFecha(null);
    setHora(null);
    setForm({ nombre: '', telefono: '', nota: '', empresa: '' });
  }

  if (listo) {
    const avisoTexto =
      `Hola, soy ${listo.nombre}. Acabo de reservar mi cita de ${listo.servicio} para el ${listo.fecha} a las ${listo.hora} desde la agenda en línea.`;
    return (
      <div className="bk">
        <div className="ok">
          <div className="ck" aria-hidden="true">✓</div>
          <h2>¡Listo, {listo.nombreCorto}! Tu cita quedó registrada</h2>
          <div className="sum">
            <b>{listo.servicio}</b>
            <br />
            {listo.fecha.charAt(0).toUpperCase() + listo.fecha.slice(1)}, {listo.hora}
            <br />
            {CONSULTORIO.direccion}
          </div>
          <p>{CONSULTORIO.fisio} te confirmará por WhatsApp. Si quieres, avísale ahora mismo que ya reservaste:</p>
          <a className="btn wa" href={waLink(CONSULTORIO.whatsapp, avisoTexto)} target="_blank" rel="noopener noreferrer">
            Avisar por WhatsApp
          </a>
          <button className="btn" type="button" onClick={otraCita}>Agendar otra cita</button>
        </div>
      </div>
    );
  }

  const s = servicio ? servicioPorId(servicio) : null;
  const horas = dias?.find((d) => d.fecha === fecha)?.horas || [];
  const grupos = [
    ['Mañana', horas.filter((h) => minutos(h) < 720)],
    ['Tarde', horas.filter((h) => minutos(h) >= 720)],
  ].filter((g) => g[1].length);

  return (
    <div className="bk">
      <section className="step" ref={(el) => (pasos.current[0] = el)}>
        <h2><b>1</b>¿Qué servicio necesitas?</h2>
        <div className="svc">
          {SERVICIOS.map((x) => (
            <button key={x.id} type="button" className={`opt ${servicio === x.id ? 'on' : ''}`} aria-pressed={servicio === x.id} onClick={() => elegirServicio(x.id)}>
              <b>{x.nombre}</b>
              <span>{x.min} min · {x.desc}</span>
            </button>
          ))}
        </div>
      </section>

      <section className={`step ${servicio ? '' : 'off'}`} ref={(el) => (pasos.current[1] = el)}>
        <h2><b>2</b>Elige el día</h2>
        {!servicio && <p className="note">Primero elige un servicio.</p>}
        {servicio && !dias && <p className="note">Buscando horarios libres…</p>}
        {servicio && dias && (
          <div className="days">
            {dias.map((d) => (
              <button
                key={d.fecha}
                type="button"
                className={`opt ${fecha === d.fecha ? 'on' : ''}`}
                aria-pressed={fecha === d.fecha}
                disabled={!d.horas.length}
                onClick={() => { setFecha(d.fecha); setHora(null); setError(''); irA(2); }}
              >
                <span>{diaCorto(d.fecha)}</span>
                <strong>{diaNum(d.fecha)}</strong>
                <span>{d.horas.length ? `${d.horas.length} horarios` : 'Lleno'}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className={`step sl ${fecha ? '' : 'off'}`} ref={(el) => (pasos.current[2] = el)}>
        <h2><b>3</b>Elige la hora</h2>
        {!fecha && <p className="note">Elige un día para ver los horarios libres.</p>}
        {fecha && !grupos.length && <p className="note">Ya no hay horarios este día. Elige otro.</p>}
        {fecha && grupos.map(([g, lista]) => (
          <div key={g}>
            <h3>{g}</h3>
            <div className="grid">
              {lista.map((h) => (
                <button key={h} type="button" className={`opt ${hora === h ? 'on' : ''}`} aria-pressed={hora === h} onClick={() => { setHora(h); setError(''); irA(3); }}>
                  {hora12(h)}
                </button>
              ))}
            </div>
          </div>
        ))}
        {error && !hora && <p className="warn" role="alert">{error}</p>}
      </section>

      <section className={`step ${hora ? '' : 'off'}`} ref={(el) => (pasos.current[3] = el)}>
        <h2><b>4</b>Tus datos</h2>
        {!hora && <p className="note">Elige una hora para continuar.</p>}
        {hora && s && (
          <>
            <div className="sum">
              <b>{s.nombre}</b> · {s.min} min
              <br />
              {fechaLarga(fecha)}, {hora12(hora)}
            </div>
            <form onSubmit={reservar} style={{ display: 'grid', gap: 12 }}>
              <div className="two">
                <label className="fld">Nombre completo
                  <input id="nombre" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} autoComplete="name" required />
                </label>
                <label className="fld">WhatsApp (10 dígitos)
                  <input id="telefono" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} inputMode="tel" autoComplete="tel" required />
                </label>
              </div>
              <label className="fld">¿Qué te molesta? (opcional)
                <input id="nota" value={form.nota} onChange={(e) => setForm({ ...form, nota: e.target.value })} placeholder="Ej. dolor de espalda baja" />
              </label>
              <label className="hp" aria-hidden="true">Empresa
                <input tabIndex={-1} autoComplete="off" value={form.empresa} onChange={(e) => setForm({ ...form, empresa: e.target.value })} />
              </label>
              {error && <p className="warn" role="alert">{error}</p>}
              <button className="btn pri big" type="submit" disabled={enviando}>{enviando ? 'Registrando…' : 'Confirmar mi cita'}</button>
              <p className="note">No necesitas crear cuenta. Usaremos tu WhatsApp solo para confirmar tu cita.</p>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
