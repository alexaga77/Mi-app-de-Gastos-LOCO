import { useEffect } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { LedgerProvider } from '../../context/LedgerContext.jsx';
import Icon from '../../components/ui/Icon.jsx';
import AccountPanel from './AccountPanel.jsx';
import ProfilesPanel from './ProfilesPanel.jsx';
import BudgetsPanel from './BudgetsPanel.jsx';
import ShortcutsPanel from './ShortcutsPanel.jsx';
import DataPanel from './DataPanel.jsx';
import AppearancePanel from './AppearancePanel.jsx';
import { Panel } from './Panel.jsx';

export default function SettingsView({ go, params = {} }) {
  const { tree, ledgers } = useApp();
  useEffect(() => { if (params.section) document.getElementById(params.section)?.scrollIntoView({ block: 'start' }); }, [params.section]);

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <Panel id="categories" icon="folder" title="Categorías">
          <button className="flex w-full items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 text-left hover:bg-slate-50" onClick={() => go('categories')}>
            <div className="flex -space-x-1.5" aria-hidden="true">
              {tree.active.slice(0, 4).map(c => <span key={c.id} className="flex size-8 items-center justify-center rounded-full bg-surface text-base ring-2 ring-surface" style={{ backgroundColor: `${c.color}22` }}>{c.icon}</span>)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">Gestionar categorías</div>
              <div className="text-xs text-slate-500">De gastos ({tree.roots.length}) y de ingresos ({ledgers.incomes.tree.roots.length})</div>
            </div>
            <Icon name="right" className="size-4 text-slate-400" />
          </button>
        </Panel>
        <AppearancePanel />
        <AccountPanel />
        <ProfilesPanel />
        <DataPanel />
      </div>
      <div className="flex flex-col gap-4">
        <ShortcutsPanel />
        <LedgerProvider kind="incomes"><ShortcutsPanel /></LedgerProvider>
        <BudgetsPanel />
      </div>
    </div>
  );
}
