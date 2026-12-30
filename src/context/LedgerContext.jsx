import { createContext, useContext } from 'react';
import { LEDGERS } from '../config/ledgers.js';
import { useApp } from './AppContext.jsx';

// Libro activo: por defecto, gastos. <LedgerProvider kind="incomes"> hace que todo lo de dentro trabaje con ingresos
const LedgerContext = createContext('expenses');

// --ledger da el color del libro a lo que se pinta con CSS
export const LedgerProvider = ({ kind, children }) => (
  <LedgerContext.Provider value={kind}><div className="contents" style={{ '--ledger': LEDGERS[kind].chart }}>{children}</div></LedgerContext.Provider>
);

/** Textos, colores y tablas del libro + sus datos: { list, tree, shortcuts, openAdd, openEdit } */
export function useLedger(override) {
  const current = useContext(LedgerContext);
  const kind = override || current;
  const { ledgers, openAdd, openEdit } = useApp();
  return {
    ...LEDGERS[kind], ...ledgers[kind],
    openAdd: prefill => openAdd(prefill, kind),
    openEdit: row => openEdit(row, kind),
  };
}
