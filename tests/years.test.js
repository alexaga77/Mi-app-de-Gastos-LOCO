import { describe, expect, it } from 'vitest';
import { pickYears, toggleYear, yearCandidates, yearColor } from '../src/lib/years.js';
import { compareMany, runningTotal } from '../src/lib/stats.js';
import { averageOf } from '../src/lib/periods.js';
import { exp, sampleTree } from './helpers.js';

const years = [2026, 2025, 2024, 2023];

describe('con qué años comparar', () => {
  it('uno, dos, tres o todos', () => {
    expect(pickYears(years, 2026, { mode: 1 })).toEqual([2025]);
    expect(pickYears(years, 2026, { mode: 2 })).toEqual([2025, 2024]);
    expect(pickYears(years, 2026, { mode: 3 })).toEqual([2025, 2024, 2023]);
    expect(pickYears([...years, 2022], 2026, { mode: 'all' })).toEqual([2025, 2024, 2023, 2022]);
  });
  it('desde un año intermedio, primero los anteriores y luego los posteriores', () => {
    expect(yearCandidates(years, 2024)).toEqual([2023, 2025, 2026]);
    expect(pickYears(years, 2024, { mode: 2 })).toEqual([2025, 2023]);
  });
  it('sin historial usa el año anterior', () => {
    expect(pickYears([2026], 2026, { mode: 'all' })).toEqual([2025]);
  });
  it('años sueltos: no se queda vacío ni se compara consigo mismo', () => {
    const sel = toggleYear(years, 2026, { mode: 2 }, 2025);
    expect(pickYears(years, 2026, sel)).toEqual([2024]);
    expect(toggleYear(years, 2026, sel, 2024)).toBe(sel);
    expect(pickYears(years, 2024, sel)).toEqual([2023]);
  });
  it('el color de un año no cambia al quitar otros', () => {
    const p = ['b', 'c', 'd'];
    expect(yearColor(years, 2026, 2024, p)).toBe('c');
    expect(yearColor([...years, 2022], 2026, 2022, p, 'gris')).toBe('gris');
  });
});

describe('varios periodos', () => {
  it('cruza categorías y subcategorías con todos los periodos', () => {
    const rows = compareMany([[exp('2026-01-01', 10)], [exp('2025-01-01', 20, 'rest')], [exp('2024-01-01', 5, 'gas')]], sampleTree());
    expect(rows.map(r => [r.id, r.values])).toEqual([['food', [1000, 2000, 0]], ['car', [0, 0, 500]]]);
    expect(rows[0].subs).toEqual([{ id: 'rest', values: [0, 2000, 0] }, { id: 'super', values: [1000, 0, 0] }]);
  });
  it('el acumulado no pinta el futuro', () => {
    expect(runningTotal([1, 2, 3], 2)).toEqual([1, 3, null]);
  });
  it('la media ignora los años a medias', () => {
    expect(averageOf([{ total: 100 }, { total: 200 }, { total: 9, partial: 'en curso' }])).toEqual({ cents: 150, n: 2 });
    expect(averageOf([{ total: 9, partial: 'x' }])).toBeNull();
  });
});
