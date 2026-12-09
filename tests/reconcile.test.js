import { describe, expect, it } from 'vitest';
import { reconcile } from '../src/lib/reconcile.js';
import { exp } from './helpers.js';

const bank = [
  { key: 'a', date: '2026-12-01', cents: 2340, concept: 'MERCADONA' },
  { key: 'b', date: '2026-12-02', cents: 120, concept: 'CAFE' },
  { key: 'c', date: '2026-12-02', cents: 120, concept: 'CAFE' },
  { key: 'd', date: '2026-12-04', cents: 5000, concept: 'GASOLINERA' },
  { key: 'e', date: '2026-12-06', cents: 1250, concept: 'BAR' },
  { key: 'f', date: '2026-12-07', cents: 9900, concept: 'TRASPASO' },
];

describe('reconcile', () => {
  const app = [
    exp('2026-12-01', 23.4), exp('2026-12-02', 1.2), exp('2026-12-03', 1.2), // segundo café apuntado un día tarde
    exp('2026-12-06', 12), // error al teclear: 12 en vez de 12,50
    exp('2026-12-05', 8, 'rest'), // efectivo sin marcar
    exp('2026-12-05', 5, 'rest', { tags: ['efectivo'] }),
    exp('2026-11-20', 99), // fuera del periodo
  ];
  const r = reconcile(bank, app, { ignored: new Set(['f']) });

  it('empareja por importe y fecha cercana', () => {
    expect(r.matched.map(m => m.key)).toEqual(['a', 'b', 'c']);
  });
  it('lo que falta en la app, con pista si hay uno parecido', () => {
    expect(r.missing.map(m => m.key)).toEqual(['d', 'e']);
    expect(r.missing.find(m => m.key === 'e').near.amount_cents).toBe(1200);
    expect(r.missing.find(m => m.key === 'd').near).toBeNull();
  });
  it('lo que sobra excluye efectivo y lo de fuera del periodo', () => {
    expect(r.extra.map(e => e.amount_cents).sort()).toEqual([1200, 800]);
    expect(r.cash).toHaveLength(1);
    expect(r.ignored.map(b => b.key)).toEqual(['f']);
  });
  it('totales del periodo', () => {
    expect(r.from).toBe('2026-12-01');
    expect(r.to).toBe('2026-12-07');
    expect(r.bankTotal).toBe(2340 + 120 + 120 + 5000 + 1250 + 9900);
    expect(r.appTotal).toBe(2340 + 120 + 120 + 1200 + 800 + 500);
  });
  it('sin margen exige la misma fecha', () => {
    const strict = reconcile(bank, app, { tolerance: 0 });
    expect(strict.matched.map(m => m.key)).toEqual(['a', 'b']);
  });
});
