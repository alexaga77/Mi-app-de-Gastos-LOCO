import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import Avatar from '../ui/Avatar.jsx';
import Icon from '../ui/Icon.jsx';

// Selector de perfil (cuenta de gastos). compact = versión para la barra superior del móvil
export default function ProfileSwitcher({ compact = false, onManage }) {
  const { profiles, active, switchProfile } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = e => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  if (!active) return null;
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox" aria-expanded={open}
        className={compact
          ? 'flex min-h-11 items-center gap-2 cut bg-white/10 px-3 text-sm font-semibold text-white [--cut:10px]'
          : 'flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-left text-sm font-semibold text-white hover:bg-white/10'}
      >
        <Avatar profile={active} />
        <span className="min-w-0 flex-1 truncate">{active.name}</span>
        <Icon name="chevron" className="size-4 opacity-70" />
      </button>
      {open && (
        <div role="listbox" className="absolute left-0 z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-surface p-1.5 text-slate-800 shadow-xl">
          {profiles.map(p => (
            <button key={p.id} role="option" aria-selected={p.id === active.id}
              onClick={() => { switchProfile(p.id); setOpen(false); }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold hover:bg-slate-100 ${p.id === active.id ? 'bg-brand-soft text-brand-ink' : ''}`}>
              <Avatar profile={p} />
              <span className="truncate">{p.name}</span>
            </button>
          ))}
          <div className="my-1 border-t border-slate-100" />
          <button onClick={() => { setOpen(false); onManage(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-600 hover:bg-slate-100">
            <Icon name="plus" className="size-4" /> Gestionar perfiles
          </button>
        </div>
      )}
    </div>
  );
}

export { default as Avatar } from '../ui/Avatar.jsx';
