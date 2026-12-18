import { describe, expect, it } from 'vitest';
import QRCode from 'qrcode';
import { BinaryBitmap, HybridBinarizer, QRCodeReader, RGBLuminanceSource } from '@zxing/library';
import { encodeQr } from './qr';
import { buildEpcPayload, paymentReference } from './epc';

function referenceMatrix(text: string): { size: number; modules: boolean[][] } {
  const qr = QRCode.create([{ data: new TextEncoder().encode(text), mode: 'byte' }], {
    errorCorrectionLevel: 'M',
    maskPattern: 0,
  } as never);
  const size: number = qr.modules.size;
  const data = qr.modules.data as unknown as Uint8ClampedArray;
  const modules: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) row.push(data[r * size + c] === 1);
    modules.push(row);
  }
  return { size, modules };
}

function decode(modules: boolean[][], size: number): string {
  const quiet = 4;
  const total = size + quiet * 2;
  const pixels = new Uint8ClampedArray(total * total).fill(255);
  for (let r = 0; r < size; r++)
    for (let c = 0; c < size; c++)
      pixels[(r + quiet) * total + (c + quiet)] = modules[r][c] ? 0 : 255;
  const source = new RGBLuminanceSource(pixels, total, total);
  const bitmap = new BinaryBitmap(new HybridBinarizer(source));
  return new QRCodeReader().decode(bitmap).getText();
}

function expectSameAsReference(text: string) {
  const ours = encodeQr(text);
  const ref = referenceMatrix(text);
  expect(ours.size).toBe(ref.size);
  expect(ours.modules).toEqual(ref.modules);
}

describe('encodeQr vs Referenz-Implementierung (qrcode, Byte-Modus, ECC M, Maske 0)', () => {
  it('kurzer ASCII-Text', () => {
    expectSameAsReference('HELLO WORLD');
  });

  it('EPC-Payload mit Umlauten und Sonderzeichen', () => {
    const payload = buildEpcPayload({
      bic: 'BYLADEM1001',
      accountHolder: 'Saskia Kirstätter, Car à Vin',
      iban: 'DE89 3704 0044 0532 0130 00',
      amountEUR: 226.0,
      reference: paymentReference('261218/1'),
    });
    expect(payload).toContain('à');
    expectSameAsReference(payload);
  });

  it('mittlere Version (6)', () => {
    expectSameAsReference('BCD\n002\n1\nSCT\n' + 'X'.repeat(100));
  });
});

describe('encodeQr: Dekodierbarkeit (ZXing) – Garantie für scanbare Codes', () => {
  const cases: [string, string][] = [
    ['Version 1', 'HELLO WORLD'],
    ['Version 5/6', 'BCD\n002\n1\nSCT\n' + 'X'.repeat(100)],
    ['Version 7+ (mit Version-Info)', 'A'.repeat(107)],
    ['Version 10+ (16-Bit-Zähler)', 'BCD\n002\n1\nSCT\n' + 'DE89370400440532013000\n'.repeat(8) + 'EUR123.45\n\n\nRG261218/1\n'],
    ['EPC mit Umlauten', buildEpcPayload({
      bic: 'BYLADEM1001',
      accountHolder: 'Saskia Kirstätter, Car à Vin',
      iban: 'DE89 3704 0044 0532 0130 00',
      amountEUR: 226.0,
      reference: paymentReference('261218/1'),
    })],
  ];
  for (const [name, text] of cases) {
    it(name, () => {
      const qr = encodeQr(text);
      expect(decode(qr.modules, qr.size)).toBe(text);
    });
  }

  it('Version 1: 21×21 mit Finder-Pattern', () => {
    const qr = encodeQr('HELLO WORLD');
    expect(qr.size).toBe(21);
    const isFinder = (r: number, c: number) =>
      qr.modules[r][c] && qr.modules[r][c + 6] && qr.modules[r + 6][c] && qr.modules[r + 6][c + 6] &&
      qr.modules[r + 3][c + 3] && !qr.modules[r + 1][c + 1] && !qr.modules[r + 5][c + 5];
    expect(isFinder(0, 0)).toBe(true);
    expect(isFinder(0, 14)).toBe(true);
    expect(isFinder(14, 0)).toBe(true);
  });

  it('wirft Fehler bei zu langem Text', () => {
    expect(() => encodeQr('x'.repeat(3000))).toThrow();
  });
});
