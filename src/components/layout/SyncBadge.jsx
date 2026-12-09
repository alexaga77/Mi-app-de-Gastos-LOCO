import { useApp } from '../../context/AppContext.jsx';
import Icon from '../ui/Icon.jsx';

// Estado de la sincronización en una píldora discreta
export default function SyncBadge({ onClick, dark }) {
  const { sync } = useApp();
  const { status, pending } = sync;
  const map = {
    synced: ['cloud', 'Sincronizado', 'text-emerald-500'],
    syncing: ['refresh', 'Sincronizando', 'text-blue-400 animate-spin'],
    offline: ['cloudOff', pending ? `${pending} sin subir` : 'Sin conexión', 'text-amber-500'],
    error: ['cloudOff', 'Error de sync', 'text-rose-500'],
    'signed-out': ['phone', 'Sin cuenta: solo aquí', 'text-slate-400'],
    local: ['phone', 'Solo en este dispositivo', 'text-slate-400'],
    idle: ['cloud', 'Preparado', 'text-slate-400'],
  };
  const [icon, label, tone] = map[status] || map.idle;
  return (
    <button onClick={onClick} title={label} aria-label={`Sincronización: ${label}`}
      className={`flex min-h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold ${dark ? 'text-white/70 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100'}`}>
      <Icon name={icon} className={`size-4 ${tone}`} />
      <span className={dark ? 'hidden sm:inline' : ''}>{label}</span>
    </button>
  );
}
