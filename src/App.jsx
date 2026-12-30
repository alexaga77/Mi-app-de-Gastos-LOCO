import { useEffect, useRef, useState } from 'react';
import { useApp } from './context/AppContext.jsx';
import AppShell from './components/layout/AppShell.jsx';
import Toast from './components/ui/Toast.jsx';
import LazyOverlay from './components/ui/LazyOverlay.jsx';
import HomeView from './features/home/HomeView.jsx';
import AnalysisView from './features/analysis/AnalysisView.jsx';
import IncomeView from './features/income/IncomeView.jsx';
import MovementsView from './features/movements/MovementsView.jsx';
import ReconcileView from './features/reconcile/ReconcileView.jsx';
import SettingsView from './features/settings/SettingsView.jsx';
import CategoryManager from './features/settings/CategoryManager.jsx';
import ExpenseSheet from './features/add/ExpenseSheet.jsx';
import { onWidgetAdd } from './lib/native.js';
import { todayLocal } from './lib/dates.js';
import { markSeen, shouldAutoOpen } from './features/wrapped/schedule.js';
import * as bday from './features/birthday/schedule.js';
import { scheduleSurprises } from './lib/notifications.js';
import { DrillProvider } from './context/DrillContext.jsx';
import { onBackButton } from './lib/layers.js';
import { markReady, updateCheck } from './lib/updates.js';

// El Wrapped (con Motion) se carga aparte para no pesar en el arranque
const loadWrapped = () => import('./features/wrapped/Wrapped.jsx');
const loadBirthday = () => import('./features/birthday/Birthday.jsx');

const VIEW_KEY = 'mg_view';
const KNOWN = ['home', 'compare', 'movements', 'income', 'reconcile', 'settings', 'categories'];

export default function App() {
  const { loading, pid, openAdd, wrapped, openWrapped, closeWrapped, birthday, openBirthday, closeBirthday, notify } = useApp();
  const [route, setRoute] = useState(() => {
    const v = localStorage.getItem(VIEW_KEY);
    return { view: KNOWN.includes(v) ? v : 'home', params: {}, n: 0 };
  });

  const go = (view, params = {}) => {
    setRoute(r => ({ view, params, n: r.n + 1 }));
    localStorage.setItem(VIEW_KEY, view);
    window.scrollTo({ top: 0 });
  };

  // "+" del widget de Android: abre directamente la hoja de apuntar
  const addRef = useRef(openAdd);
  useEffect(() => { addRef.current = openAdd; });
  useEffect(() => onWidgetAdd(() => addRef.current()), []);

  // Atrás en Android: cierra lo que esté abierto, vuelve a Inicio y, desde Inicio, sale
  const backRef = useRef();
  useEffect(() => {
    backRef.current = () => {
      if (birthday) { bday.markSeen(); closeBirthday(); } else if (wrapped) { markSeen(); closeWrapped(); } else if (route.view !== 'home') go('home'); else return false;
      return true;
    };
  });
  useEffect(() => onBackButton(() => backRef.current()), []);

  // La app arrancó bien: confirma la versión (si no, el plugin vuelve a la anterior) y busca novedades
  useEffect(() => { markReady().catch(() => {}); updateCheck(); }, []);

  // 5 de enero desde las 10:00: felicitación (tiene prioridad sobre el Wrapped)
  useEffect(() => {
    if (loading) return;
    if (bday.shouldAutoOpen()) openBirthday();
    else if (shouldAutoOpen(todayLocal())) openWrapped();
    scheduleSurprises().catch(() => {});
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps

  // Si la app se queda abierta y llegan las 10:00, o vuelve del segundo plano tras la notificación
  useEffect(() => {
    const check = () => { if (document.visibilityState === 'visible' && !bday.isPreview() && bday.shouldAutoOpen()) openBirthday(); };
    document.addEventListener('visibilitychange', check);
    const t = setInterval(check, 60000);
    return () => { document.removeEventListener('visibilitychange', check); clearInterval(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sin marcarla como vista: podrá abrirse otra vez
  const failed = close => { close(); notify('No se ha podido abrir. Inténtalo de nuevo en un momento'); };

  if (loading) return <Splash />;

  const { view, params, n } = route;
  const key = `${pid}-${n}`; // al cambiar de perfil o de ruta se reinician los filtros
  const screens = {
    home: <HomeView key={key} go={go} />,
    compare: <AnalysisView key={key} params={params} />,
    movements: <MovementsView key={key} go={go} />,
    income: <IncomeView key={key} go={go} params={params} />,
    reconcile: <ReconcileView key={key} />,
    settings: <SettingsView key={key} go={go} params={params} />,
    categories: <CategoryManager key={key} initialKind={params.kind} onBack={() => go('settings')} />,
  };

  return (
    <>
      <DrillProvider><AppShell view={view} go={go}><div key={key + view} className="view-in">{screens[view]}</div></AppShell></DrillProvider>
      <ExpenseSheet />
      <Toast />
      {wrapped && <LazyOverlay load={loadWrapped} onFail={() => failed(closeWrapped)} onClose={() => { markSeen(); closeWrapped(); }} />}
      {birthday && <LazyOverlay load={loadBirthday} onFail={() => failed(closeBirthday)} onClose={() => { bday.markSeen(); closeBirthday(); }} />}
    </>
  );
}

const PLATE = 'M230 47H668L705 92 598 520 530 578H85L47 520 155 103Z';

// La flecha del logo cae dentro de la O mientras carga
function Splash() {
  return (
    <div className="flex min-h-full items-center justify-center bg-chrome">
      <div role="status" aria-label="Cargando" ><svg viewBox="40 40 672 545" className="h-16">
        <defs><clipPath id="plate"><path d={PLATE} /></clipPath></defs>
        <path d={PLATE} className="fill-brand" />
        <g clipPath="url(#plate)"><path d="M290 82H462V320H615L377 552 135 320H290Z" className="arrow-drop fill-chrome" style={{ transformBox: 'fill-box' }} /></g>
      </svg></div>
    </div>
  );
}
