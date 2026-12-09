import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';

// Hoja inferior en móvil y diálogo centrado en escritorio. Se cierra con Escape o tocando fuera.
export default function Modal({ open, title, onClose, children, size = 'md', footer, autoFocus = true }) {
  const panel = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement;
    const onKey = e => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab') trapFocus(e, panel.current);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    if (autoFocus) panel.current?.querySelector('[data-autofocus], input, select, textarea')?.focus();
    else panel.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prevFocus?.focus?.();
    };
  }, [open, autoFocus]);

  if (!open) return null;
  const width = size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md';
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={`flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl outline-none sm:rounded-2xl ${width}`}>
        <div className="relative flex shrink-0 items-center justify-between border-b border-slate-100 px-5 pb-2.5 pt-4 sm:pt-3">
          <div className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200 sm:hidden" />
          <h2 className="truncate text-base font-bold">{title}</h2>
          <button className="icon-btn -mr-2" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="pb-safe shrink-0 border-t border-slate-100 bg-surface px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

function trapFocus(e, root) {
  if (!root) return;
  const items = [...root.querySelectorAll('button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])')].filter(el => !el.disabled && el.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items.at(-1);
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
