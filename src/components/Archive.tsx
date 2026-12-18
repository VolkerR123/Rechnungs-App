import type { AppState, ArchiveEntry } from '../types';
import { computeInvoiceTotals } from '../lib/invoice';
import { formatDateDE, formatEUR } from '../lib/format';
import { buildStandaloneHtml, downloadTextFile } from '../lib/exportHtml';
import { buildEpcPayload, paymentReference } from '../lib/epc';
import { renderQrToDataUrl } from '../lib/qr';

interface Props {
  state: AppState;
  onEdit: (entry: ArchiveEntry) => void;
  onTemplate: (entry: ArchiveEntry) => void;
  onDelete: (entry: ArchiveEntry) => void;
}

export default function Archive({ state, onEdit, onTemplate, onDelete }: Props) {
  const exportHtml = (entry: ArchiveEntry) => {
    const totals = computeInvoiceTotals(entry.invoice);
    const payload = buildEpcPayload({
      bic: state.settings.bic,
      accountHolder: state.settings.name,
      iban: state.settings.iban,
      amountEUR: totals.grossTotal,
      reference: paymentReference(entry.invoice.number),
    });
    const qr = renderQrToDataUrl(payload);
    const html = buildStandaloneHtml(state.settings, state.textBlocks, entry.invoice, qr);
    downloadTextFile(`Rechnung-${entry.invoice.number.replace(/\//g, '-')}.html`, html, 'text/html');
  };

  const entries = [...state.archive].sort((a, b) => b.savedAt.localeCompare(a.savedAt));

  return (
    <div className="card">
      <h2>Archiv</h2>
      <table className="list">
        <thead>
          <tr><th>Nr.</th><th>Empfänger</th><th>Datum</th><th>Brutto</th><th>Aktionen</th></tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.invoice.id}>
              <td>{entry.invoice.number}</td>
              <td>{entry.invoice.recipient.name}</td>
              <td>{formatDateDE(entry.invoice.invoiceDate)}</td>
              <td>{formatEUR(computeInvoiceTotals(entry.invoice).grossTotal)}</td>
              <td>
                <button className="btn secondary small" onClick={() => onEdit(entry)}>Bearbeiten</button>{' '}
                <button className="btn secondary small" onClick={() => onTemplate(entry)}>Als Vorlage</button>{' '}
                <button className="btn secondary small" onClick={() => exportHtml(entry)}>HTML</button>{' '}
                <button className="btn danger small" onClick={() => onDelete(entry)}>Löschen</button>
              </td>
            </tr>
          ))}
          {entries.length === 0 && (
            <tr><td colSpan={5} className="hint">Noch keine Rechnungen gespeichert.</td></tr>
          )}
        </tbody>
      </table>
      <p className="hint" style={{ marginTop: 12 }}>
        Hinweis: Bewahre erstellte Rechnungen zusätzlich als PDF-Export auf (Druck → „Als PDF speichern“)
        – gesetzliche Aufbewahrungspflicht 10 Jahre (§ 147 AO).
      </p>
    </div>
  );
}
