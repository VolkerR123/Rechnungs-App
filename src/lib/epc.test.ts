import { describe, expect, it } from 'vitest';
import { amountToEpc, buildEpcPayload, paymentReference } from './epc';

const base = {
  bic: 'BYLADEM1001',
  accountHolder: 'Max Mustermann',
  iban: 'DE89 3704 0044 0532 0130 00',
  amountEUR: 226.0,
  reference: paymentReference('261218/1'),
};

describe('buildEpcPayload', () => {
  it('erzeugt EPC-Struktur BCD/002/1/SCT', () => {
    const lines = buildEpcPayload(base).split('\n');
    expect(lines[0]).toBe('BCD');
    expect(lines[1]).toBe('002');
    expect(lines[2]).toBe('1');
    expect(lines[3]).toBe('SCT');
    expect(lines[4]).toBe('BYLADEM1001');
    expect(lines[5]).toBe('Max Mustermann');
  });

  it('IBAN ohne Leerzeichen', () => {
    const lines = buildEpcPayload(base).split('\n');
    expect(lines[6]).toBe('DE89370400440532013000');
  });

  it('Betrag punkt-notiert mit EUR-Präfix', () => {
    expect(amountToEpc(226)).toBe('EUR226.00');
    expect(amountToEpc(35.66)).toBe('EUR35.66');
    const lines = buildEpcPayload(base).split('\n');
    expect(lines[7]).toBe('EUR226.00');
  });

  it('Verwendungszweck ohne Leerzeichen, max. 35 Zeichen', () => {
    const long = buildEpcPayload({ ...base, reference: 'RG 261218/1 padded to be long' });
    expect(long.split('\n')[10]).toBe('RG261218/1paddedtobelong');
    const veryLong = buildEpcPayload({ ...base, reference: 'A'.repeat(60) });
    expect(veryLong.split('\n')[10]).toHaveLength(35);
  });

  it('Umlaute bleiben als UTF-8-Zeichen erhalten', () => {
    const p = buildEpcPayload({ ...base, accountHolder: 'Saskia Kirstätter, Car à Vin' });
    expect(p).toContain('Saskia Kirstätter, Car à Vin');
  });
});

describe('paymentReference', () => {
  it('RG + Rechnungsnummer', () => {
    expect(paymentReference('261218/1')).toBe('RG 261218/1');
  });
});
