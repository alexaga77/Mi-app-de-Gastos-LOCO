import { useRef } from 'react';
import { MotionConfig, motion, useScroll, useTransform } from 'motion/react';

// Landing privada de Mis Gastos: descarga del APK y enlace a la versión web
const APK = '/descargar/mis-gastos.apk';
const APP = '/app/';
const EASE = [0.16, 1, 0.3, 1];
const MARK = 'M230 47H668L705 92 598 520 530 578H85L47 520 155 103Z M290 82H462V320H615L377 552 135 320H290Z';

function Mark({ className = '', style }) {
  return (
    <svg viewBox="40 40 672 545" className={className} style={style} aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d={MARK} />
    </svg>
  );
}

// Móvil dibujado con CSS y una captura real (datos de ejemplo)
function Phone({ src, alt, className = '', style, size = 'w-[260px] rounded-[46px] p-[10px] sm:w-[290px]', inner = 'rounded-[37px]' }) {
  return (
    <motion.div className={`relative shrink-0 ${size} bg-[#0d0c0c] shadow-[0_40px_80px_-20px_rgba(0,0,0,.7)] ring-1 ring-white/10 sm:w-[290px] ${className}`} style={style}>
      <div className={`relative overflow-hidden ${inner} bg-ink`}>
        <img src={src} alt={alt} className="block aspect-[393/852] w-full object-cover" loading="lazy" />
        <div className="absolute left-1/2 top-[1.1%] h-[2.8%] w-[30%] -translate-x-1/2 rounded-full bg-black" aria-hidden="true" />
      </div>
    </motion.div>
  );
}

function Download({ className = '', children = 'Descargar para Android' }) {
  return (
    <motion.a href={APK} download whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}
      className={`chamfer inline-flex items-center gap-3 bg-red px-6 py-4 text-base font-display font-black uppercase italic tracking-tight text-white ${className}`}>
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M12 4v12m0 0-5-5m5 5 5-5M5 20h14" /></svg>
      {children}
    </motion.a>
  );
}

const reveal = { initial: { opacity: 0, y: 40 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-80px' }, transition: { duration: 0.8, ease: EASE } };

function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const yFront = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const yBack = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const rot = useTransform(scrollYProgress, [0, 1], [-8, 10]);

  return (
    <section ref={ref} className="relative overflow-hidden px-6 pb-24 pt-28 sm:pt-36">
      <motion.div className="pointer-events-none absolute -right-40 top-10 w-[640px] text-red/10" style={{ rotate: rot }} aria-hidden="true">
        <Mark className="w-full" />
      </motion.div>
      <div className="relative mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <motion.p className="mb-6 inline-block bg-cream px-3 py-1 text-xs font-display font-black uppercase italic tracking-widest text-ink" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
            Hecha a medida para Alex
          </motion.p>
          <h1 className="text-[15vw] font-display font-black uppercase italic leading-[0.84] tracking-tighter text-cream sm:text-8xl lg:text-[7.5rem]">
            {['Apunta.', 'Compara.', 'Cuadra.'].map((w, i) => (
              <span key={w} className="block overflow-hidden pb-1">
                <motion.span className={`block ${i === 2 ? 'text-red' : ''}`} initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ delay: 0.2 + i * 0.15, duration: 0.9, ease: EASE }}>{w}</motion.span>
              </span>
            ))}
          </h1>
          <motion.p className="mt-8 max-w-md text-lg leading-relaxed text-stone" {...reveal} transition={{ delay: 0.7, duration: 0.8, ease: EASE }}>
            Tus gastos a mano, en dos toques. Compara cualquier mes con el del año pasado y cuadra con el banco sin conectarle nada. Sin anuncios y sin cuotas.
          </motion.p>
          <motion.div className="mt-10 flex flex-wrap items-center gap-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}>
            <Download />
            <a href={APP} className="text-sm font-bold text-cream underline decoration-red decoration-2 underline-offset-8 hover:text-white">o úsala en el navegador →</a>
          </motion.div>
        </div>

        <div className="relative mx-auto h-[560px] w-[320px] sm:h-[620px] sm:w-[400px]">
          <motion.div className="absolute right-0 top-10" style={{ y: yBack }} initial={{ opacity: 0, rotate: 14, x: 60 }} animate={{ opacity: 1, rotate: 8, x: 0 }} transition={{ delay: 0.5, duration: 1, ease: EASE }}>
            <Phone src="/shots/apuntar.webp" alt="Apuntar un gasto con los gastos rápidos" className="scale-90 opacity-80" />
          </motion.div>
          <motion.div className="absolute left-0 top-0" style={{ y: yFront }} initial={{ opacity: 0, rotate: -16, y: 80 }} animate={{ opacity: 1, rotate: -5, y: 0 }} transition={{ delay: 0.3, duration: 1.1, ease: EASE }}>
            <Phone src="/shots/inicio.webp" alt="Pantalla de inicio con el gasto del mes" />
          </motion.div>
          {[{ c: 'bg-red', s: 'size-16', p: '-left-6 bottom-24', d: 0.9 }, { c: 'bg-cream', s: 'size-10', p: 'right-6 -top-4', d: 1.1 }, { c: 'bg-[#ffcf33]', s: 'size-8', p: 'right-16 bottom-6', d: 1.3 }].map((t, i) => (
            <motion.div key={i} className={`chamfer absolute ${t.c} ${t.s} ${t.p}`} initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: [0, 15, 0], y: [0, -12, 0] }}
              transition={{ scale: { delay: t.d, type: 'spring' }, rotate: { duration: 6, repeat: Infinity }, y: { duration: 4 + i, repeat: Infinity } }} aria-hidden="true" />
          ))}
        </div>
      </div>
    </section>
  );
}

function Marquee() {
  const words = ['Apuntar en dos toques', 'Comparar meses y años', 'Ingresos y ahorro', 'Récords y rachas', 'Cuadre con el banco', 'Gastos rápidos', 'Widget', 'Modo oscuro', 'Funciona sin internet'];
  const row = [...words, ...words];
  return (
    <div className="-rotate-2 overflow-hidden bg-red py-4" aria-hidden="true">
      <div className="marquee flex w-max gap-8 whitespace-nowrap">
        {[...row, ...row].map((w, i) => (
          <span key={i} className="flex items-center gap-8 text-2xl font-display font-black uppercase italic text-white">{w}<Mark className="h-5 text-ink" /></span>
        ))}
      </div>
    </div>
  );
}

const FEATURES = [
  { n: '01', title: 'Apuntar sin pensar', text: 'Categoría, importe y listo. La gasolina, el gym o la peluquería van en gastos rápidos con su importe: un toque y guardado. Nada se apunta solo.', img: '/shots/importe.webp', alt: 'Teclado para el importe' },
  { n: '02', title: 'Comparar de verdad', text: 'Cualquier periodo contra cualquier otro: días, meses, trimestres o años. Amplía las gráficas con los dedos y mira récords, rachas y todo tu historial desde 2023.', img: '/shots/comparar.webp', alt: 'Comparación de un mes con los de otros años' },
  { n: '03', title: 'Cuadrar con el banco', text: 'Exporta los movimientos de ABANCA en Excel y la app te dice qué te falta por apuntar y qué sobra. Sin dar tus claves a nadie.', img: '/shots/cuadre.webp', alt: 'Cuadre con el Excel del banco' },
  { n: '04', title: 'Todo a mano', text: 'Busca por nota, categoría o importe, filtra por mes y exporta a Excel cuando quieras. Funciona sin internet y se sincroniza cuando vuelve.', img: '/shots/gastos.webp', alt: 'Lista de gastos con buscador' },
];

function Features() {
  return (
    <section className="mx-auto max-w-6xl space-y-28 px-6 py-28 sm:space-y-40">
      {FEATURES.map((f, i) => (
        <div key={f.n} className={`grid items-center gap-12 md:grid-cols-2 ${i % 2 ? 'md:[&>*:first-child]:order-2' : ''}`}>
          <motion.div {...reveal}>
            <span className="text-7xl font-display font-black italic text-red/90">{f.n}</span>
            <h2 className="mt-2 text-5xl font-display font-black uppercase italic leading-[0.9] tracking-tight text-cream sm:text-6xl">{f.title}</h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-stone">{f.text}</p>
          </motion.div>
          <motion.div className="flex justify-center" initial={{ opacity: 0, rotate: i % 2 ? -10 : 10, y: 80 }} whileInView={{ opacity: 1, rotate: i % 2 ? -3 : 3, y: 0 }}
            viewport={{ once: true, margin: '-80px' }} transition={{ duration: 1, ease: EASE }}>
            <div className="relative">
              <div className={`chamfer-lg absolute -inset-6 ${['bg-red', 'bg-[#2e5bff]', 'bg-[#ffcf33]', 'bg-cream'][i]} opacity-90`} style={{ transform: `rotate(${i % 2 ? 6 : -6}deg)` }} aria-hidden="true" />
              <Phone src={f.img} alt={f.alt} />
            </div>
          </motion.div>
        </div>
      ))}
    </section>
  );
}

function Themes() {
  return (
    <section className="relative overflow-hidden bg-cream px-6 py-28 text-ink">
      <div className="mx-auto max-w-6xl text-center">
        <motion.h2 {...reveal} className="text-5xl font-display font-black uppercase italic leading-[1.15] tracking-tight sm:text-7xl">
          Claro u <span className="bg-ink px-3 text-cream">oscuro</span>
        </motion.h2>
        <motion.p {...reveal} className="mx-auto mt-6 max-w-md text-lg">Sigue el modo de tu móvil o elige tú. Y un widget en la pantalla de inicio con lo que llevas gastado este mes.</motion.p>
        <div className="mt-16 flex justify-center gap-4 sm:gap-10">
          <motion.div initial={{ rotate: 0, x: 60 }} whileInView={{ rotate: -6, x: 0 }} viewport={{ once: true }} transition={{ duration: 1, ease: EASE }}>
            <Phone src="/shots/inicio-claro.webp" alt="Inicio en modo claro" size="w-[150px] rounded-[28px] p-[6px] sm:w-[280px] sm:rounded-[44px] sm:p-[10px]" inner="rounded-[22px] sm:rounded-[35px]" />
          </motion.div>
          <motion.div initial={{ rotate: 0, x: -60 }} whileInView={{ rotate: 6, x: 0 }} viewport={{ once: true }} transition={{ duration: 1, ease: EASE }}>
            <Phone src="/shots/inicio.webp" alt="Inicio en modo oscuro" size="w-[150px] rounded-[28px] p-[6px] sm:w-[280px] sm:rounded-[44px] sm:p-[10px]" inner="rounded-[22px] sm:rounded-[35px]" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ['Descarga', 'Pulsa el botón desde tu móvil Android. Es un archivo .apk.'],
  ['Permite instalar', 'Android te preguntará si dejas al navegador instalar apps. Di que sí, solo esta vez.'],
  ['Abre y entra', 'Inicia sesión con tu cuenta y tus gastos aparecen solos. Las actualizaciones llegan sin hacer nada.'],
];

function Install() {
  return (
    <section id="instalar" className="relative overflow-hidden px-6 py-28">
      <Mark className="pointer-events-none absolute -bottom-24 -left-24 w-[420px] rotate-12 text-white/[0.03]" />
      <div className="relative mx-auto max-w-4xl">
        <motion.h2 {...reveal} className="text-5xl font-display font-black uppercase italic leading-[0.9] tracking-tight text-cream sm:text-7xl">Instálala en<br /><span className="text-red">tres pasos</span></motion.h2>
        <ol className="mt-14 grid gap-6 sm:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <motion.li key={t} className="chamfer bg-white/[0.06] p-6 ring-1 ring-white/10" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12, duration: 0.7, ease: EASE }}>
              <span className="chamfer mb-5 flex size-12 items-center justify-center bg-red text-2xl font-display font-black italic text-white">{i + 1}</span>
              <h3 className="text-xl font-display font-black uppercase italic text-cream">{t}</h3>
              <p className="mt-2 text-stone">{d}</p>
            </motion.li>
          ))}
        </ol>
        <motion.div {...reveal} className="mt-14 flex flex-wrap items-center gap-5">
          <Download />
          <a href={APP} className="text-sm font-bold text-cream underline decoration-red decoration-2 underline-offset-8">¿En el ordenador? Abre la versión web →</a>
        </motion.div>
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-hidden bg-ink font-sans text-cream selection:bg-red selection:text-white">
        <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-ink/80 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <a href="#" className="flex items-center gap-2.5"><Mark className="h-7 text-red" /><span className="text-lg font-display font-black uppercase italic tracking-tight">Mis Gastos</span></a>
            <div className="flex items-center gap-5">
              <a href={APP} className="hidden text-sm font-bold text-stone hover:text-cream sm:block">Versión web</a>
              <a href="#instalar" className="chamfer bg-cream px-4 py-2 text-sm font-display font-black uppercase italic text-ink">Descargar</a>
            </div>
          </nav>
        </header>
        <main>
          <Hero />
          <Marquee />
          <Features />
          <Themes />
          <Install />
        </main>
        <footer className="border-t border-white/5 px-6 py-10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-sm text-stone">
            <span className="flex items-center gap-2"><Mark className="h-5 text-red" /> Hecha a mano por Tebi para Alex.</span>
            <span>Sin anuncios · Sin rastreadores · Tus datos son tuyos</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
