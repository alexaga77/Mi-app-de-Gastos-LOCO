import { describe, expect, it } from 'vitest';
import { annualSummary, breakdown, compareBreakdown, cumulative, heatmap, historicAvg, monthSummary, tagTotals } from '../src/lib/stats.js';
import { exp, sampleTree } from './helpers.js';

const tree = sampleTree();
const list = [
  exp('2025-11-03', 100), exp('2025-12-05', 50, 'rest'),
  exp('2026-10-10', 200), exp('2026-11-02', 30, 'gas'), exp('2026-11-20', 70),
  exp('2026-12-01', 10, 'super', { tags: ['efectivo'] }), exp('2026-12-05', 40, 'rest', { tags: ['cena'] }), exp('2026-12-08', 25, 'gas'),
];

describe('mes', () => {
  it('compara con el mes anterior a la misma altura y con el año pasado', () => {
    const s = monthSummary(list, '2026-12', '2026-12-06');
    expect(s.total).toBe(7500);
    expect(s.prev).toEqual({ month: '2026-11', full: 10000, sameDay: 3000 });
    expect(s.lastYear).toEqual({ month: '2025-12', full: 5000, sameDay: 5000 });
    expect(s.day).toBe(6);
  });
  it('media histórica cuenta los meses sin gastos', () => {
    // nov-25 … nov-26 = 13 meses; total 450 €
    expect(historicAvg(list, '2026-12')).toBe(Math.round(45000 / 13));
  });
  it('acumulado diario hasta hoy', () => {
    const c = cumulative(list, '2026-12', 6);
    expect(c).toHaveLength(31);
    expect(c[0]).toBe(1000);
    expect(c[4]).toBe(5000);
    expect(c[5]).toBe(5000);
    expect(c[6]).toBeNull();
  });
});

describe('categorías', () => {
  it('agrupa subcategorías bajo su padre', () => {
    const b = breakdown(list.filter(e => e.date >= '2026-12'), tree);
    expect(b.map(r => [r.id, r.cents])).toEqual([['food', 5000], ['car', 2500]]);
    expect(b[0].subs).toEqual([{ id: 'rest', cents: 4000 }, { id: 'super', cents: 1000 }]);
  });
  it('compara dos periodos por categoría', () => {
    const rows = compareBreakdown(list.filter(e => e.date >= '2026-12'), list.filter(e => e.date.startsWith('2026-11')), tree);
    const food = rows.find(r => r.id === 'food');
    expect(food).toMatchObject({ a: 5000, b: 7000 });
    expect(food.subs.find(s => s.id === 'super')).toEqual({ id: 'super', a: 1000, b: 7000 });
  });
});

describe('años', () => {
  it('resumen anual con el mismo periodo del año anterior', () => {
    const s = annualSummary(list, 2026, tree, '2026-12-08');
    expect(s.total).toBe(37500);
    expect(s.count).toBe(6);
    expect(s.maxMonth).toEqual({ m: 9, cents: 20000 });
    expect(s.prev).toEqual({ full: 15000, samePeriod: 15000 });
    expect(s.avgMonth).toBe(Math.round(37500 / 12));
    expect(s.biggest.amount_cents).toBe(20000);
  });
  it('mapa de calor', () => {
    const h = heatmap(list);
    expect(h.years).toEqual([2026, 2025]);
    expect(h.grid.get(2025)[10]).toBe(10000);
    expect(h.max).toBe(20000);
  });
  it('etiquetas', () => {
    expect(tagTotals(list).map(t => t.tag)).toEqual(['cena', 'efectivo']);
  });
});
