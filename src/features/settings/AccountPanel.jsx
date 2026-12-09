import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { useSession } from '../../hooks/useSession.js';
import { supabase } from '../../sync/supabaseClient.js';
import { syncNow } from '../../sync/sync.js';
import Icon from '../../components/ui/Icon.jsx';
import { Panel } from './Panel.jsx';

const STATUS = {
  local: 'Solo en este dispositivo',
  'signed-out': 'Sin sesión: los datos se guardan solo aquí',
  offline: 'Sin conexión: se subirá al volver la red',
  syncing: 'Sincronizando…',
  synced: 'Sincronizado',
  error: 'Error al sincronizar',
  idle: 'Preparado',
};

export default function AccountPanel() {
  const { sync } = useApp();
  const session = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const auth = async mode => {
    setBusy(true); setMsg(null);
    const fn = mode === 'up' ? supabase.auth.signUp : supabase.auth.signInWithPassword;
    const { data, error } = await fn.call(supabase.auth, { email: email.trim(), password });
    setBusy(false);
    if (error) return setMsg({ error: true, text: traducir(error.message) });
    if (mode === 'up' && !data.session) setMsg({ text: 'Cuenta creada. Revisa tu correo para confirmarla y luego entra.' });
  };

  return (
    <Panel id="account" icon="cloud" title="Cuenta y sincronización">
      {!supabase ? (
        <p className="text-sm text-slate-600">Modo local: todo se guarda en este dispositivo y funciona sin internet. Para tener los mismos datos en el móvil y el ordenador hay que conectar Supabase (ver README).</p>
      ) : session === undefined ? null : !session ? (
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); auth('in'); }}>
          <p className="text-sm text-slate-600">La app funciona sin cuenta. Inicia sesión para guardar una copia en la nube y tener lo mismo en el móvil y el ordenador. Los perfiles van dentro de la misma cuenta.</p>
          <input className="field" type="email" autoComplete="email" placeholder="Correo" value={email} onChange={e => setEmail(e.target.value)} required aria-label="Correo" />
          <input className="field" type="password" autoComplete="current-password" placeholder="Contraseña (mín. 6)" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} aria-label="Contraseña" />
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={busy}>Entrar</button>
            <button type="button" className="btn-ghost flex-1" disabled={busy || !email || password.length < 6} onClick={() => auth('up')}>Crear cuenta</button>
          </div>
          {msg && <p role="status" className={`rounded-lg px-3 py-2 text-sm ${msg.error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'}`}>{msg.text}</p>}
        </form>
      ) : (
        <div className="space-y-3 text-sm">
          <div className="flex items-center gap-2"><Icon name="user" className="size-4 text-slate-500" /><span className="truncate font-semibold">{session.user.email}</span></div>
          <SyncLine sync={sync} />
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={syncNow} disabled={sync.status === 'syncing'}><Icon name="refresh" className="size-4" /> Sincronizar ahora</button>
            <button className="btn-ghost" onClick={() => supabase.auth.signOut()}><Icon name="logout" className="size-4" /> Salir</button>
          </div>
        </div>
      )}
      {supabase && !session && session !== undefined && <SyncLine sync={sync} />}
    </Panel>
  );
}

function SyncLine({ sync }) {
  const ok = sync.status === 'synced';
  return (
    <div className={`mt-3 rounded-xl px-3 py-2 text-sm ${sync.status === 'error' ? 'bg-rose-50 text-rose-700' : ok ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-50 text-slate-600'}`}>
      <b>{STATUS[sync.status] || sync.status}</b>
      {sync.pending > 0 && <> · {sync.pending.toLocaleString('es-ES')} {sync.status === 'signed-out' ? 'cambios se subirán al iniciar sesión' : 'cambios pendientes de subir'}</>}
      {sync.lastSync && <div className="text-xs opacity-80">Última vez: {new Date(sync.lastSync).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}</div>}
      {sync.error && <div className="text-xs">{sync.error}</div>}
    </div>
  );
}

function traducir(m) {
  if (/invalid login/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/already registered/i.test(m)) return 'Ese correo ya tiene cuenta: pulsa Entrar.';
  if (/email not confirmed/i.test(m)) return 'Confirma primero el correo que te hemos enviado.';
  if (/fetch|network/i.test(m)) return 'Sin conexión. Inténtalo cuando tengas internet.';
  return m;
}
