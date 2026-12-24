import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

// GET /api/salud
// Revisa la conexión con Supabase y explica qué falla, sin mostrar las llaves.
// Vercel la llama una vez al día (vercel.json) para que Supabase gratuito no se pause.
export async function GET() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const r = {
    ok: false,
    variables: {
      SUPABASE_URL: Boolean(url),
      SUPABASE_SERVICE_ROLE_KEY: Boolean(key),
      ADMIN_PASSWORD: Boolean(process.env.ADMIN_PASSWORD),
      SESSION_SECRET: (process.env.SESSION_SECRET || '').length >= 16,
    },
  };

  if (!url || !key) {
    r.problema = 'Faltan variables de Supabase en Vercel. Agrégalas en Settings > Environment Variables y haz Redeploy.';
    return NextResponse.json(r, { status: 500 });
  }
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) {
    r.aviso = 'SUPABASE_URL debe verse así: https://xxxx.supabase.co (sin nada después de .co)';
  }
  r.llave = key.startsWith('sb_secret_')
    ? 'secreta (correcta)'
    : key.startsWith('sb_publishable_')
      ? 'PUBLICABLE (incorrecta): usa la Secret key sb_secret_...'
      : key.startsWith('eyJ')
        ? 'antigua tipo JWT (service_role): funciona por ahora, pero cámbiala por la sb_secret_...'
        : 'formato desconocido: copia de nuevo la Secret key';

  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    for (const tabla of ['citas', 'pacientes']) {
      const { error } = await db.from(tabla).select('id').limit(1);
      if (error) throw error;
    }
    r.ok = true;
    r.mensaje = 'Conexión con Supabase correcta.';
    return NextResponse.json(r);
  } catch (e) {
    const texto = `${e?.message || e} ${e?.code || ''} ${e?.hint || ''}`;
    r.error = e?.message || String(e);
    r.codigo = e?.code || null;
    r.problema = /does not exist|could not find the table|42P01|PGRST205/i.test(texto)
      ? 'No existen las tablas: corre el archivo supabase/schema.sql en Supabase > SQL Editor.'
      : /invalid api key|jwt|unauthorized|401|no api key/i.test(texto)
        ? 'Supabase rechazó la llave: copia de nuevo la Secret key (sb_secret_...) del mismo proyecto que SUPABASE_URL.'
        : /fetch failed|enotfound|getaddrinfo|network/i.test(texto)
          ? 'No se encuentra el proyecto: revisa SUPABASE_URL o si el proyecto de Supabase está en pausa.'
          : 'Revisa el detalle del error.';
    return NextResponse.json(r, { status: 500 });
  }
}
