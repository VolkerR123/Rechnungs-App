import type { Invoice, SenderSettings, TextBlocks } from '../types';
import { INVOICE_SHEET_CSS, invoiceSheetHtml } from './renderInvoice';
import { escapeHtml } from './format';

export function buildStandaloneHtml(
  settings: SenderSettings,
  textBlocks: TextBlocks,
  invoice: Invoice,
  qrDataUrl: string,
): string {
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rechnung ${escapeHtml(invoice.number)}</title>
<style>
${INVOICE_SHEET_CSS}
  body { margin:0; background:#e2e8f0; }
  @page { size:A4; margin:14mm; }
  @media print {
    body { background:#fff; }
    .sheet { padding:0; }
  }
</style>
</head>
<body>
${invoiceSheetHtml(settings, textBlocks, invoice, qrDataUrl)}
</body>
</html>
`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
