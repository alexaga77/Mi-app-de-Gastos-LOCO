import { createClient } from '@supabase/supabase-js';

// Proyecto "mis-gastos". La clave publishable es pública por diseño: los datos los protege RLS.
// Se puede cambiar con VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY en un .env (vacías = solo local).
const DEFAULT_URL = 'https://lyhovrlitxrdismfprvq.supabase.co';
const DEFAULT_KEY = 'sb_publishable_qvij6x8FZXWqYVNmkbYsIg_uEutya4Z';

const env = import.meta.env;
const url = env.VITE_SUPABASE_URL ?? DEFAULT_URL;
const key = env.VITE_SUPABASE_ANON_KEY ?? DEFAULT_KEY;

export const supabase = url && key ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
