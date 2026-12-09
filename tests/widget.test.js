import { describe, expect, it } from 'vitest';
import { widgetData } from '../src/lib/widgetData.js';

const e = (date, amount_cents) => ({ id: date + amount_cents, date, amount_cents, category_id: 'c' });

describe('widgetData', () => {
  it('total del mes y comparación con el mes anterior al mismo día', () => {
    const list = [e('2026-12-02', 1000), e('2026-12-05', 1500), e('2026-11-03', 2000), e('2026-11-20', 9000)];
    const d = widgetData(list, 'Principal', false, '2026-12-09');
    expect(d.month).toBe('2026-12');
    expect(d.label).toBe('Diciembre');
    expect(d.total).toMatch(/^25,00.€$/);
    expect(d.delta).toBe('▲ 25 % vs. nov');
    expect(d.trend).toBe('up');
  });
  it('sin mes anterior: cuenta de gastos; con varios perfiles muestra el nombre', () => {
    const d = widgetData([e('2026-01-02', 500)], 'Ana', true, '2026-01-10');
    expect(d.label).toBe('Enero · Ana');
    expect(d.delta).toBe('1 gasto');
    expect(d.trend).toBe('same');
  });
});
