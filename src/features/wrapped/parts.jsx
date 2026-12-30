import { useEffect, useRef } from 'react';
import { animate, motion } from 'motion/react';

// Piezas animadas reutilizables del Wrapped
export const EASE = [0.16, 1, 0.3, 1];
export const CHAMFER = 'polygon(14% 0, 100% 0, 100% 86%, 86% 100%, 0 100%, 0 14%)';

/** Número que sube desde 0 */
export function CountUp({ to, format = v => Math.round(v), duration = 1.8, delay = 0.2 }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctrl = animate(0, to, { duration, delay, ease: EASE, onUpdate: v => { if (ref.current) ref.current.textContent = format(v); } });
    return () => ctrl.stop();
  }, [to, duration, delay, format]);
  return <span ref={ref} className="tabular-nums">{format(0)}</span>;
}

/** Texto que entra palabra a palabra desde abajo */
export function Words({ text, className = '', delay = 0, stagger = 0.07 }) {
  return (
    <span className={className} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span key={i} className="-ml-[0.14em] inline-block overflow-hidden pb-[0.08em] pl-[0.14em] align-bottom" aria-hidden="true">
          <motion.span className="inline-block" initial={{ y: '110%', rotate: 6 }} animate={{ y: 0, rotate: 0 }}
            transition={{ delay: delay + i * stagger, duration: 0.7, ease: EASE }}>
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Aparece desde abajo con un poco de rebote */
export function Rise({ children, delay = 0, className = '', y = 40 }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: 'spring', stiffness: 220, damping: 18 }}>
      {children}
    </motion.div>
  );
}

/** Pegatina inclinada estilo logo */
export function Sticker({ children, className = '', delay = 0.8, rotate = -8 }) {
  return (
    <motion.div className={`inline-block px-4 py-2 text-sm font-display font-black uppercase italic ${className}`} style={{ clipPath: CHAMFER }}
      initial={{ scale: 0, rotate: rotate - 30 }} animate={{ scale: 1, rotate }} transition={{ delay, type: 'spring', stiffness: 260, damping: 14 }}>
      {children}
    </motion.div>
  );
}

/** Baldosas con esquinas cortadas flotando de fondo */
export function Tiles({ color, count = 6, seed = 1 }) {
  const rnd = i => { const x = Math.sin(seed * 99 + i * 17.3) * 10000; return x - Math.floor(x); };
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const size = 36 + rnd(i) * 90;
        const left = rnd(i + 3) < 0.5 ? rnd(i + 5) * 22 - 12 : 78 + rnd(i + 5) * 22; // solo en los bordes
        return (
          <motion.div key={i} className="absolute" style={{ width: size, height: size, left: `${left}%`, top: `${rnd(i + 7) * 100}%`, background: color, clipPath: CHAMFER }}
            initial={{ scale: 0, rotate: rnd(i) * 90 }}
            animate={{ scale: 1, rotate: [rnd(i) * 90, rnd(i) * 90 + 25, rnd(i) * 90], y: [0, -24, 0] }}
            transition={{ scale: { delay: 0.1 + i * 0.08, type: 'spring', stiffness: 160, damping: 12 }, rotate: { duration: 6 + i, repeat: Infinity, ease: 'easeInOut' }, y: { duration: 4 + i * 0.7, repeat: Infinity, ease: 'easeInOut' } }} />
        );
      })}
    </div>
  );
}

/** Flecha del logo, girando o cayendo */
export function Arrow({ className = '', style }) {
  return (
    <svg viewBox="40 40 672 545" className={className} style={style} aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d="M230 47H668L705 92 598 520 530 578H85L47 520 155 103Z M290 82H462V320H615L377 552 135 320H290Z" />
    </svg>
  );
}
