import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { isTopLayer, pushLayer } from '../../lib/layers.js';
import { useLedger } from '../../context/LedgerContext.jsx';
import Icon from './Icon.jsx';

const SIZES = { md: 'sm:max-w-md', lg: 'sm:max-w-2xl', full: 'h-[94dvh] sm:h-auto sm:max-w-6xl' };

// Hoja inferior en móvil y diálogo centrado en escritorio. Se cierra con Escape, tocando fuera o arrastrando la cabecera hacia abajo
export default function Modal({ open, title, onClose, children, size = 'md', footer, autoFocus = true }) {
  const { chart } = useLedger();
  const panel = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [drag, setDrag] = useState(0);
  const start = useRef(null);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement;
    const close = () => closeRef.current();
    const pop = pushLayer(close);
    const onKey = e => {
      if (!isTopLayer(close)) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') trapFocus(e, panel.current);
    };
    document.addEventListener('keydown', onKey);
    if (autoFocus) panel.current?.querySelector('[data-autofocus], input, select, textarea')?.focus();
    else panel.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      pop();
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [open, autoFocus]);

  const grab = {
    onPointerDown: e => { if (e.pointerType === 'mouse' || e.target.closest('button')) return; start.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: e => { if (start.current != null) setDrag(Math.max(0, e.clientY - start.current)); },
    onPointerUp: () => { if (start.current == null) return; start.current = null; if (drag > 110) onClose(); setDrag(0); },
    onPointerCancel: () => { start.current = null; setDrag(0); },
  };

  if (!open) return null;
  return createPortal(
    <div style={{ '--ledger': chart }} className="fade-in fixed inset-0 z-50 m-0 flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} style={drag ? { transform: `translateY(${drag}px)` } : undefined}
        className={`sheet-in cut-top flex max-h-[94dvh] w-full flex-col overflow-hidden bg-surface shadow-2xl outline-none sm:cut sm:[--cut:22px] ${drag ? '' : 'transition-transform duration-200'} ${SIZES[size]}`}>
        <div className="relative flex shrink-0 touch-none items-center justify-between border-b border-slate-100 px-5 pb-2.5 pt-4 sm:pt-3" {...grab}>
          <div className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 -skew-x-[30deg] bg-slate-300 sm:hidden" />
          <h2 className="truncate title">{title}</h2>
          <button className="icon-btn -mr-2" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
        {footer && <div className="shrink-0 border-t border-slate-100 bg-surface px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
      </div>
    </div>,
    document.body,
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
