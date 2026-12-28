import { describe, expect, it } from 'vitest';
import { monthBalance, savedByMonth, yearBalance } from '../src/lib/balance.js';
import { pickSheet } from '../src/lib/excel.js';
import { exp } from './helpers.js';

const expenses = [exp('2026-01-05', 400), exp('2026-02-05', 900), exp('2026-03-05', 300)];
const incomes = [exp('2026-01-28', 1000), exp('2026-03-28', 200)];

describe('balance', () => {
  it('del mes', () => {
    expect(monthBalance(expenses, incomes, '2026-01')).toEqual({ income: 100000, spent: 40000, saved: 60000, rate: 60 });
    expect(monthBalance(expenses, incomes, '2026-02').rate).toBeNull();
  });
  it('del año: los meses sin ingresos apuntados no cuentan', () => {
    const b = yearBalance(expenses, incomes, 2026, '2026-03-30');
    expect(b).toMatchObject({ counted: 2, elapsed: 3, income: 120000, spent: 70000, saved: 50000 });
    expect(savedByMonth(b).slice(0, 4)).toEqual([60000, 60000, 50000, null]);
  });
});

describe('hoja del Excel', () => {
  it('no deja importar gastos como ingresos ni al revés', () => {
    expect(pickSheet(['Resumen', 'Gastos', 'Ingresos'], 'ingresos')).toBe('Ingresos');
    expect(pickSheet(['Hoja1'], 'ingresos')).toBe('Hoja1');
    expect(() => pickSheet(['Gastos'], 'ingresos')).toThrow(/hoja de ingresos/);
    expect(() => pickSheet(['Ingresos'], 'gastos')).toThrow(/hoja de gastos/);
  });
});
