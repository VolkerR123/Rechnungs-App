export interface EpcData {
  bic: string;
  accountHolder: string;
  iban: string;
  amountEUR: number;
  reference: string;
}

function cleanIban(iban: string): string {
  return iban.replace(/\s+/g, '').toUpperCase();
}

function cleanReference(reference: string): string {
  return reference.replace(/\s+/g, '').slice(0, 35);
}

export function amountToEpc(amountEUR: number): string {
  return 'EUR' + amountEUR.toFixed(2);
}

export function buildEpcPayload(data: EpcData): string {
  return [
    'BCD',
    '002',
    '1',
    'SCT',
    data.bic.replace(/\s+/g, '').toUpperCase(),
    data.accountHolder,
    cleanIban(data.iban),
    amountToEpc(data.amountEUR),
    '',
    '',
    cleanReference(data.reference),
    '',
  ].join('\n');
}

export function paymentReference(invoiceNumber: string): string {
  return `RG ${invoiceNumber}`;
}
