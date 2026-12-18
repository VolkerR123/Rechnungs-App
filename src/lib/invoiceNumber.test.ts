import { describe, expect, it } from 'vitest';
import { bumpCounter, counterForDay, dayKeyForDate, dayKeyForISO, nextInvoiceNumber, parseInvoiceNumber } from './invoiceNumber';

describe('dayKey', () => {
  it('18.12.2026 → 261218 (JJMMTT ohne führende Nullen)', () => {
    expect(dayKeyForDate(new Date(2026, 11, 18))).toBe('261218');
    expect(dayKeyForISO('2026-12-18')).toBe('261218');
  });

  it('05.01.2027 → 2715 (keine führenden Nullen)', () => {
    expect(dayKeyForISO('2027-01-05')).toBe('2715');
  });
});

describe('nextInvoiceNumber', () => {
  it('erzeugt JJMMTT/Tageszähler', () => {
    expect(nextInvoiceNumber('261218', 0)).toBe('261218/1');
    expect(nextInvoiceNumber('261218', 4)).toBe('261218/5');
  });
});

describe('parseInvoiceNumber', () => {
  it('parst gültige Nummern', () => {
    expect(parseInvoiceNumber('261218/1')).toEqual({ dayKey: '261218', counter: 1 });
    expect(parseInvoiceNumber(' 2715/12 ')).toEqual({ dayKey: '2715', counter: 12 });
  });

  it('lehnt ungültige Nummern ab', () => {
    expect(parseInvoiceNumber('RE-260515')).toBeNull();
    expect(parseInvoiceNumber('261218/')).toBeNull();
    expect(parseInvoiceNumber('261218/0')).toBeNull();
    expect(parseInvoiceNumber('')).toBeNull();
  });
});

describe('counter', () => {
  it('Zähler resettet pro Tag (neuer dayKey startet bei 0)', () => {
    const counters = bumpCounter({}, '261218', 3);
    expect(counterForDay(counters, '261218')).toBe(3);
    expect(counterForDay(counters, '261219')).toBe(0);
    expect(nextInvoiceNumber('261219', counterForDay(counters, '261219'))).toBe('261219/1');
  });

  it('bumpCounter nimmt das Maximum', () => {
    const counters = bumpCounter({ '261218': 5 }, '261218', 2);
    expect(counters['261218']).toBe(5);
  });
});
