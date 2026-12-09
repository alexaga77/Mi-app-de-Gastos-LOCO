import { useApp } from '../../context/AppContext.jsx';
import Icon from './Icon.jsx';

const TONES = {
  success: { icon: 'check', ring: 'bg-emerald-500' },
  delete: { icon: 'trash', ring: 'bg-brand' },
  info: { icon: 'info', ring: 'bg-white/20' },
};

// Aviso de confirmación: icono, qué ha pasado, detalle y "Deshacer" grande con la cuenta atrás
export default function Toast() {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;
  const tone = TONES[toast.tone] || TONES.info;
  return (
    <div key={toast.key} role="status" aria-live="polite"
      className="toast-in fixed inset-x-3 bottom-24 z-[60] mx-auto max-w-md overflow-hidden rounded-2xl bg-chrome text-white shadow-2xl ring-1 ring-white/10 lg:bottom-6">
      <div className="flex items-center gap-3 py-2.5 pl-3 pr-2">
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${tone.ring}`} aria-hidden="true">
          <Icon name={tone.icon} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold">{toast.message}</div>
          {toast.detail && <div className="truncate text-xs text-white/70">{toast.detail}</div>}
        </div>
        {toast.action ? (
          <button className="min-h-11 shrink-0 rounded-xl bg-white/10 px-4 text-sm font-bold text-white hover:bg-white/20 active:scale-95"
            onClick={() => { dismissToast(); toast.action.run(); }}>
            {toast.action.label}
          </button>
        ) : (
          <button className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white/60 hover:text-white" onClick={dismissToast} aria-label="Cerrar aviso">
            <Icon name="close" className="size-4" />
          </button>
        )}
      </div>
      {toast.action && <div className="toast-timer h-1 origin-left bg-brand-light" style={{ animationDuration: `${toast.duration}ms` }} aria-hidden="true" />}
    </div>
  );
}
