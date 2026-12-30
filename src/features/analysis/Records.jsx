import { useMemo } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { useDrill } from '../../context/DrillContext.jsx';
import { addDays, MONTHS_FULL, MONTHS_SHORT, monthLabel, todayLocal, ym } from '../../lib/dates.js';
import { tagTotals } from '../../lib/stats.js';
import { eur, pct } from '../../lib/money.js';
import { has, labelOf } from '../../lib/period.js';
import { byMonthDay, bySize, byWeekday, figures, forecastYear, frequent, ownInflation, records, seasonality, streaks, top20Share } from '../../lib/insights.js';
import { norm } from '../../lib/text.js';
import Glyph from '../../components/ui/Glyph.jsx';
import Card from '../../components/ui/Card.jsx';
import PeriodBar from '../../components/period/PeriodBar.jsx';
import TimeChart from '../../components/chart/TimeChart.jsx';
import { Bar } from './Categories.jsx';
import { Tile } from './Evolution.jsx';

const WD = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// Todo lo que se puede medir de un periodo, y lo que solo se ve con el historial entero
export default function Records({ period, setPeriod }) {
  const L = useLedger();
  const drill = useDrill();
  const { list: all, tree, words, many, chart, upIsGood } = L;
  const today = todayLocal();
  const f = useMemo(() => figures(all, period, today), [all, period, today]);
  const list = f.list, rec = useMemo(() => records(list), [list]);
  const st = useMemo(() => streaks(all, f.span), [all, f.span?.from, f.span?.to]); // eslint-disable-line react-hooks/exhaustive-deps
  const wd = byWeekday(all, f.span), md = byMonthDay(list), sizes = bySize(list), freq = frequent(list, 8), tags = tagTotals(list).slice(0, 8), t20 = top20Share(list);
  const season = useMemo(() => seasonality(all, today), [all, today]);
  const infl = useMemo(() => ownInflation(all), [all]);
  const year = useMemo(() => forecastYear(all, today), [all, today]);
  const day = d => drill({ title: labelOf({ from: d, to: d }), match: e => e.date === d });
  const within = (title, match, sort) => drill({ title: `${title} · ${labelOf(period)}`, match: e => has(period, e.date) && match(e), sort });
  const hot = wd.indexOf(wd.reduce((m, x) => (x.avg > m.avg ? x : m)));
  const maxSize = Math.max(1, ...sizes.map(s => s.count));

  return (
    <div className="space-y-4">
      <div className="card p-3"><PeriodBar value={period} onChange={setPeriod} /></div>
      {!rec ? <Card><p className="py-6 text-center text-sm text-slate-500">Sin {many} en este periodo.</p></Card> : (
        <>
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Récords">
            <Tile icon="🏔️" label={words.biggest} value={eur(rec.biggest.amount_cents, 0)} sub={rec.biggest.note || tree.nameOf(rec.biggest.category_id)} onClick={() => day(rec.biggest.date)} />
            <Tile icon="💥" label="Día récord" value={eur(rec.day.cents, 0)} sub={labelOf({ from: rec.day.key, to: rec.day.key })} onClick={() => day(rec.day.key)} />
            <Tile icon="📅" label="Semana récord" value={eur(rec.week.cents, 0)} sub={labelOf({ from: rec.week.key, to: addDays(rec.week.key, 6) })} onClick={() => within('Semana récord', e => has({ from: rec.week.key, to: addDays(rec.week.key, 6) }, e.date))} />
            <Tile icon="🗓️" label="Mes récord" value={eur(rec.month.cents, 0)} sub={monthLabel(rec.month.key)} onClick={() => drill({ title: monthLabel(rec.month.key), match: e => has(period, e.date) && ym(e.date) === rec.month.key })} />
            <Tile icon="🔥" label={`Racha ${words.quiet}`} value={`${st.longest} días`} sub={st.longest ? labelOf(st) : ''} />
            <Tile icon="✍️" label="Más apuntes en un día" value={rec.busiest.cents} sub={labelOf({ from: rec.busiest.key, to: rec.busiest.key })} onClick={() => day(rec.busiest.key)} />
          </section>

          <Card title="En cifras" flush>
            <dl className="grid grid-cols-2 gap-px bg-slate-100 text-sm sm:grid-cols-4">
              {[['Total', eur(f.cents)], ['Apuntes', f.count.toLocaleString('es-ES')], ['Media al día', eur(f.perDay)], ['Ritmo mensual', eur(f.perMonth, 0)], ['Media por apunte', eur(f.ticket)], ['Importe típico', eur(f.median)], [words.days, `${f.active} de ${f.days}`], ['El 20 % mayor suma', t20 == null ? '—' : `${Math.round(t20)} %`]].map(([k, v]) => (
                <div key={k} className="bg-surface px-4 py-3"><dt className="text-xs text-slate-500">{k}</dt><dd className="font-bold tabular-nums">{v}</dd></div>
              ))}
            </dl>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Qué día de la semana" sub={`Media de cada día. El ${WD[hot].toLowerCase()} gana`}>
              <TimeChart height={170} points={WD.map(d => ({ tick: d.slice(0, 1) === 'M' && d !== 'Martes' ? 'X' : d[0], title: `${d}: media` }))} label="Media por día de la semana" series={[{ key: 'wd', label: 'Media', color: chart, data: wd.map(d => d.avg) }]}
                onPick={i => within(WD[i], e => (new Date(`${e.date}T12:00`).getDay() + 6) % 7 === i, 'amount')} />
            </Card>
            <Card title="Qué día del mes" sub="Suma de todos los meses del periodo">
              <TimeChart height={170} points={md.map((_, i) => ({ tick: String(i + 1), title: `Día ${i + 1}` }))} label="Total por día del mes" series={[{ key: 'md', label: 'Total', color: chart, data: md }]}
                onPick={i => within(`Día ${i + 1}`, e => Number(e.date.slice(8)) === i + 1, 'amount')} />
            </Card>
            <Card title="De qué tamaño" sub="Cuántos apuntes hay de cada importe y cuánto suman">
              <ul>{sizes.map(s => <li key={s.label}><Bar label={s.label} cents={s.count} max={maxSize} color={chart} value={<>{s.count} <span className="text-slate-500">· {eur(s.cents, 0)}</span></>} onClick={s.count ? () => within(s.label, e => e.amount_cents >= s.min && e.amount_cents < s.max, 'amount') : undefined} /></li>)}</ul>
            </Card>
            {freq.length > 0 && (
              <Card title="Lo que más repites" sub="Agrupado por la nota">
                <ol>{freq.map((r, i) => (
                  <li key={r.key}><button onClick={() => within(r.note, e => norm(e.note || '') === r.key)} className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 text-left text-sm transition hover:bg-slate-50">
                    <span className="w-5 text-right font-extrabold tabular-nums text-slate-400">{i + 1}</span><span className="min-w-0 flex-1 truncate font-semibold"><Glyph icon={tree.iconOf(r.category_id)} color={tree.colorOf(r.category_id)} className="mr-1 size-4.5" /> {r.note}</span><span className="shrink-0 tabular-nums text-slate-500">{r.count} × {eur(r.avg)}</span><b className="w-16 shrink-0 text-right tabular-nums">{eur(r.cents, 0)}</b>
                  </button></li>
                ))}</ol>
              </Card>
            )}
            {tags.length > 0 && <Card title="Por etiqueta"><ul>{tags.map(t => <li key={t.tag}><Bar label={`#${t.tag}`} cents={t.cents} max={tags[0].cents} color={chart} onClick={() => within(`#${t.tag}`, e => e.tags?.includes(t.tag))} /></li>)}</ul></Card>}
          </div>
        </>
      )}

      {(season || infl.length > 0 || year) && <h2 className="pt-2 text-lg font-extrabold tracking-tight">Con todo tu historial</h2>}
      <div className="grid gap-4 lg:grid-cols-2">
        {year && <Card title={`Cómo acabará ${today.slice(0, 4)}`} sub="Lo que llevas más tu ritmo diario del último año"><p className="num text-3xl ">≈ {eur(year.value, 0)}</p><p className="mt-1 text-sm text-slate-600">Llevas {eur(year.spent, 0)} y {year.daysLeft === 1 ? 'queda 1 día' : `quedan ${year.daysLeft} días`}.</p></Card>}
        {infl.length > 0 && (
          <Card title="Tu inflación" sub="Lo mismo, su primer año y ahora (importe típico)">
            <ul className="divide-y divide-slate-100">{infl.map(r => (
              <li key={r.key} className="flex min-h-11 items-center gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold"><Glyph icon={tree.iconOf(r.category_id)} color={tree.colorOf(r.category_id)} className="mr-1 size-4.5" /> {r.note}</span><span className="block text-xs tabular-nums text-slate-500">{r.from}: {eur(r.before)} · {r.to}: {eur(r.now)}</span></span>
                <b className={`shrink-0 tabular-nums ${Math.abs(r.change) < 0.5 ? 'text-slate-600' : (r.change > 0) === upIsGood ? 'text-emerald-700' : 'text-rose-700'}`}>{Math.abs(r.change) < 0.5 ? 'igual' : pct(r.change)}</b>
              </li>
            ))}</ul>
          </Card>
        )}
        {season && (
          <Card title="Tus meses, de media" sub="Media de cada mes en los años que llevas apuntados" className="lg:col-span-2">
            <TimeChart height={200} points={season.map(s => ({ tick: MONTHS_SHORT[s.m], title: `${MONTHS_FULL[s.m]}: ${s.years} ${s.years === 1 ? 'año' : 'años'}, ${pct(s.index)} sobre la media` }))} label="Media por mes del año" series={[{ key: 's', label: 'Media', color: chart, data: season.map(s => s.avg) }]}
              refLine={{ value: Math.round(season.reduce((a, s) => a + s.avg, 0) / 12), label: 'media' }}
              onPick={i => drill({ title: `Cada ${MONTHS_FULL[i].toLowerCase()}`, match: e => Number(e.date.slice(5, 7)) === i + 1 })} />
          </Card>
        )}
      </div>
    </div>
  );
}
