import { describe, expect, it } from 'vitest';
import { eur, parseCents, pct, signedEur } from '../src/lib/money.js';
import { pressKey } from '../src/features/add/Keypad.jsx';

describe('parseCents', () => {
  it.each([
    [12.5, 1250], [0.1 + 0.2, 30], ['12,5', 1250], ['1.234,56', 123456], ['1,234.56', 123456],
    ['-45,90 €', -4590], ['45,90-', -4590], ['(30.00)', -3000], ['1.234', 123400], ['3.5', 350],
    ['+7', 700], ['1 234,50', 123450], ['EUR 9,99', 999],
  ])('%s → %i', (input, cents) => expect(parseCents(input)).toBe(cents));
  it('devuelve NaN si no es un importe', () => {
    expect(parseCents('abc')).toBeNaN();
    expect(parseCents('')).toBeNaN();
  });
});

describe('formato', () => {
  it('euros en español', () => {
    expect(eur(123456)).toBe('1.234,56\u00a0€');
    expect(eur(99, 0)).toBe('1\u00a0€');
    expect(signedEur(-500)).toMatch(/^−5/);
    expect(pct(12.4)).toBe('+12 %');
    expect(pct(NaN)).toBe('—');
  });
});

describe('teclado', () => {
  const type = keys => keys.split('').reduce((v, k) => pressKey(v, k === '<' ? 'del' : k), '');
  it('escribe importes con coma', () => {
    expect(type('12,50')).toBe('12,50');
    expect(type(',5')).toBe('0,5');
    expect(type('12,555')).toBe('12,55');
    expect(type('1,,2')).toBe('1,2');
    expect(type('007')).toBe('7');
    expect(type('12<3')).toBe('13');
  });
});
