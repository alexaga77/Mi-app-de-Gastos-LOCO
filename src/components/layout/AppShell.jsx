import { useApp } from '../../context/AppContext.jsx';
import BrandMark from '../ui/BrandMark.jsx';
import Icon from '../ui/Icon.jsx';
import ProfileSwitcher from './ProfileSwitcher.jsx';
import SyncBadge from './SyncBadge.jsx';
import { TITLES, VIEWS } from './nav.js';

const HERO = ['home', 'income'];

// Escritorio: barra lateral. Móvil: barra superior + navegación inferior con botón "+" central.
export default function AppShell({ view, go, children }) {
  const { openAdd } = useApp();
  const tab = view === 'categories' ? 'settings' : view;
  // En móvil, Cuadre y Ajustes van arriba: abajo caben cuatro secciones y el +
  const mobileTabs = VIEWS.filter(v => !['settings', 'reconcile'].includes(v.id));
  // El + apunta lo que toca según la pantalla (dentro se puede cambiar)
  const isIncome = view === 'income';
  const add = () => openAdd({}, isIncome ? 'incomes' : 'expenses');
  const addLabel = isIncome ? 'Apuntar ingreso' : 'Apuntar gasto';
  const manage = () => go('settings', { section: 'profiles' });

  return (
    <div className="min-h-full lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-5 bg-chrome px-4 py-6 text-white/70 lg:flex">
        <Logo />
        <ProfileSwitcher onManage={manage} />
        <button className={`${isIncome ? 'btn-income' : 'btn-primary'} w-full`} onClick={add}><Icon name="plus" /> {addLabel}</button>
        <nav className="flex flex-col gap-1" aria-label="Secciones">
          {VIEWS.map(v => (
            <button key={v.id} onClick={() => go(v.id)} aria-current={tab === v.id ? 'page' : undefined}
              className={`cut relative flex min-h-11 items-center gap-3 px-3 text-sm font-semibold transition-colors [--cut:10px] ${tab === v.id ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white'}`}>
              {tab === v.id && <span className="absolute inset-y-2.5 right-3 w-1.5 -skew-x-[14deg] bg-brand" aria-hidden="true" />}
              <Icon name={v.icon} solid={tab === v.id} /> {v.label}
            </button>
          ))}
        </nav>
        <div className="mt-auto"><SyncBadge dark onClick={() => go('settings', { section: 'account' })} /></div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="pt-safe sticky top-0 z-30 bg-chrome text-white lg:hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <ProfileSwitcher compact onManage={manage} />
            <div className="flex items-center">
              <SyncBadge dark onClick={() => go('settings', { section: 'account' })} />
              <button className={`icon-btn hover:bg-white/10 hover:text-white ${tab === 'reconcile' ? 'text-white' : 'text-white/70'}`} onClick={() => go('reconcile')} aria-label="Cuadre con el banco">
                <Icon name="reconcile" />
              </button>
              <button className={`icon-btn hover:bg-white/10 hover:text-white ${tab === 'settings' ? 'text-white' : 'text-white/70'}`} onClick={() => go('settings')} aria-label="Ajustes">
                <Icon name="settings" />
              </button>
            </div>
          </div>
        </header>

        {/* Título en la banda negra, con el corte del logo. Inicio e Ingresos traen su propio panel */}
        {!HERO.includes(view) && (
          <div className="notch relative overflow-hidden bg-chrome px-4 pb-5 pt-1 text-white lg:hidden">
            <BrandMark className="absolute -right-6 -top-8 h-32 text-white/[0.05]" />
            <h1 className="title relative text-[1.9rem]">{TITLES[view]}</h1>
          </div>
        )}
        <main className="mx-auto max-w-6xl px-3 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
          <h1 className={`title mb-5 text-4xl ${HERO.includes(view) ? 'sr-only lg:not-sr-only lg:mb-5' : 'hidden lg:block'}`}>{TITLES[view]}</h1>
          {children}
        </main>

        <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 bg-chrome ring-1 ring-white/10 lg:hidden" aria-label="Secciones">
          <div className="mx-auto grid max-w-lg grid-cols-5 items-end px-2">
            {mobileTabs.slice(0, 2).map(v => <TabButton key={v.id} v={v} active={tab === v.id} onClick={() => go(v.id)} />)}
            <div className="flex justify-center">
              <button onClick={add} aria-label={addLabel} className={`relative -mt-6 mb-3.5 flex h-[3.6rem] w-[4.4rem] items-center justify-center text-white transition active:scale-95 ${isIncome ? '[--plate:var(--color-income)]' : '[--plate:var(--color-brand)]'}`}>
                <Plate className="absolute inset-0 size-full" />
                <Icon name="plus" className="relative size-7" />
              </button>
            </div>
            {mobileTabs.slice(2).map(v => <TabButton key={v.id} v={v} active={tab === v.id} onClick={() => go(v.id)} />)}
          </div>
        </nav>
      </div>
    </div>
  );
}

function TabButton({ v, active, onClick }) {
  return (
    <button onClick={onClick} aria-current={active ? 'page' : undefined}
      className={`relative flex min-h-15 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${active ? 'text-white' : 'text-white/60'}`}>
      {active && <span className="absolute top-0 h-1 w-9 -skew-x-[30deg] bg-brand" aria-hidden="true" />}
      <Icon name={v.icon} solid={active} className="size-6" />
      {v.label}
    </button>
  );
}

// La silueta de la O del logo, sin la flecha: es el botón de apuntar
const Plate = ({ className }) => (
  <svg viewBox="40 40 672 545" preserveAspectRatio="none" className={className} aria-hidden="true"><path d="M230 47H668L705 92 598 520 530 578H85L47 520 155 103Z" fill="var(--plate)" stroke="var(--color-chrome)" strokeWidth="26" paintOrder="stroke" /></svg>
);

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark className="h-8 text-brand" />
      <span className="title text-xl text-white">Mis Gastos</span>
    </div>
  );
}
