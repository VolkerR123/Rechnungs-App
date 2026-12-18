import type { AppState, Invoice, InvoiceItem, Recipient } from '../types';
import { TAX_RATES } from '../types';
import { parseGermanDecimal } from '../lib/format';
import Preview from './Preview';

interface Props {
  state: AppState;
  draft: Invoice;
  setDraft: (d: Invoice | ((d: Invoice) => Invoice)) => void;
  onSave: () => void;
  onNew: () => void;
}

const UNITS = ['Stück', 'Stunde', 'Tag', 'Liter', 'Pauschal'];

export default function Editor({ state, draft, setDraft, onSave, onNew }: Props) {
  const set = (fn: (d: Invoice) => Invoice) => setDraft(fn);

  const setItem = (index: number, fn: (it: InvoiceItem) => InvoiceItem) =>
    set((d) => ({ ...d, items: d.items.map((it, i) => (i === index ? fn(it) : it)) }));

  const addItem = () =>
    set((d) => ({
      ...d,
      items: [...d.items, { pos: d.items.length + 1, description: '', quantity: 1, unit: 'Stück', unitPrice: 0, taxRate: 19 }],
    }));

  const removeItem = (index: number) =>
    set((d) => ({ ...d, items: d.items.filter((_, i) => i !== index).map((it, i) => ({ ...it, pos: i + 1 })) }));

  const applyRecipient = (id: string) => {
    const r = state.recipients.find((x) => x.id === id);
    if (!r) return;
    const { id: _id, ...rest } = r;
    set((d) => ({ ...d, recipient: { ...rest, id: r.id } as Recipient }));
  };

  return (
    <div className="invoice-layout">
      <div className="form-col">
        <div className="card">
          <h2>Rechnungsdaten</h2>
          <div className="grid2">
            <div>
              <label>Empfänger (aus Liste)</label>
              <select value={draft.recipient.id} onChange={(e) => applyRecipient(e.target.value)}>
                <option value="">— freie Eingabe —</option>
                {state.recipients.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div><label>Rechnungsnummer</label><input value={draft.number} onChange={(e) => set((d) => ({ ...d, number: e.target.value }))} /></div>
            <div><label>Empfängername</label><input value={draft.recipient.name} onChange={(e) => set((d) => ({ ...d, recipient: { ...d.recipient, name: e.target.value } }))} /></div>
            <div><label>z.Hd. (optional)</label><input value={draft.recipient.attention} onChange={(e) => set((d) => ({ ...d, recipient: { ...d.recipient, attention: e.target.value } }))} /></div>
            <div><label>Straße + Nr.</label><input value={draft.recipient.street} onChange={(e) => set((d) => ({ ...d, recipient: { ...d.recipient, street: e.target.value } }))} /></div>
            <div><label>PLZ Ort</label><input value={draft.recipient.zipCity} onChange={(e) => set((d) => ({ ...d, recipient: { ...d.recipient, zipCity: e.target.value } }))} /></div>
            <div><label>Land</label><input value={draft.recipient.country} onChange={(e) => set((d) => ({ ...d, recipient: { ...d.recipient, country: e.target.value } }))} /></div>
            <div><label>Rechnungsdatum</label><input type="date" value={draft.invoiceDate} onChange={(e) => set((d) => ({ ...d, invoiceDate: e.target.value }))} /></div>
            <div>
              <label>Lieferdatum (leer = Rechnungsdatum)</label>
              <input type="date" value={draft.deliveryDate} onChange={(e) => set((d) => ({ ...d, deliveryDate: e.target.value }))} />
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Text</h2>
          <div className="grid2">
            <div>
              <label>Anrede (Baustein oder frei, %NAME%)</label>
              <select value={draft.salutation} onChange={(e) => set((d) => ({ ...d, salutation: e.target.value }))}>
                {state.textBlocks.salutations.map((s, i) => <option key={i} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label>Grußformel</label>
              <select value={draft.greeting} onChange={(e) => set((d) => ({ ...d, greeting: e.target.value }))}>
                {state.textBlocks.greetings.map((g, i) => <option key={i} value={g}>{g}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label>Einleitungssatz (optional)</label>
              <textarea rows={2} value={draft.intro} onChange={(e) => set((d) => ({ ...d, intro: e.target.value }))} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label>Schlusssatz</label>
              <input value={draft.closingSentence} onChange={(e) => set((d) => ({ ...d, closingSentence: e.target.value }))} />
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Positionen</h2>
          {draft.items.map((it, i) => (
            <div className="item-row" key={i}>
              <div>
                <label>Beschreibung</label>
                <input value={it.description} onChange={(e) => setItem(i, (x) => ({ ...x, description: e.target.value }))} />
              </div>
              <div>
                <label>Menge</label>
                <input
                  value={String(it.quantity)}
                  onChange={(e) => setItem(i, (x) => ({ ...x, quantity: parseGermanDecimal(e.target.value) }))}
                />
              </div>
              <div>
                <label>Einheit</label>
                <select value={it.unit} onChange={(e) => setItem(i, (x) => ({ ...x, unit: e.target.value }))}>
                  {UNITS.map((u) => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label>Einzelpreis (€)</label>
                <input
                  value={String(it.unitPrice)}
                  onChange={(e) => setItem(i, (x) => ({ ...x, unitPrice: parseGermanDecimal(e.target.value) }))}
                />
              </div>
              <div>
                <label>USt.</label>
                <select value={String(it.taxRate)} onChange={(e) => setItem(i, (x) => ({ ...x, taxRate: Number(e.target.value) }))}>
                  {TAX_RATES.map((r) => <option key={r} value={r}>{r} %</option>)}
                </select>
              </div>
              <button className="rowbtn" title="Position entfernen" onClick={() => removeItem(i)}>✕</button>
            </div>
          ))}
          <button className="btn secondary small" onClick={addItem}>+ Position hinzufügen</button>
        </div>

        <div className="card" id="toolbar">
          <button className="btn" onClick={onSave}>💾 Rechnung speichern</button>
          <button className="btn secondary" onClick={onNew}>Neu</button>
          <button className="btn secondary" onClick={() => window.print()}>🖨 Als PDF drucken</button>
        </div>
      </div>

      <div className="preview-col no-print">
        <div className="card">
          <h2>Vorschau</h2>
          <div className="preview-scroll">
            <Preview settings={state.settings} textBlocks={state.textBlocks} invoice={draft} />
          </div>
        </div>
      </div>
    </div>
  );
}
