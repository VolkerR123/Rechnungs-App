import type { Invoice, InvoiceItem } from '../types';

export interface TaxGroup {
  rate: number;
  net: number;
  tax: number;
}

export interface InvoiceTotals {
  groups: TaxGroup[];
  netTotal: number;
  taxTotal: number;
  grossTotal: number;
  smallBusiness: boolean;
}

export function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function lineNet(item: Pick<InvoiceItem, 'quantity' | 'unitPrice'>): number {
  return roundCents(item.quantity * item.unitPrice);
}

export function computeTotals(items: InvoiceItem[], smallBusiness = false): InvoiceTotals {
  const byRate = new Map<number, number>();
  for (const item of items) {
    const rate = item.taxRate;
    byRate.set(rate, roundCents((byRate.get(rate) ?? 0) + lineNet(item)));
  }
  const groups: TaxGroup[] = [...byRate.entries()]
    .map(([rate, net]) => ({
      rate,
      net,
      tax: smallBusiness ? 0 : roundCents((net * rate) / 100),
    }))
    .sort((a, b) => b.rate - a.rate);

  const netTotal = roundCents(groups.reduce((sum, g) => sum + g.net, 0));
  const taxTotal = roundCents(groups.reduce((sum, g) => sum + g.tax, 0));
  return {
    groups,
    netTotal,
    taxTotal,
    grossTotal: roundCents(netTotal + taxTotal),
    smallBusiness,
  };
}

export function computeInvoiceTotals(invoice: Pick<Invoice, 'items' | 'smallBusiness'>): InvoiceTotals {
  return computeTotals(invoice.items, invoice.smallBusiness);
}

export const SMALL_BUSINESS_HINT =
  'Gemäß § 19 UStG wird keine Umsatzsteuer ausgewiesen.';
