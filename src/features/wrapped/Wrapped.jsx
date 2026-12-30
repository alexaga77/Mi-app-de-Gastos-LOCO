import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useApp } from '../../context/AppContext.jsx';
import { eur } from '../../lib/money.js';
import { todayLocal } from '../../lib/dates.js';
import Icon from '../../components/ui/Icon.jsx';
import { wrappedStats } from './stats.js';
import { buildSlides } from './slides.jsx';
import { Arrow, CHAMFER, EASE, Rise } from './parts.jsx';
import { fmtDate, shareCard } from './shareCard.js';
import { WRAPPED_YEAR } from './schedule.js';

// Reproductor tipo historias: toca a la derecha para avanzar, a la izquierda para volver, mantén para pausar
export default function Wrapped({ onClose }) {
  const { expenses, tree, active } = useApp();
  const name = active?.name && active.name !== 'Principal' ? active.name : 'Alex';
  const stats = useMemo(() => wrappedStats(expenses, tree, WRAPPED_YEAR, todayLocal()), [expenses, tree]);
  const slides = useMemo(() => (stats.empty ? [] : buildSlides(stats, name)), [stats, name]);
  const total = slides.length + 1; // + tarjeta final
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const press = useRef(0);
  const last = i === total - 1;
  const slide = slides[i];

  const next = () => setI(n => Math.min(n + 1, total - 1));
  const prev = () => setI(n => Math.max(n - 1, 0));

  useEffect(() => {
    const onKey = e => { if (e.key === 'ArrowRight' || e.key === ' ') next(); if (e.key === 'ArrowLeft') prev(); if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  });

  if (stats.empty) {
    return (
      <Shell bg="#1c1b1a" fg="#f4efe6" onClose={onClose}>
        <h2 className="text-5xl font-display font-black uppercase italic">Sin datos de {WRAPPED_YEAR}</h2>
        <p className="mt-4 text-lg">Apunta gastos y vuelve a mirar.</p>
      </Shell>
    );
  }

  const bg = slide?.bg || '#1c1b1a';
  const fg = slide?.fg || '#f4efe6';

  const down = () => { press.current = Date.now(); setPaused(true); };
  const up = e => {
    setPaused(false);
    if (Date.now() - press.current > 300 || last) return; // pulsación larga = solo pausa
    const x = e.clientX / window.innerWidth;
    if (x < 0.3) prev(); else next();
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="fixed inset-0 z-[60] select-none overflow-hidden" role="dialog" aria-modal="true" aria-label={`Tu ${WRAPPED_YEAR} en gastos`}
        initial={{ opacity: 0, scale: 1.05, backgroundColor: bg, color: fg }} animate={{ opacity: 1, scale: 1, backgroundColor: bg, color: fg }} transition={{ duration: 0.5 }}>
        {/* Barras de progreso */}
        <div className="pt-safe absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-3">
          {Array.from({ length: total }, (_, k) => (
            <div key={k} className="h-1 flex-1 overflow-hidden rounded-full" style={{ background: `${fg}33` }}>
              <div key={k === i ? `on-${i}` : 'off'} className="h-full origin-left rounded-full"
                style={{
                  background: fg, transform: k < i ? 'scaleX(1)' : 'scaleX(0)',
                  ...(k === i && slide ? { animation: `wrapped-progress ${slide.duration}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' } : {}),
                  ...(k === i && !slide ? { transform: 'scaleX(1)' } : {}),
                }}
                onAnimationEnd={next} />
            </div>
          ))}
        </div>
        <button className="pt-safe absolute right-2 top-5 z-30 flex size-11 items-center justify-center rounded-full" onClick={onClose} aria-label="Cerrar">
          <Icon name="close" />
        </button>

        <div className="absolute inset-0 z-10" onPointerDown={last ? undefined : down} onPointerUp={last ? undefined : up} onPointerCancel={() => setPaused(false)}>
          <AnimatePresence mode="wait">
            <motion.div key={i} className="wrapped-slide absolute inset-0 flex flex-col justify-center px-7 pb-16 pt-20 sm:mx-auto sm:max-w-lg"
              initial={{ opacity: 0, x: 60, filter: 'blur(8px)' }} animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, x: -60, filter: 'blur(8px)' }}
              transition={{ duration: 0.45, ease: EASE }}>
              {slide ? slide.render() : <Summary s={stats} name={name} onReplay={() => setI(0)} onClose={onClose} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </MotionConfig>
  );
}

function Shell({ bg, fg, onClose, children }) {
  return (
    <div className="fixed inset-0 z-[60] flex flex-col justify-center px-7" style={{ background: bg, color: fg }} role="dialog" aria-modal="true">
      <button className="absolute right-3 top-5 flex size-11 items-center justify-center" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button>
      {children}
    </div>
  );
}

// Tarjeta final para compartir
function Summary({ s, name, onReplay, onClose }) {
  const [busy, setBusy] = useState(false);
  const share = async () => { setBusy(true); try { await shareCard(s, name); } catch { /* cancelado */ } setBusy(false); };
  const rows = [
    ['Categoría reina', `${s.top.icon} ${s.top.name}`],
    ['Día más caro', `${fmtDate(s.topDay.date)} · ${eur(s.topDay.cents, 0)}`],
    ['Racha sin gastar', `${s.gap.days} días`],
    ['Tu título', s.persona.title],
  ];
  return (
    <div className="relative">
      <motion.div className="relative overflow-hidden bg-[#f4efe6] p-6 text-[#1c1b1a]" style={{ clipPath: CHAMFER }}
        initial={{ rotate: -12, scale: 0.6, opacity: 0 }} animate={{ rotate: -2, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
        <div className="absolute -bottom-14 -right-12 h-28 w-40 rotate-[-12deg] bg-[#d9163d]" aria-hidden="true" />
        <div className="relative">
          <div className="flex items-center gap-2"><Arrow className="h-7 text-[#d9163d]" /><span className="text-sm font-display font-black uppercase italic">{name} · {s.year}</span></div>
          <p className="mt-5 text-sm font-bold opacity-60">Has gastado</p>
          <p className="text-6xl font-display font-black italic leading-none tracking-tight">{eur(s.total, 0)}</p>
          <dl className="mt-5 space-y-2.5">
            {rows.map(([k, v]) => (
              <div key={k}><dt className="text-xs font-bold uppercase opacity-60">{k}</dt><dd className="text-lg font-display font-black leading-tight">{v}</dd></div>
            ))}
          </dl>
        </div>
      </motion.div>
      <Rise delay={0.6} className="mt-7 flex gap-2">
        <button className="btn flex-1 bg-[#d9163d] text-white" onClick={share} disabled={busy}><Icon name="upload" className="size-4" /> Compartir</button>
        <button className="btn bg-white/10" onClick={onReplay} aria-label="Ver otra vez"><Icon name="refresh" className="size-4" /></button>
        <button className="btn bg-white/10" onClick={onClose}>Cerrar</button>
      </Rise>
    </div>
  );
}
