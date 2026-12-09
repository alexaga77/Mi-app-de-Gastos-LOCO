import { describe, expect, it } from 'vitest';
import { parseBank, parseDate, parseHistory } from '../src/lib/excel.js';

describe('parseDate', () => {
  it.each([
    ['2026-12-07', '2026-12-07'], ['07/12/2026', '2026-12-07'], ['7-12-26', '2026-12-07'], ['2026/1/5', '2026-01-05'],
    [new Date(2026, 11, 7), '2026-12-07'], [46363, '2026-12-07'], ['hola', ''],
  ])('%s', (raw, iso) => expect(parseDate(raw)).toBe(iso));
});

describe('parseHistory', () => {
  it('lee el Excel de la app anterior', () => {
    const rows = [
      ['Fecha y hora', 'Categoría', 'Cantidad en la divisa predeterminada', 'Divisa predeterminada', 'Comentario'],
      ['2026-12-01', 'Alimentación', 23.4, 'EUR', 'Mercadona'],
      ['2026-12-02', 'Gasolina', '45,10', 'EUR', ''],
      ['', '', '', '', ''],
    ];
    const r = parseHistory(rows);
    expect(r.hasSub).toBe(false);
    expect(r.rows).toEqual([
      { date: '2026-12-01', cents: 2340, cat: 'Alimentación', sub: '', note: 'Mercadona', tags: [] },
      { date: '2026-12-02', cents: 4510, cat: 'Gasolina', sub: '', note: '', tags: [] },
    ]);
  });
  it('lee el Excel exportado por esta app (con subcategoría y etiquetas)', () => {
    const rows = [['Fecha', 'Categoría', 'Subcategoría', 'Importe', 'Nota', 'Etiquetas'], ['2026-12-03', 'Coche', 'Peajes', 3.2, 'AP-9', 'viaje, galicia']];
    const r = parseHistory(rows);
    expect(r.hasSub).toBe(true);
    expect(r.rows[0]).toMatchObject({ cat: 'Coche', sub: 'Peajes', cents: 320, tags: ['viaje', 'galicia'] });
  });
});

describe('parseBank', () => {
  it('extracto con importe negativo para cargos y cabecera desplazada', () => {
    const rows = [
      ['ABANCA', '', '', '', ''],
      ['Cuenta ES00 ****', '', '', '', ''],
      [],
      ['Fecha operación', 'Fecha valor', 'Concepto', 'Importe', 'Saldo'],
      ['03/12/2026', '03/12/2026', 'COMPRA MERCADONA', '-23,40', '1.000,00'],
      ['01/12/2026', '01/12/2026', 'NOMINA', '1.500,00', '1.023,40'],
      ['02/12/2026', '02/12/2026', 'CAFE', '-1,20', '-'],
      ['02/12/2026', '02/12/2026', 'CAFE', '-1,20', '-'],
    ];
    const r = parseBank(rows);
    expect(r.income).toBe(1);
    expect(r.rows.map(x => [x.date, x.cents, x.concept])).toEqual([
      ['2026-12-02', 120, 'CAFE'], ['2026-12-02', 120, 'CAFE'], ['2026-12-03', 2340, 'COMPRA MERCADONA'],
    ]);
    expect(new Set(r.rows.map(x => x.key)).size).toBe(3); // dos cafés iguales, claves distintas
  });
  it('extracto con columnas Cargo y Abono', () => {
    const rows = [['Fecha', 'Descripción', 'Cargo', 'Abono'], ['2026-12-05', 'Gasolinera', 50, ''], ['2026-12-06', 'Bizum', '', 20]];
    const r = parseBank(rows);
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]).toMatchObject({ cents: 5000, concept: 'Gasolinera' });
  });
  it('avisa si no encuentra la cabecera', () => {
    expect(() => parseBank([['a', 'b'], [1, 2]])).toThrow(/cabecera/);
  });
});
