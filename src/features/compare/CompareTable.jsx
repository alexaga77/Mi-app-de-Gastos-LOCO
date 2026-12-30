import { Fragment, useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { eur } from '../../lib/money.js';
import Delta from '../../components/ui/Delta.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Glyph from '../../components/ui/Glyph.jsx';

// Tabla A vs B por categoría; cada categoría se despliega en subcategorías
export default function CompareTable({ rows, labelA, labelB, shortA = labelA }) {
  const { tree, many, chart, years } = useLedger();
  const [open, setOpen] = useState(() => new Set());
  const toggle = id => setOpen(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  if (!rows.length) return <p className="px-4 py-6 text-center text-sm text-slate-500">No hay {many} en ninguno de los dos periodos.</p>;
  return (
    <table className="w-full text-sm [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
      <thead>
        <tr className="text-left text-xs text-slate-500">
          <th className="px-4 py-2 font-semibold">Categoría</th>
          <th className="px-2 py-2 text-right font-semibold"><Dot color={chart} /><span className="sm:hidden">{shortA}</span><span className="hidden sm:inline">{labelA}</span></th>
          <th className="hidden px-2 py-2 text-right font-semibold sm:table-cell"><Dot color={years[0]} />{labelB}</th>
          <th className="px-4 py-2 text-right font-semibold">Cambio</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map(r => {
          const cat = tree.byId.get(r.id);
          const expanded = open.has(r.id);
          const hasSubs = r.subs.length > 1 || (r.subs[0] && r.subs[0].id !== r.id);
          return (
            <Fragment key={r.id}>
              <tr className={hasSubs ? 'cursor-pointer hover:bg-slate-50' : ''} onClick={() => hasSubs && toggle(r.id)}>
                <td className="max-w-0 px-4 py-2.5 !whitespace-normal" style={{ width: '55%' }}>
                  <div className="flex min-w-0 items-center gap-2 font-semibold">
                    <Glyph icon={cat?.icon} color={cat?.color} className="size-4.5" />
                    <span className="truncate">{cat?.name || 'Sin categoría'}</span>
                    {hasSubs && <Icon name="chevron" className={`size-3.5 shrink-0 text-slate-400 transition ${expanded ? 'rotate-180' : ''}`} />}
                  </div>
                  <div className="text-xs text-slate-500 sm:hidden">antes {eur(r.b, 0)}</div>
                </td>
                <td className="px-2 py-2.5 text-right font-semibold tabular-nums">{eur(r.a, 0)}</td>
                <td className="hidden px-2 py-2.5 text-right tabular-nums text-slate-600 sm:table-cell">{eur(r.b, 0)}</td>
                <td className="px-4 py-2.5 text-right"><Delta now={r.a} before={r.b} mode="eur" /></td>
              </tr>
              {expanded && r.subs.map(s => (
                <tr key={s.id} className="bg-slate-50/70 text-[13px]">
                  <td className="py-1.5 pl-11 pr-4 text-slate-600">{s.id === r.id ? 'Sin subcategoría' : tree.nameOf(s.id)}<div className="text-xs text-slate-400 sm:hidden">antes {eur(s.b, 0)}</div></td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{eur(s.a, 0)}</td>
                  <td className="hidden px-2 py-1.5 text-right tabular-nums text-slate-500 sm:table-cell">{eur(s.b, 0)}</td>
                  <td className="px-4 py-1.5 text-right"><Delta now={s.a} before={s.b} mode="eur" /></td>
                </tr>
              ))}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

const Dot = ({ color }) => <span className="mark mr-1.5 align-baseline" style={{ backgroundColor: color }} aria-hidden="true" />;
