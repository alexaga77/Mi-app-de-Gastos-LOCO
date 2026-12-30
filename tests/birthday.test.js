import { describe, expect, it } from 'vitest';
import { isPartyTime, madridNow } from '../src/features/birthday/schedule.js';
import { monthlyCounts, yearRange } from '../src/features/birthday/year.js';
import { SURPRISES } from '../src/lib/notifications.js';

describe('cumpleaños', () => {
  it('usa la hora de Madrid aunque el dispositivo esté en otra zona', () => {
    expect(madridNow(new Date('2027-01-05T08:59:00Z'))).toEqual({ date: '2027-01-05', hour: 9 });
    expect(madridNow(new Date('2027-01-05T09:00:00Z'))).toEqual({ date: '2027-01-05', hour: 10 });
    expect(madridNow(new Date('2027-01-04T23:30:00Z')).date).toBe('2027-01-05');
  });

  it('la felicitación grande sale desde las 10:00 y solo ese día', () => {
    expect(isPartyTime(madridNow(new Date('2027-01-05T08:59:00Z')))).toBe(false);
    expect(isPartyTime(madridNow(new Date('2027-01-05T09:00:00Z')))).toBe(true);
    expect(isPartyTime(madridNow(new Date('2027-01-05T22:59:00Z')))).toBe(true);
    expect(isPartyTime(madridNow(new Date('2027-01-05T23:00:00Z')))).toBe(false);
  });

  it('las notificaciones están a las 10:00 de Madrid', () => {
    for (const n of SURPRISES) expect(madridNow(new Date(n.at)).hour).toBe(10);
    expect(madridNow(new Date(SURPRISES[1].at)).date).toBe('2027-01-05');
  });
});

describe('año entre cumpleaños', () => {
  const range = yearRange('2027-01-05');
  it('reparte los gastos en 12 meses que empiezan el día 5', () => {
    const c = monthlyCounts(['2026-01-05', '2026-02-04', '2026-02-05', '2026-12-31', '2027-01-04'].map(date => ({ date })), range);
    expect(c).toHaveLength(12);
    expect([c[0], c[1], c[11]]).toEqual([2, 1, 2]);
  });
  it('deja fuera lo anterior y el propio día', () => {
    expect(monthlyCounts([{ date: '2026-01-04' }, { date: '2027-01-05' }], range).every(n => n === 0)).toBe(true);
  });
});
