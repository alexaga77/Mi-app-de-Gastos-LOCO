import { useEffect, useMemo } from 'react';
import { MotionConfig, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext.jsx';
import Icon from '../../components/ui/Icon.jsx';
import { CHAMFER, EASE, Rise, Sticker, Words } from '../wrapped/parts.jsx';
import { BIRTHDAY, MESSAGE, NAME } from './schedule.js';

const COLORS = ['#1c1b1a', '#ffcf33', '#f4efe6', '#ff5fa2', '#2e5bff', '#9ff0c4'];

// Confeti en ráfagas desde los dos lados
function burst() {
  const opts = { particleCount: 90, spread: 75, startVelocity: 55, colors: COLORS, disableForReducedMotion: true, zIndex: 70 };
  confetti({ ...opts, angle: 60, origin: { x: 0, y: 0.75 } });
  confetti({ ...opts, angle: 120, origin: { x: 1, y: 0.75 } });
}

// Globos con la forma del logo que suben
function Balloons() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => {
        const size = 46 + ((i * 37) % 40);
        return (
          <motion.div key={i} className="absolute bottom-0 flex flex-col items-center" style={{ left: `${(i * 11.5 + 3) % 100}%` }}
            initial={{ y: '110vh' }} animate={{ y: '-120vh', x: [0, i % 2 ? 18 : -18, 0] }}
            transition={{ y: { duration: 9 + (i % 4) * 2, delay: i * 0.6, repeat: Infinity, ease: 'linear' }, x: { duration: 3, repeat: Infinity, ease: 'easeInOut' } }}>
            <div style={{ width: size, height: size * 1.15, background: COLORS[i % COLORS.length], clipPath: CHAMFER, transform: 'rotate(-8deg)' }} />
            <div className="h-16 w-px bg-white/40" />
          </motion.div>
        );
      })}
    </div>
  );
}

export default function Birthday({ onClose }) {
  const { expenses } = useApp();
  // Gastos apuntados desde su último cumpleaños
  const since = useMemo(() => {
    const from = `${Number(BIRTHDAY.slice(0, 4)) - 1}${BIRTHDAY.slice(4)}`;
    return expenses.filter(e => e.date >= from && e.date < BIRTHDAY).length;
  }, [expenses]);

  useEffect(() => {
    const t = [setTimeout(burst, 600), setTimeout(burst, 2200)];
    document.body.style.overflow = 'hidden';
    return () => { t.forEach(clearTimeout); confetti.reset(); document.body.style.overflow = ''; };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="fixed inset-0 z-[60] overflow-hidden text-[#f4efe6]" role="dialog" aria-modal="true" aria-label={`Feliz cumpleaños, ${NAME}`}
        initial={{ backgroundColor: '#1c1b1a' }} animate={{ backgroundColor: ['#1c1b1a', '#d9163d'] }} transition={{ duration: 1.2, delay: 0.3, ease: EASE }}>
        <Balloons />
        <button className="pt-safe absolute right-2 top-4 z-20 flex size-11 items-center justify-center" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button>

        <div className="relative z-10 flex h-full flex-col justify-center px-7 sm:mx-auto sm:max-w-lg">
          <motion.div className="mb-6 text-7xl" initial={{ scale: 0, rotate: -30 }} animate={{ scale: [0, 1.3, 1], rotate: [-30, 10, -6] }} transition={{ delay: 0.5, duration: 0.9 }} aria-hidden="true">🎂</motion.div>
          <h1 className="font-display font-black uppercase italic leading-[0.86] tracking-tight" style={{ fontSize: 'min(16vw, 5.5rem)' }}>
            <Words text="¡Feliz" delay={0.8} /><br />
            <Words text="cumple," delay={1} /><br />
            <span className="text-[#1c1b1a]"><Words text={`${NAME}!`} delay={1.2} /></span>
          </h1>
          <Rise delay={2} className="mt-6">
            <Sticker className="bg-[#ffcf33] text-[#1c1b1a]" delay={2} rotate={-4}>Hoy los gastos no cuentan</Sticker>
          </Rise>
          <Rise delay={2.6} className="mt-6">
            <div className="bg-[#f4efe6] p-5 text-[#1c1b1a]" style={{ clipPath: CHAMFER }}>
              <p className="text-lg font-bold leading-snug">{MESSAGE}</p>
              <p className="mt-2 text-sm font-display font-black uppercase italic text-[#d9163d]">— Tebi</p>
            </div>
          </Rise>
          {since > 10 && (
            <Rise delay={3.2}><p className="mt-5 font-bold opacity-90">Desde tu último cumple has apuntado {since.toLocaleString('es-ES')} gastos. Te mereces una tarta.</p></Rise>
          )}
          <Rise delay={3.6} className="mt-7 flex gap-2">
            <button className="btn flex-1 bg-[#1c1b1a] text-[#f4efe6]" onClick={burst}>Más confeti 🎉</button>
            <button className="btn bg-white/15" onClick={onClose}>Gracias</button>
          </Rise>
        </div>
      </motion.div>
    </MotionConfig>
  );
}
