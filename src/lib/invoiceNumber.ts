export interface ParsedInvoiceNumber {
  dayKey: string;
  counter: number;
}

function unpadded(n: number): string {
  return String(n);
}

export function dayKeyForDate(date: Date): string {
  const yy = unpadded(date.getFullYear() % 100);
  const mm = unpadded(date.getMonth() + 1);
  const dd = unpadded(date.getDate());
  return `${yy}${mm}${dd}`;
}

export function dayKeyForISO(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${unpadded(y % 100)}${unpadded(m)}${unpadded(d)}`;
}

export function nextInvoiceNumber(dayKey: string, lastCounter: number): string {
  return `${dayKey}/${lastCounter + 1}`;
}

export function parseInvoiceNumber(number: string): ParsedInvoiceNumber | null {
  const match = /^(\d{4,6})\/(\d+)$/.exec(number.trim());
  if (!match) return null;
  const counter = Number(match[2]);
  if (!Number.isInteger(counter) || counter < 1) return null;
  return { dayKey: match[1], counter };
}

export function counterForDay(counters: Record<string, number>, dayKey: string): number {
  return counters[dayKey] ?? 0;
}

export function bumpCounter(counters: Record<string, number>, dayKey: string, counter: number): Record<string, number> {
  return { ...counters, [dayKey]: Math.max(counters[dayKey] ?? 0, counter) };
}
