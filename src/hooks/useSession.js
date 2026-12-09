import { useEffect, useState } from 'react';
import { supabase } from '../sync/supabaseClient.js';

// Sesión de Supabase (undefined = cargando, null = sin sesión)
export function useSession() {
  const [session, setSession] = useState(supabase ? undefined : null);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}
