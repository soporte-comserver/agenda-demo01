import { createClient } from '@supabase/supabase-js';

let cliente = null;

/** Cliente de Supabase con la clave de servidor. Úsalo solo en rutas de API. */
export function db() {
  if (cliente) return cliente;
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
  cliente = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return cliente;
}

/** Normaliza un teléfono mexicano a 10 dígitos. */
export const tel10 = (t) => String(t || '').replace(/\D/g, '').slice(-10);
