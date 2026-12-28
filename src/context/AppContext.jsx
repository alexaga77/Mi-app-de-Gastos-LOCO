import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useBudgets, useCategoryTree, useMovements, useProfiles, useShortcuts } from '../hooks/useData.js';
import { getSyncState, startSync, subscribeSync } from '../sync/sync.js';
import { ensureSeed } from '../db/seed.js';
import { seedQuickExpenses } from '../db/quickSeed.js';
import { seedIncomeCategories } from '../db/incomeSeed.js';
import { updateWidget } from '../lib/native.js';
import { widgetData } from '../lib/widgetData.js';

const AppContext = createContext(null);
const ACTIVE_KEY = 'mg_active_profile';
let started = false;

export function AppProvider({ children }) {
  const profiles = useProfiles();
  const [activeId, setActiveId] = useState(() => localStorage.getItem(ACTIVE_KEY));
  const active = profiles?.find(p => p.id === activeId) || profiles?.[0] || null;
  const pid = active?.id;

  const tree = useCategoryTree(pid);
  const expenses = useMovements(pid);
  const budgets = useBudgets(pid);
  const shortcuts = useShortcuts(pid);
  const incomes = useMovements(pid, 'incomes');
  const incomeTree = useCategoryTree(pid, 'income_categories');
  const incomeShortcuts = useShortcuts(pid, 'income_shortcuts');

  const [sync, setSync] = useState(getSyncState());
  const [toast, setToast] = useState(null);
  const [sheet, setSheet] = useState(null); // { kind, row?, prefill? } hoja de añadir/editar
  const [wrapped, setWrapped] = useState(false);
  const [birthday, setBirthday] = useState(false);
  const timer = useRef();

  useEffect(() => {
    const off = subscribeSync(setSync);
    if (!started) { started = true; ensureSeed().then(startSync); }
    return off;
  }, []);

  // Si no queda ningún perfil (y no se está bajando de la nube), se crea uno
  useEffect(() => { if (profiles && !profiles.length && sync.status !== 'syncing') ensureSeed(); }, [profiles, sync.status]);
  useEffect(() => { if (pid) localStorage.setItem(ACTIVE_KEY, pid); }, [pid]);

  // Gastos rápidos de su app anterior: solo con un perfil y sin una bajada de la nube en curso.
  // Ids fijos + "nunca tuvo ninguno" evitan duplicados y que reaparezcan los borrados
  const onlyProfile = profiles?.length === 1;
  const settled = sync.status !== 'syncing';
  useEffect(() => { if (pid && onlyProfile && settled && tree.ready) seedQuickExpenses(pid); }, [pid, onlyProfile, settled, tree.ready]);

  useEffect(() => { if (pid && settled) seedIncomeCategories(pid); }, [pid, settled]);

  // Widget de Android: se refresca cada vez que cambian los gastos o el perfil
  const showProfile = (profiles?.length || 0) > 1;
  useEffect(() => {
    if (!active || !expenses) return;
    const t = setTimeout(() => updateWidget(widgetData(expenses, active.name, showProfile)), 400);
    return () => clearTimeout(t);
  }, [expenses, active, showProfile]);

  // Aviso abajo. opts: { tone: 'success' | 'delete' | 'info', detail }. Con "Deshacer" dura más
  const notify = useCallback((message, action, opts = {}) => {
    clearTimeout(timer.current);
    const duration = action ? 7000 : 3000;
    setToast({ message, action, duration, tone: opts.tone || 'info', detail: opts.detail, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), duration);
  }, []);

  // Resalta un momento la fila del gasto recién guardado
  const [flashId, setFlashId] = useState(null);
  const flashTimer = useRef();
  const flash = useCallback(id => {
    clearTimeout(flashTimer.current);
    setFlashId(id);
    flashTimer.current = setTimeout(() => setFlashId(null), 2600);
  }, []);

  // Gastos e ingresos con la misma forma, para las pantallas que sirven para los dos (useLedger)
  const ledgers = {
    expenses: { list: expenses || [], tree, shortcuts },
    incomes: { list: incomes || [], tree: incomeTree, shortcuts: incomeShortcuts },
  };

  const value = {
    profiles: profiles || [], active, pid, tree, expenses: expenses || [], budgets, shortcuts, incomes: ledgers.incomes.list, ledgers, sync,
    loading: !profiles || !pid || expenses === null || !tree.ready,
    switchProfile: setActiveId,
    toast, notify, dismissToast: () => { clearTimeout(timer.current); setToast(null); }, flashId, flash,
    sheet,
    openAdd: (prefill = {}, kind = 'expenses') => setSheet({ kind, prefill }),
    openEdit: (row, kind = 'expenses') => setSheet({ kind, row }),
    closeSheet: () => setSheet(null),
    wrapped, openWrapped: () => setWrapped(true), closeWrapped: () => setWrapped(false),
    birthday, openBirthday: () => setBirthday(true), closeBirthday: () => setBirthday(false),
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
