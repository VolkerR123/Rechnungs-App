import type { Invoice, SenderSettings, TextBlocks } from '../types';
import { computeInvoiceTotals, SMALL_BUSINESS_HINT } from './invoice';
import { buildEpcPayload, paymentReference } from './epc';
import { escapeHtml, formatDateDE, formatEUR, formatNumberDE } from './format';

export function renderSalutation(template: string, recipientName: string): string {
  return template.replaceAll('%NAME%', recipientName);
}

export function renderFooter(template: string, senderName: string): string {
  return template.replaceAll('{NAME}', senderName);
}

export function invoiceSheetHtml(
  settings: SenderSettings,
  textBlocks: TextBlocks,
  invoice: Invoice,
  qrDataUrl: string,
): string {
  const totals = computeInvoiceTotals(invoice);
  const delivery = invoice.deliveryDate || invoice.invoiceDate;
  const reference = paymentReference(invoice.number);

  const rows = invoice.items
    .map(
      (it) => `      <tr>
        <td>${it.pos}</td>
        <td>${escapeHtml(it.description)}</td>
        <td class="num">${formatNumberDE(it.quantity)} ${escapeHtml(it.unit)}</td>
        <td class="num">${formatEUR(it.unitPrice)}</td>
        <td class="num">${formatEUR(it.quantity * it.unitPrice)}</td>
      </tr>`,
    )
    .join('\n');

  const totalRows = totals.groups
    .map(
      (g) => `        <div class="row"><span>Umsatzsteuer ${g.rate}&nbsp;%</span><span>${formatEUR(g.tax)}</span></div>`,
    )
    .join('\n');

  const smallBusinessRow = totals.smallBusiness
    ? `        <div class="row hint">${escapeHtml(SMALL_BUSINESS_HINT)}</div>\n`
    : '';

  const epc = buildEpcPayload({
    bic: settings.bic,
    accountHolder: settings.name,
    iban: settings.iban,
    amountEUR: totals.grossTotal,
    reference,
  });

  return `
  <div class="sheet">
    <div class="head">
      <div class="sender">
        <b>${escapeHtml(settings.name)}</b><br>
        ${escapeHtml(settings.street)}<br>
        ${escapeHtml(settings.zipCity)}<br>
        ${escapeHtml(settings.country)}<br>
        ${settings.phone ? escapeHtml(settings.phone) + '<br>' : ''}
        ${settings.email ? escapeHtml(settings.email) + '<br>' : ''}
      </div>
      <div class="meta">
        <h1>Rechnung Nr. ${escapeHtml(invoice.number)}</h1>
        <div><span>Rechnungsdatum:</span> ${formatDateDE(invoice.invoiceDate)}</div>
        <div><span>Lieferdatum:</span> ${formatDateDE(delivery)}</div>
      </div>
    </div>
    <div class="recipient">
      ${escapeHtml(invoice.recipient.name)}${invoice.recipient.attention ? '<br>' + escapeHtml(invoice.recipient.attention) : ''}<br>
      ${escapeHtml(invoice.recipient.street)}<br>
      ${escapeHtml(invoice.recipient.zipCity)}<br>
      ${escapeHtml(invoice.recipient.country)}
    </div>
    <p class="salutation">${escapeHtml(renderSalutation(invoice.salutation || textBlocks.salutations[0] || '', invoice.recipient.name))}</p>
    ${invoice.intro ? `<p>${escapeHtml(invoice.intro)}</p>` : ''}
    <table>
      <thead>
        <tr><th>Pos.</th><th>Beschreibung</th><th class="num">Menge</th><th class="num">Einzelpreis</th><th class="num">Gesamtpreis</th></tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
    <div class="totals">
      <div class="row"><span>Gesamtbetrag netto</span><span>${formatEUR(totals.netTotal)}</span></div>
${totalRows}
${smallBusinessRow}      <div class="row grand"><span>Gesamtbetrag brutto</span><span>${formatEUR(totals.grossTotal)}</span></div>
    </div>
    <p>${escapeHtml(invoice.closingSentence || textBlocks.closingSentence)}</p>
    <p class="greeting">${escapeHtml(invoice.greeting || textBlocks.greetings[0] || '')}<br>${escapeHtml(settings.name)}</p>
    <div class="payment">
      <div class="paytext">
        <b>Zahlungshinweis</b><br>
        Bitte überweisen Sie den Rechnungsbetrag innerhalb von 14 Tagen auf folgendes Konto:<br>
        ${escapeHtml(settings.bankName)}<br>
        IBAN: ${escapeHtml(settings.iban)} &nbsp; BIC: ${escapeHtml(settings.bic)}<br>
        Verwendungszweck: ${escapeHtml(reference)}
      </div>
      <div class="qr">
        <img src="${qrDataUrl}" alt="GiroCode" width="132" height="132">
        <span>GiroCode</span>
      </div>
    </div>
    <div class="footerline">
      ${escapeHtml(renderFooter(textBlocks.footer, settings.name))}
      ${settings.vatId ? ' &nbsp;·&nbsp; USt-IdNr.: ' + escapeHtml(settings.vatId) : ''}
      ${settings.taxNumber ? ' &nbsp;·&nbsp; Steuer-Nr.: ' + escapeHtml(settings.taxNumber) : ''}
    </div>
    <div class="epc-debug">${escapeHtml(epc)}</div>
  </div>`;
}

export const INVOICE_SHEET_CSS = `
  .sheet { background:#fff; color:#0f172a; padding:32px; font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; font-size:14px; line-height:1.5; }
  .sheet .head { display:flex; justify-content:space-between; align-items:flex-start; gap:24px; padding-bottom:16px; border-bottom:2px solid #0f172a; margin-bottom:20px; }
  .sheet .sender { font-size:13px; }
  .sheet .meta { text-align:right; }
  .sheet .meta h1 { font-size:20px; margin:0 0 8px; }
  .sheet .meta div { font-size:13px; }
  .sheet .meta span { display:inline-block; min-width:130px; text-align:left; color:#475569; }
  .sheet .recipient { margin-left:auto; width:fit-content; text-align:left; font-size:14px; margin-bottom:20px; }
  .sheet .salutation { margin:0 0 8px; }
  .sheet table { width:100%; border-collapse:collapse; margin:16px 0; }
  .sheet th, .sheet td { text-align:left; padding:8px 10px; border-bottom:1px solid #e2e8f0; }
  .sheet th { font-size:11px; text-transform:uppercase; letter-spacing:.05em; color:#64748b; border-bottom:2px solid #e2e8f0; }
  .sheet td.num, .sheet th.num { text-align:right; white-space:nowrap; }
  .sheet .totals { margin-left:auto; width:280px; margin-top:8px; }
  .sheet .totals .row { display:flex; justify-content:space-between; padding:4px 0; }
  .sheet .totals .row.grand { font-weight:700; font-size:16px; border-top:2px solid #0f172a; margin-top:6px; padding-top:8px; }
  .sheet .totals .row.hint { font-size:12px; color:#475569; }
  .sheet .greeting { margin-top:18px; }
  .sheet .payment { display:flex; gap:20px; align-items:center; margin-top:24px; padding-top:16px; border-top:1px dashed #cbd5e1; }
  .sheet .paytext { font-size:13px; flex:1; }
  .sheet .qr { text-align:center; font-size:11px; color:#64748b; }
  .sheet .qr img { display:block; border:1px solid #e2e8f0; }
  .sheet .footerline { margin-top:28px; padding-top:10px; border-top:1px solid #e2e8f0; font-size:12px; color:#64748b; text-align:center; }
  .sheet .epc-debug { display:none; }
`;
