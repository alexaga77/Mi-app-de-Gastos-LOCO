import { useApp } from '../../context/AppContext.jsx';
import BrandMark from '../ui/BrandMark.jsx';
import Icon from '../ui/Icon.jsx';
import ProfileSwitcher from './ProfileSwitcher.jsx';
import SyncBadge from './SyncBadge.jsx';
import { TITLES, VIEWS } from './nav.js';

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
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${tab === v.id ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white'}`}>
              <Icon name={v.icon} /> {v.label}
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

        <main className="mx-auto max-w-6xl px-3 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
          <h1 className="mb-3 text-xl font-extrabold tracking-tight lg:mb-5 lg:text-2xl">{TITLES[view]}</h1>
          {children}
        </main>

        <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-surface/95 backdrop-blur lg:hidden" aria-label="Secciones">
          <div className="mx-auto grid max-w-lg grid-cols-5 items-end px-2">
            {mobileTabs.slice(0, 2).map(v => <TabButton key={v.id} v={v} active={tab === v.id} onClick={() => go(v.id)} />)}
            <div className="flex justify-center">
              <button onClick={add} aria-label={addLabel} className={`-mt-5 mb-1 flex size-14 items-center justify-center rounded-full text-white shadow-lg transition-colors active:scale-95 ${isIncome ? 'bg-income shadow-income/30' : 'bg-brand shadow-brand/30'}`}>
                <Icon name="plus" className="size-7" strokeWidth={2.2} />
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
      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${active ? 'text-brand-ink' : 'text-slate-500'}`}>
      <Icon name={v.icon} className="size-6" />
      {v.label}
    </button>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark className="h-8 text-brand" />
      <span className="text-lg font-bold tracking-tight text-white">Mis Gastos</span>
    </div>
  );
}
