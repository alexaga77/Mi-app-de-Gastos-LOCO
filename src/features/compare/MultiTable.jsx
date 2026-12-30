import { Fragment, useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { eur } from '../../lib/money.js';
import Delta from '../../components/ui/Delta.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Glyph from '../../components/ui/Glyph.jsx';

// Categorías × varios periodos. periods[0] es el principal; la media sale de los demás que estén completos.
// La primera columna queda fija y los años se deslizan
export default function MultiTable({ rows, periods }) {
  const { tree, many } = useLedger();
  const [open, setOpen] = useState(() => new Set());
  const toggle = id => setOpen(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  if (!rows.length) return <p className="px-4 py-6 text-center text-sm text-slate-500">No hay {many} en estos periodos.</p>;

  const full = periods.map((p, i) => i).filter(i => i > 0 && !periods[i].partial);
  const mean = values => Math.round(full.reduce((s, i) => s + values[i], 0) / full.length);
  const cells = (values, strong) => (
    <>
      <td className={`px-2 py-2 text-right tabular-nums ${strong ? 'font-bold' : ''}`}>{eur(values[0], 0)}</td>
      {full.length > 0 && <td className="px-2 py-2 text-right"><Delta now={values[0]} before={mean(values)} mode="eur" /></td>}
      {values.slice(1).map((v, i) => <td key={periods[i + 1].key} className="px-3 py-2 text-right tabular-nums text-slate-600">{v ? eur(v, 0) : '—'}</td>)}
    </>
  );
  const sticky = 'sticky left-0 z-10 w-40 min-w-40 max-w-40 border-r border-slate-100 sm:w-56 sm:max-w-56';

  return (
    <div className="overflow-x-auto pb-1">
      <table className="w-full text-sm [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
        <thead>
          <tr className="text-xs text-slate-500">
            <th className={`${sticky} bg-surface px-3 py-2 text-left font-semibold`}>Categoría</th>
            <Head p={periods[0]} />
            {full.length > 0 && <th className="px-2 py-2 text-right font-semibold">vs. media</th>}
            {periods.slice(1).map(p => <Head key={p.key} p={p} />)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(r => {
            const cat = tree.byId.get(r.id);
            const expanded = open.has(r.id);
            const hasSubs = r.subs.length > 1 || (r.subs[0] && r.subs[0].id !== r.id);
            const label = (
              <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                <Glyph icon={cat?.icon} color={cat?.color} className="size-4.5" />
                <span className="truncate">{cat?.name || 'Sin categoría'}</span>
                {hasSubs && <Icon name="chevron" className={`size-3.5 shrink-0 text-slate-400 transition ${expanded ? 'rotate-180' : ''}`} />}
              </span>
            );
            return (
              <Fragment key={r.id}>
                <tr>
                  <td className={`${sticky} bg-surface p-0`}>
                    {hasSubs
                      ? <button className="block w-full px-3 py-2.5 text-left hover:bg-slate-50" onClick={() => toggle(r.id)} aria-expanded={expanded}>{label}</button>
                      : <div className="px-3 py-2.5">{label}</div>}
                  </td>
                  {cells(r.values, true)}
                </tr>
                {expanded && r.subs.map(s => (
                  <tr key={s.id} className="bg-slate-50 text-[13px]">
                    <td className={`${sticky} truncate bg-slate-50 py-1.5 pl-6 pr-2 text-slate-600`}>{s.id === r.id ? 'Sin subcategoría' : tree.nameOf(s.id)}</td>
                    {cells(s.values)}
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const Head = ({ p }) => (
  <th className="px-3 py-2 text-right font-semibold">
    <span className="mark mr-1.5 align-baseline" style={{ backgroundColor: p.color }} aria-hidden="true" />{p.short || p.label}{p.partial && '*'}
  </th>
);
