import { describe, expect, it } from 'vitest';
import { autoGrain, buckets, comparisons, kindOf, labelOf, lastMonthsP, monthP, quarterP, shiftP, yearP } from '../src/lib/period.js';
import { byWeekday, figures, forecastMonth, frequent, monthRank, movers, ownInflation, records, seasonality, streaks, top20Share } from '../src/lib/insights.js';
import { buildTree } from '../src/lib/tree.js';

const e = (date, eur, category_id = 'a', note = '') => ({ id: `${date}${eur}${note}`, date, amount_cents: eur * 100, category_id, note, tags: [] });

describe('periodos', () => {
  it('reconoce y nombra cada tipo', () => {
    expect(kindOf(monthP('2026-02'))).toBe('month');
    expect(kindOf(yearP(2026))).toBe('year');
    expect(kindOf(quarterP(2026, 3))).toBe('quarter');
    expect(kindOf({ from: '2026-02-01', to: '2026-02-27' })).toBe('days');
    expect(labelOf(monthP('2026-02'))).toBe('Febrero 2026');
    expect(labelOf(lastMonthsP(3, '2026-01-15'))).toBe('Nov 25 – Ene 26');
    expect(labelOf({ from: '2025-12-28', to: '2026-01-03' })).toBe('28 dic 2025 – 3 ene 2026');
  });
  it('mueve meses enteros sin perder días (enero → febrero → enero)', () => {
    expect(shiftP(monthP('2026-01'), 1)).toEqual(monthP('2026-02'));
    expect(shiftP(monthP('2026-02'), -1)).toEqual(monthP('2026-01'));
    expect(shiftP(quarterP(2026, 1), -1)).toEqual(quarterP(2025, 4));
    expect(shiftP({ from: '2026-03-01', to: '2026-03-07' }, -1)).toEqual({ from: '2026-02-22', to: '2026-02-28' });
  });
  it('corta los demás a la misma altura si el periodo va a medias', () => {
    const a = monthP('2026-12');
    expect(comparisons(a, { mode: 'prev' }, '2026-12-10')[0].p).toEqual({ from: '2026-11-01', to: '2026-11-10' });
    expect(comparisons(a, { mode: 'prev' }, '2026-12-10', false)[0].p).toEqual(monthP('2026-11'));
    expect(comparisons(a, { mode: 'prev' }, '2026-12-31')[0].p).toEqual(monthP('2026-11'));
    expect(comparisons(yearP(2026), { mode: 'years', years: [2025, 2023] }, '2026-06-30').map(c => c.p.to)).toEqual(['2025-06-30', '2023-06-30']);
    expect(comparisons(a, { mode: 'custom', period: monthP('2026-08') }, '2026-12-05')[0].p.to).toBe('2026-08-05');
    expect(comparisons(monthP('2026-05'), { mode: 'prev' }, '2026-12-05')[0].p).toEqual(monthP('2026-04'));
  });
  it('el 31 de un mes incluye el mes corto entero', () => {
    expect(comparisons(monthP('2026-03'), { mode: 'prev' }, '2026-03-30')[0].p).toEqual(monthP('2026-02'));
  });
});

describe('tramos', () => {
  const list = [e('2026-01-01', 10), e('2026-01-05', 5), e('2026-02-10', 7), e('2027-01-01', 99)];
  it('incluye los vacíos y no pierde importe con ningún detalle', () => {
    for (const g of ['day', 'week', 'month', 'quarter', 'year']) {
      const b = buckets(list, yearP(2026), g);
      expect(b.reduce((s, x) => s + x.cents, 0)).toBe(2200);
      expect(b[0].from).toBe('2026-01-01');
      expect(b.at(-1).to).toBe('2026-12-31');
      for (let i = 1; i < b.length; i++) expect(b[i].from > b[i - 1].to).toBe(true);
    }
    expect(buckets(list, yearP(2026), 'month')).toHaveLength(12);
    expect(buckets(list, yearP(2026), 'day')).toHaveLength(365);
  });
  it('elige el detalle según la duración', () => {
    expect([monthP('2026-01'), yearP(2026), { from: '2015-01-01', to: '2026-12-31' }].map(autoGrain)).toEqual(['day', 'month', 'year']);
  });
});

describe('medidas', () => {
  it('previsión: lo que llevas más lo que sueles gastar desde este día', () => {
    const list = ['2026-01', '2026-02', '2026-03', '2026-04'].flatMap(m => [e(`${m}-02`, 100), e(`${m}-20`, 50)]).concat(e('2026-05-02', 120));
    expect(forecastMonth(list, '2026-05-10')).toMatchObject({ spent: 12000, value: 17000, low: 17000, high: 17000 });
    expect(forecastMonth(list, '2026-05-25').value).toBe(12000);
    expect(forecastMonth(list.slice(0, 4), '2026-02-10')).toBeNull();
  });
  it('puesto del mes a estas alturas', () => {
    const list = [e('2026-01-02', 1), e('2026-02-02', 50), e('2026-03-02', 10), e('2026-04-02', 30), e('2026-04-29', 500), e('2026-05-02', 40)];
    expect(monthRank(list, '2026-05', '2026-05-10')).toEqual({ rank: 2, of: 4, cut: 10 });
    expect(monthRank(list, '2026-04', '2026-05-10')).toBeNull(); // solo 3 meses cerrados
  });
  it('rachas a cero y días de la semana', () => {
    const list = [e('2026-01-05', 10), e('2026-01-10', 20)]; // lunes y sábado
    const span = { from: '2026-01-05', to: '2026-01-11' };
    expect(streaks(list, span)).toMatchObject({ longest: 4, from: '2026-01-06', to: '2026-01-09', current: 1 });
    expect(byWeekday(list, span).map(d => d.avg)).toEqual([1000, 0, 0, 0, 0, 2000, 0]);
  });
  it('las medias no cuentan los días que faltan por llegar', () => {
    const f = figures([e('2026-01-01', 100)], monthP('2026-01'), '2026-01-10');
    expect(f).toMatchObject({ days: 10, perDay: 1000, quiet: 9, active: 1 });
    expect(figures([], monthP('2026-01'), '2026-01-10')).toMatchObject({ days: 0, perDay: 0, cents: 0 });
  });
  it('inflación propia: compara medianas del primer y último año con al menos 2 apuntes', () => {
    const list = [e('2024-01-01', 10, 'a', 'Pelu'), e('2024-02-01', 10, 'a', 'pelu'), e('2025-01-01', 90, 'a', 'Pelu'), e('2026-01-01', 13, 'a', 'Pelu'), e('2026-02-01', 13, 'a', 'Pelu')];
    expect(ownInflation(list)[0]).toMatchObject({ from: '2024', to: '2026', before: 1000, now: 1300 });
    expect(Math.round(ownInflation(list)[0].change)).toBe(30);
    expect(frequent(list)[0]).toMatchObject({ count: 5, avg: 2720 });
  });
  it('récords, concentración y lo que más cambia', () => {
    const tree = buildTree([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]);
    const a = [e('2026-01-01', 10), e('2026-01-01', 15, 'b'), e('2026-02-03', 20)];
    expect(records(a)).toMatchObject({ day: { key: '2026-01-01', cents: 2500 }, month: { key: '2026-01' }, busiest: { cents: 2 }, biggest: { amount_cents: 2000 } });
    expect(movers(a, [e('2025-01-01', 100, 'b')], tree)[0]).toMatchObject({ id: 'b', diff: -8500 });
    expect(top20Share(Array.from({ length: 10 }, (_, i) => e('2026-01-01', i < 2 ? 40 : 2.5)))).toBe(80);
    expect(records([])).toBeNull();
  });
  it('estacionalidad solo con un año cerrado o más', () => {
    const list = Array.from({ length: 14 }, (_, i) => e(`${2025 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}-05`, i === 12 ? 40 : 20));
    expect(seasonality(list, '2026-03-01')[0].index).toBeGreaterThan(0);
    expect(seasonality(list.slice(0, 5), '2025-06-01')).toBeNull();
  });
});
