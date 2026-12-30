import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext.jsx';
import Icon from '../../components/ui/Icon.jsx';
import { haptic } from '../../lib/native.js';
import { Arrow, EASE, Rise, Sticker, Words } from '../wrapped/parts.jsx';
import Cake from './Cake.jsx';
import { monthlyCounts, yearRange } from './year.js';
import { BIRTHDAY, MESSAGE, NAME } from './schedule.js';

const COLORS = ['#1c1b1a', '#ffcf33', '#f4efe6'];
const TITLE = 'font-display font-black uppercase italic leading-[0.84] tracking-tight';
const TICKET = 'polygon(22px 0, 100% 0, 100% calc(100% - 22px), calc(100% - 22px) 100%, 0 100%, 0 22px)';

// Confeti con la placa del logo, desde los dos lados
let plate;
function burst() {
  plate ??= confetti.shapeFromPath({ path: 'M2 0H10V8L8 10H0V2Z' });
  const opts = { particleCount: 70, spread: 80, startVelocity: 58, scalar: 1.5, shapes: [plate], colors: COLORS, disableForReducedMotion: true, zIndex: 70 };
  confetti({ ...opts, angle: 60, origin: { x: 0, y: 0.8 } });
  confetti({ ...opts, angle: 120, origin: { x: 1, y: 0.8 } });
}

// Primera escena: la tarta con las velas encendidas
function CakeScene({ lit, onBlow }) {
  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-center gap-[5vh] px-6 text-center"
      exit={{ opacity: 0, scale: 1.12 }} transition={{ duration: 0.35 }}>
      <Rise delay={0.2} y={-20}>
        <p className={`${TITLE} text-[clamp(2rem,10vw,3.5rem)]`}>Hoy es<br /><span className="text-[#ffcf33]">5 de enero</span></p>
      </Rise>
      <button className="w-full max-w-[min(23rem,46vh)] transition active:scale-[0.97]" onClick={onBlow} aria-label="Soplar las velas">
        <Cake lit={lit} />
      </button>
      <Rise delay={1.4}>
        <button className="btn min-h-13 bg-[#f4efe6] px-7 text-base text-[#1c1b1a]" onClick={onBlow} disabled={!lit}>Sopla las velas</button>
      </Rise>
    </motion.div>
  );
}

// Pulso de su año: un listón inclinado por mes con los gastos que apuntó
function YearPulse({ counts, total }) {
  const max = Math.max(...counts, 1);
  return (
    <div className="mt-4 border-t-2 border-dashed border-[#1c1b1a]/25 pt-4">
      <div className="flex h-11 items-end gap-1.5 pr-2" aria-hidden="true">
        {counts.map((c, i) => (
          <motion.div key={i} className="flex-1 bg-[#1c1b1a]" style={{ skewX: -14, originY: 1, height: `${Math.max(8, (c / max) * 100)}%` }}
            initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 2.1 + i * 0.05, duration: 0.5, ease: EASE }} />
        ))}
      </div>
      <p className="mt-2.5 text-sm font-semibold leading-snug">Desde tu último cumple has apuntado {total.toLocaleString('es-ES')} gastos. Te mereces una tarta.</p>
    </div>
  );
}

// Segunda escena: felicitación y ticket con el mensaje
function Party({ onClose }) {
  const { expenses } = useApp();
  const counts = useMemo(() => monthlyCounts(expenses, yearRange(BIRTHDAY)), [expenses]);
  const total = counts.reduce((a, b) => a + b, 0);
  return (
    <motion.div className="absolute inset-0 overflow-y-auto overflow-x-hidden bg-[#d9163d]"
      initial={{ clipPath: 'polygon(0% 100%, 0% 100%, 0% 100%)' }} animate={{ clipPath: 'polygon(0% -120%, 220% 100%, 0% 100%)' }} transition={{ duration: 0.75, ease: EASE }}>
      {/* La flecha del logo, enorme, de fondo */}
      <motion.div className="pointer-events-none absolute -right-[22%] -top-[4%] w-[95%] max-w-2xl text-[#1c1b1a]/12" initial={{ x: 120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3, duration: 1, ease: EASE }}>
        <Arrow className="w-full" />
      </motion.div>
      <div className="relative mx-auto flex min-h-full max-w-lg flex-col justify-center gap-6 px-6 pb-8 pt-20 lg:max-w-5xl lg:flex-row lg:items-center lg:gap-16">
        <h1 className={`${TITLE} lg:flex-1`} style={{ fontSize: 'min(18.5vw, 7rem)' }}>
          <Words text="¡Feliz" delay={0.35} /><br />
          <Words text="cumple," delay={0.5} /><br />
          <span className="text-[#1c1b1a]"><Words text={`${NAME}!`} delay={0.65} /></span>
        </h1>
        <div className="lg:w-[25rem]">
          {/* El ticket sale de la ranura */}
          <div className="h-2 -skew-x-[14deg] bg-[#1c1b1a]" aria-hidden="true" />
          <div className="-mt-1 overflow-hidden px-3">
            <motion.div initial={{ y: '-101%' }} animate={{ y: 0 }} transition={{ delay: 1.1, duration: 1.1, ease: [0.3, 0, 0.2, 1] }}>
              <div className="bg-[#f4efe6] px-5 pb-6 pt-5 text-[#1c1b1a]" style={{ clipPath: TICKET }}>
                <dl className="num space-y-1 pl-3 text-base">
                  {['Tarta', 'Cumplir años'].map(t => (
                    <div key={t} className="flex items-baseline gap-2">
                      <dt>{t}</dt><span className="flex-1 border-b-2 border-dotted border-[#1c1b1a]/30" /><dd>0,00 €</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 border-t-2 border-dashed border-[#1c1b1a]/25 pt-4 text-xl font-bold leading-snug">{MESSAGE}</p>
                <p className={`${TITLE} mt-2 text-lg text-[#d9163d]`}>Tebi</p>
                {total > 10 && <YearPulse counts={counts} total={total} />}
              </div>
            </motion.div>
          </div>
          <div className="-mt-4 pl-1">
            <Sticker className="bg-[#ffcf33] text-[#1c1b1a]" delay={2.2} rotate={-4}>Hoy los gastos no cuentan</Sticker>
          </div>
          <Rise delay={2.5} className="mt-6 flex gap-2">
            <button className="btn min-h-12 flex-1 bg-[#1c1b1a] text-[#f4efe6]" onClick={burst}>Más confeti</button>
            <button className="btn min-h-12 bg-[#f4efe6] px-6 text-[#1c1b1a]" onClick={onClose}>Gracias</button>
          </Rise>
        </div>
      </div>
    </motion.div>
  );
}

export default function Birthday({ onClose }) {
  const [step, setStep] = useState('lit'); // lit → out → party
  const timers = useRef([]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { timers.current.forEach(clearTimeout); confetti.reset(); document.body.style.overflow = ''; };
  }, []);

  const blow = () => {
    if (step !== 'lit') return;
    setStep('out');
    haptic();
    timers.current = [
      setTimeout(() => setStep('party'), 1000),
      setTimeout(burst, 1300),
      setTimeout(burst, 2900),
    ];
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="fixed inset-0 z-[60] overflow-hidden bg-[#1c1b1a] text-[#f4efe6]" role="dialog" aria-modal="true" aria-label={`Feliz cumpleaños, ${NAME}`}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
        <AnimatePresence>
          {step === 'party' ? <Party key="party" onClose={onClose} /> : <CakeScene key="cake" lit={step === 'lit'} onBlow={blow} />}
        </AnimatePresence>
        <button className="pt-safe absolute right-2 top-4 z-20 flex size-11 items-center justify-center" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button>
      </motion.div>
    </MotionConfig>
  );
}
