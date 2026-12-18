import { useMemo } from 'react';
import type { Invoice, SenderSettings, TextBlocks } from '../types';
import { INVOICE_SHEET_CSS, invoiceSheetHtml } from '../lib/renderInvoice';
import { computeInvoiceTotals } from '../lib/invoice';
import { buildEpcPayload, paymentReference } from '../lib/epc';
import { renderQrToDataUrl } from '../lib/qr';

interface Props {
  settings: SenderSettings;
  textBlocks: TextBlocks;
  invoice: Invoice;
}

export default function Preview({ settings, textBlocks, invoice }: Props) {
  const html = useMemo(() => {
    let qrDataUrl = '';
    try {
      const totals = computeInvoiceTotals(invoice);
      const payload = buildEpcPayload({
        bic: settings.bic,
        accountHolder: settings.name,
        iban: settings.iban,
        amountEUR: totals.grossTotal,
        reference: paymentReference(invoice.number),
      });
      qrDataUrl = renderQrToDataUrl(payload);
    } catch {
      qrDataUrl = '';
    }
    return invoiceSheetHtml(settings, textBlocks, invoice, qrDataUrl);
  }, [settings, textBlocks, invoice]);

  return (
    <>
      <style>{INVOICE_SHEET_CSS}</style>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
