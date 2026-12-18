export interface SenderSettings {
  name: string;
  street: string;
  zipCity: string;
  country: string;
  phone: string;
  email: string;
  vatId: string;
  taxNumber: string;
  bankName: string;
  iban: string;
  bic: string;
}

export interface Recipient {
  id: string;
  name: string;
  attention: string;
  street: string;
  zipCity: string;
  country: string;
}

export interface InvoiceItem {
  pos: number;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  taxRate: number;
}

export interface TextBlocks {
  salutations: string[];
  greetings: string[];
  closingSentence: string;
  footer: string;
}

export interface Invoice {
  id: string;
  number: string;
  invoiceDate: string;
  deliveryDate: string;
  recipient: Recipient;
  salutation: string;
  intro: string;
  greeting: string;
  closingSentence: string;
  footerNote: string;
  items: InvoiceItem[];
  smallBusiness: boolean;
}

export interface ArchiveEntry {
  invoice: Invoice;
  savedAt: string;
}

export interface AppState {
  version: number;
  settings: SenderSettings;
  textBlocks: TextBlocks;
  recipients: Recipient[];
  archive: ArchiveEntry[];
  counters: Record<string, number>;
}

export const TAX_RATES = [19, 7] as const;

export const DEFAULT_TEXT_BLOCKS: TextBlocks = {
  salutations: ['Liebe/r %NAME%,', 'Hallo %NAME%,', 'Guten Tag,'],
  greetings: ['Viele Grüße', 'Herzliche Grüße', 'Beste Grüße'],
  closingSentence: 'Vielen Dank für das Vertrauen und die angenehme Zusammenarbeit.',
  footer: 'Inhaber {NAME}',
};

export const DEFAULT_RECIPIENT: Omit<Recipient, 'id'> = {
  name: 'Car à Vin',
  attention: 'z.Hd. Saskia Kirstätter',
  street: 'Grete-Schmitz-Straße 66',
  zipCity: '47829 Krefeld',
  country: 'Deutschland',
};

export const PAYMENT_TARGET_DAYS = 14;

export function defaultSettings(): SenderSettings {
  return {
    name: '',
    street: '',
    zipCity: '',
    country: 'Deutschland',
    phone: '',
    email: '',
    vatId: '',
    taxNumber: '',
    bankName: '',
    iban: '',
    bic: '',
  };
}

export function defaultState(): AppState {
  return {
    version: 1,
    settings: defaultSettings(),
    textBlocks: { ...DEFAULT_TEXT_BLOCKS, salutations: [...DEFAULT_TEXT_BLOCKS.salutations], greetings: [...DEFAULT_TEXT_BLOCKS.greetings] },
    recipients: [],
    archive: [],
    counters: {},
  };
}
