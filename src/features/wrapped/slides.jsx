import { motion } from 'motion/react';
import { eur } from '../../lib/money.js';
import { Arrow, CHAMFER, CountUp, EASE, Rise, Sticker, Tiles, Words } from './parts.jsx';
import { fmtDate } from './shareCard.js';

// Colores propios del Wrapped (planos y saturados, sobre la marca negro tiza + rojo)
const C = { ink: '#1c1b1a', red: '#d9163d', cream: '#f4efe6', yellow: '#ffcf33', blue: '#2e5bff', orange: '#ff6b3d', mint: '#9ff0c4', pink: '#ff5fa2', lilac: '#b9a4ff' };
const euro0 = v => eur(Math.round(v), 0);
const int = v => Math.round(v).toLocaleString('es-ES');

// Titular enorme; si una palabra es muy larga se encoge para no salirse
const fit = text => `min(13vw, ${Math.floor(130 / Math.max(6, ...String(text).split(' ').map(w => w.length)))}vw, 4.5rem)`;
const H = ({ children, className = '', text }) => <h2 className={`font-display font-black uppercase italic leading-[0.88] tracking-tight ${className}`} style={{ fontSize: text ? fit(text) : 'min(13vw, 4.5rem)' }}>{children}</h2>;
const Kicker = ({ children, delay = 0.1 }) => <Rise delay={delay}><p className="mb-4 text-lg font-bold opacity-80">{children}</p></Rise>;

/** Lista de diapositivas según los datos (se saltan las que no tienen gracia con sus números) */
export function buildSlides(s, name) {
  const slides = [];
  const add = (id, bg, fg, render, duration = 6500) => slides.push({ id, bg, fg, render, duration });

  add('intro', C.ink, C.cream, () => (
    <>
      <Tiles color={C.red} count={7} seed={2} />
      <div className="relative">
        <motion.div initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: -8 }} transition={{ type: 'spring', stiffness: 180, damping: 12 }}>
          <Arrow className="mb-8 h-24 text-[#d9163d]" />
        </motion.div>
        <Kicker delay={0.4}>Hola, {name}.</Kicker>
        <H><Words text={`Tu ${s.year}`} delay={0.6} /><br /><Words text="en gastos" delay={0.8} className="text-[#d9163d]" /></H>
        <Rise delay={1.6}><p className="mt-8 text-base font-semibold opacity-70">Respira hondo. Vamos a mirar la cartera.</p></Rise>
      </div>
    </>
  ), 5000);

  const up = s.change != null && s.change > 0;
  add('total', C.red, C.cream, () => (
    <>
      <Tiles color="#ffffff22" count={5} seed={3} />
      <div className="relative">
        <Kicker>Este año has soltado…</Kicker>
        <motion.div className="text-[19vw] font-display font-black italic leading-none tracking-tighter sm:text-8xl" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, ease: EASE }}>
          <CountUp to={s.total} format={euro0} duration={2.4} />
        </motion.div>
        {s.change != null && (
          <Rise delay={2.6} className="mt-8">
            <Sticker className="bg-[#1c1b1a] text-[#f4efe6]" delay={2.6}>{up ? '+' : '−'}{Math.abs(Math.round(s.change))} % que en {s.year - 1}</Sticker>
            <p className="mt-4 text-lg font-bold">{up ? 'Los precios subieron. Y tú con ellos.' : 'Has gastado menos que el año pasado. ¿Quién eres y qué has hecho con Alex?'}</p>
          </Rise>
        )}
      </div>
    </>
  ), 7500);

  add('count', C.cream, C.ink, () => (
    <div className="relative">
      <Kicker>Has apuntado</Kicker>
      <H><CountUp to={s.count} format={int} /> <span className="text-[#d9163d]">gastos</span></H>
      <Rise delay={1.4} className="mt-8 space-y-3 text-lg font-bold">
        <p>Eso sale a <span className="bg-[#1c1b1a] px-2 text-[#f4efe6]">{eur(s.perDay)} al día</span>, festivos incluidos.</p>
        <p className="opacity-70">Tu cartera trabajó {s.daysWithSpend} días. Descansó {s.daysFree}.</p>
      </Rise>
    </div>
  ));

  const podium = s.categories.slice(0, 5);
  add('podium', C.ink, C.cream, () => (
    <div className="relative">
      <Kicker>Tu podio de {s.year}</Kicker>
      <div className="space-y-3">
        {podium.map((c, i) => (
          <motion.div key={c.id} initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 + i * 0.18, type: 'spring', stiffness: 200, damping: 20 }}>
            <div className="mb-1 flex items-baseline justify-between gap-2 font-bold">
              <span className="truncate text-lg"><span className="mr-2 font-display font-black italic text-[#d9163d]">{i + 1}</span>{c.icon} {c.name}</span>
              <span className="shrink-0 tabular-nums opacity-80">{euro0(c.cents)}</span>
            </div>
            <div className="h-4 bg-white/10" style={{ clipPath: CHAMFER }}>
              <motion.div className="h-full origin-left" style={{ background: i === 0 ? C.red : C.cream, opacity: i === 0 ? 1 : 0.85 - i * 0.12 }}
                initial={{ scaleX: 0 }} animate={{ scaleX: c.cents / podium[0].cents }} transition={{ delay: 0.5 + i * 0.18, duration: 1.2, ease: EASE }} />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  ), 7000);

  add('top', C.yellow, C.ink, () => (
    <>
      <motion.div className="pointer-events-none absolute -right-10 top-16 text-[45vw] leading-none sm:text-[220px]" aria-hidden="true"
        initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 12 }} transition={{ type: 'spring', stiffness: 120, damping: 10, delay: 0.2 }}>{s.top.icon}</motion.div>
      <div className="relative">
        <Kicker>{s.topIsHomeless ? 'Quitando la casa, tu categoría reina es…' : 'Y la categoría reina es…'}</Kicker>
        <H text={s.top.name}><Words text={s.top.name} delay={0.5} /></H>
        <Rise delay={1.3} className="mt-6">
          <p className="text-[16vw] font-display font-black italic leading-none sm:text-8xl"><CountUp to={s.top.pct} format={v => `${Math.round(v)} %`} delay={1.3} /></p>
          <p className="mt-3 text-lg font-bold">de todo lo que gastaste. {euro0(s.top.cents)} en {s.top.count} veces.</p>
        </Rise>
      </div>
    </>
  ));

  add('topday', C.blue, '#ffffff', () => (
    <div className="relative">
      <Kicker>El día que se te fue la mano</Kicker>
      <motion.div initial={{ rotate: -20, scale: 0.4, opacity: 0 }} animate={{ rotate: -4, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.3 }}
        className="mb-6 inline-block bg-white px-5 py-4 text-[#2e5bff]" style={{ clipPath: CHAMFER }}>
        <div className="text-sm font-display font-black uppercase">{new Date(`${s.topDay.date}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long' })}</div>
        <div className="text-5xl font-display font-black italic leading-none">{fmtDate(s.topDay.date)}</div>
      </motion.div>
      <H><CountUp to={s.topDay.cents} format={euro0} delay={0.9} /></H>
      <Rise delay={1.8} className="mt-6 text-lg font-bold">
        <p>Culpable principal: <span className="underline decoration-4 underline-offset-4">{s.topDay.main.name}</span> ({euro0(s.topDay.main.cents)}).</p>
        <p className="mt-2 opacity-80">Ese día tu banco te mandó flores.</p>
      </Rise>
    </div>
  ), 7000);

  const eq = [];
  if (s.coffees.count >= 5) eq.push({ big: int(s.coffees.count), label: 'cafés', line: `${euro0(s.coffees.cents)} en cafeína. El camarero ya te pone el tuyo sin preguntar.` });
  if (s.eatingOut.pizzas >= 3) eq.push({ big: int(s.eatingOut.pizzas), label: 'pizzas', line: `Es lo que podrías haber comprado con lo que gastaste comiendo fuera (${euro0(s.eatingOut.cents)}).` });
  if (s.fuel.litres >= 50) eq.push({ big: int(s.fuel.km), label: 'km', line: `${int(s.fuel.litres)} litros de gasolina. Te daba para hacer el Camino de Santiago ${Math.max(1, Math.round(s.fuel.km / 800))} veces. En coche, claro.` });
  if (eq.length) add('equiv', C.orange, C.ink, () => (
    <div className="relative">
      <Kicker>Traducido a cosas que importan</Kicker>
      <div className="space-y-7">
        {eq.map((e, i) => (
          <Rise key={e.label} delay={0.3 + i * 0.9}>
            <div className="flex items-baseline gap-3">
              <span className="text-[15vw] font-display font-black italic leading-none tracking-tight sm:text-7xl">{e.big}</span>
              <span className="text-2xl font-display font-black uppercase italic">{e.label}</span>
            </div>
            <p className="mt-1 font-bold">{e.line}</p>
          </Rise>
        ))}
      </div>
    </div>
  ), 4500 + eq.length * 1500);

  const maxM = Math.max(...s.months.map(m => m.cents));
  add('months', C.ink, C.cream, () => (
    <div className="relative">
      <Kicker>Tu año, mes a mes</Kicker>
      <div className="flex h-48 items-end gap-1.5">
        {s.months.map((m, i) => {
          const hot = m.month === s.maxMonth.month, zen = m.month === s.minMonth.month;
          return (
            <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <motion.div className="w-full origin-bottom" style={{ height: `${Math.max(3, (m.cents / maxM) * 100)}%`, background: hot ? C.red : zen ? C.mint : '#f4efe655', clipPath: 'polygon(0 6px, 6px 0, 100% 0, 100% 100%, 0 100%)' }}
                initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.2 + i * 0.07, duration: 0.8, ease: EASE }} />
              <span className="text-[10px] font-bold uppercase opacity-60">{m.name.slice(0, 1)}</span>
            </div>
          );
        })}
      </div>
      <Rise delay={1.4} className="mt-8 space-y-4">
        <p className="text-xl font-bold"><span className="font-display font-black uppercase italic text-[#d9163d]">{s.maxMonth.name}</span> fue tu mes más loco: {euro0(s.maxMonth.cents)}.</p>
        <p className="text-xl font-bold"><span className="font-display font-black uppercase italic text-[#9ff0c4]">{s.minMonth.name}</span> fue el más zen: {euro0(s.minMonth.cents)}.</p>
      </Rise>
    </div>
  ), 7500);

  add('gap', C.mint, C.ink, () => (
    <div className="relative">
      <Kicker>Tu racha más larga sin gastar ni un euro</Kicker>
      <H><CountUp to={s.gap.days} format={int} duration={1.4} /> {s.gap.days === 1 ? 'día' : 'días'}</H>
      <div className="mt-6 flex flex-wrap gap-1.5">
        {Array.from({ length: Math.min(s.gap.days, 28) }, (_, i) => (
          <motion.span key={i} className="size-5 bg-[#1c1b1a]" style={{ clipPath: CHAMFER }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 + i * 0.04, type: 'spring', stiffness: 400, damping: 15 }} />
        ))}
      </div>
      <Rise delay={1.6} className="mt-6 text-lg font-bold">
        {s.gap.days > 1 && <p>Del {fmtDate(s.gap.start)} al {fmtDate(s.gap.end)}.</p>}
        <p className="mt-2 opacity-80">{s.gap.days >= 7 ? 'Modo monje activado. Tu cartera lo recordará siempre.' : 'Tu cartera no conoce la palabra vacaciones.'}</p>
      </Rise>
    </div>
  ));

  if (s.topNote && s.topNote.count >= 3) add('habits', C.pink, C.ink, () => (
    <div className="relative">
      <Kicker>Tus manías</Kicker>
      <Rise delay={0.3}><p className="text-lg font-bold">La nota que más escribiste:</p></Rise>
      <motion.p className="my-3 break-words font-display font-black italic leading-none" style={{ fontSize: fit(`«${s.topNote.note}»`) }} initial={{ opacity: 0, letterSpacing: '0.3em' }} animate={{ opacity: 1, letterSpacing: '-0.02em' }} transition={{ delay: 0.5, duration: 1, ease: EASE }}>«{s.topNote.note}»</motion.p>
      <Rise delay={1.2}><p className="text-lg font-bold">{s.topNote.count} veces. Ya es parte de tu personalidad.</p></Rise>
      <Rise delay={2.2} className="mt-10">
        <p className="text-lg font-bold">Y tu día favorito para gastar es el</p>
        <p className="text-[12vw] font-display font-black uppercase italic leading-none sm:text-6xl">{s.topWeekday.day}</p>
      </Rise>
    </div>
  ), 7500);

  add('biggest', C.lilac, C.ink, () => (
    <div className="relative">
      <Kicker>El gasto más gordo del año (sin contar la casa)</Kicker>
      <motion.div initial={{ y: -300, rotate: -25 }} animate={{ y: 0, rotate: -3 }} transition={{ type: 'spring', stiffness: 120, damping: 9, delay: 0.3 }}
        className="inline-block bg-[#1c1b1a] px-6 py-5 text-[#f4efe6]" style={{ clipPath: CHAMFER }}>
        <div className="text-[14vw] font-display font-black italic leading-none sm:text-7xl">{euro0(s.biggest.cents)}</div>
      </motion.div>
      <Rise delay={1.2} className="mt-6 text-xl font-bold">
        <p>«{s.biggest.name}», el {fmtDate(s.biggest.date)}.</p>
        <p className="mt-2 opacity-70">Seguro que valió la pena. Seguro.</p>
      </Rise>
    </div>
  ), 6000);

  add('persona', C.red, C.cream, () => (
    <>
      <motion.div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <motion.div key={i} className="absolute left-1/2 top-1/2 h-[140vh] w-14 origin-top bg-white/10" style={{ rotate: i * 36 }}
            animate={{ rotate: i * 36 + 360 }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }} />
        ))}
      </motion.div>
      <div className="relative">
        <Kicker>Con todo esto, tu título de {s.year} es…</Kicker>
        <motion.div initial={{ scale: 3, opacity: 0, rotate: 10 }} animate={{ scale: 1, opacity: 1, rotate: -3 }} transition={{ delay: 1, type: 'spring', stiffness: 140, damping: 12 }}>
          <H className="text-[#1c1b1a]" text={s.persona.title}>{s.persona.title}</H>
        </motion.div>
        <Rise delay={2}><p className="mt-6 text-xl font-bold">{s.persona.line}</p></Rise>
      </div>
    </>
  ), 7000);

  return slides;
}
