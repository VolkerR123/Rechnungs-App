import { describe, expect, it } from 'vitest';
import { computeTotals, lineNet, roundCents, SMALL_BUSINESS_HINT } from './invoice';
import type { InvoiceItem } from '../types';

function item(partial: Partial<InvoiceItem>): InvoiceItem {
  return { pos: 1, description: 'x', quantity: 1, unit: 'Stück', unitPrice: 0, taxRate: 19, ...partial };
}

describe('roundCents', () => {
  it('rundet kaufmännisch auf zwei Stellen', () => {
    expect(roundCents(1.005)).toBe(1.01);
    expect(roundCents(0.1 + 0.2)).toBe(0.3);
    expect(roundCents(10)).toBe(10);
  });
});

describe('lineNet', () => {
  it('berechnet Menge × Einzelpreis', () => {
    expect(lineNet(item({ quantity: 3, unitPrice: 10 }))).toBe(30);
    expect(lineNet(item({ quantity: 2.5, unitPrice: 4.4 }))).toBe(11);
    expect(lineNet(item({ quantity: 1, unitPrice: 0.1 }))).toBe(0.1);
  });
});

describe('computeTotals', () => {
  it('einheitlicher Satz 19%', () => {
    const t = computeTotals([
      item({ quantity: 1, unitPrice: 100, taxRate: 19 }),
      item({ quantity: 2, unitPrice: 50, taxRate: 19 }),
    ]);
    expect(t.netTotal).toBe(200);
    expect(t.taxTotal).toBe(38);
    expect(t.grossTotal).toBe(238);
    expect(t.groups).toEqual([{ rate: 19, net: 200, tax: 38 }]);
  });

  it('gemischte Sätze 19% und 7% gruppiert nach Satz', () => {
    const t = computeTotals([
      item({ quantity: 1, unitPrice: 100, taxRate: 19 }),
      item({ quantity: 1, unitPrice: 50, taxRate: 7 }),
      item({ quantity: 2, unitPrice: 25, taxRate: 7 }),
    ]);
    expect(t.groups).toEqual([
      { rate: 19, net: 100, tax: 19 },
      { rate: 7, net: 100, tax: 7 },
    ]);
    expect(t.netTotal).toBe(200);
    expect(t.taxTotal).toBe(26);
    expect(t.grossTotal).toBe(226);
  });

  it('Kleinunternehmer (§19): keine USt-Zeilen, Brutto = Netto', () => {
    const t = computeTotals([item({ quantity: 1, unitPrice: 100, taxRate: 19 })], true);
    expect(t.smallBusiness).toBe(true);
    expect(t.groups[0].tax).toBe(0);
    expect(t.taxTotal).toBe(0);
    expect(t.grossTotal).toBe(t.netTotal);
    expect(SMALL_BUSINESS_HINT).toContain('§ 19 UStG');
  });

  it('leere Positionen ergeben Null', () => {
    const t = computeTotals([]);
    expect(t.netTotal).toBe(0);
    expect(t.taxTotal).toBe(0);
    expect(t.grossTotal).toBe(0);
    expect(t.groups).toEqual([]);
  });

  it('rundet Steuer pro Gruppe auf volle Cent', () => {
    const t = computeTotals([item({ quantity: 1, unitPrice: 33.33, taxRate: 7 })]);
    expect(t.groups[0].net).toBe(33.33);
    expect(t.groups[0].tax).toBe(2.33);
    expect(t.grossTotal).toBe(35.66);
  });
});
