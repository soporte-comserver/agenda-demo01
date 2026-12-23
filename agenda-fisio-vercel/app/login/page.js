'use client';

import { useState } from 'react';

export default function Login() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setCargando(true);
    setError('');
    try {
      const r = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      window.location.href = '/panel';
    } catch (err) {
      setError(err.message || 'No se pudo entrar.');
      setCargando(false);
    }
  }

  return (
    <main className="login">
      <form onSubmit={entrar}>
        <h1>Agenda Fisio</h1>
        <p className="note">Panel del fisioterapeuta</p>
        <label className="fld">Contraseña
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <p className="warn" role="alert">{error}</p>}
        <button className="btn pri big" type="submit" disabled={cargando}>{cargando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  );
}
