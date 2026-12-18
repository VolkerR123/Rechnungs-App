import type { AppState } from '../types';

interface Props {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  showToast: (msg: string, err?: boolean) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

const FIELDS: { key: keyof AppState['settings']; label: string; type?: string }[] = [
  { key: 'name', label: 'Name' },
  { key: 'street', label: 'Straße + Nr.' },
  { key: 'zipCity', label: 'PLZ Ort' },
  { key: 'country', label: 'Land' },
  { key: 'phone', label: 'Telefon' },
  { key: 'email', label: 'E-Mail', type: 'email' },
  { key: 'vatId', label: 'USt-IdNr.' },
  { key: 'taxNumber', label: 'Steuer-Nr.' },
  { key: 'bankName', label: 'Bankname' },
  { key: 'iban', label: 'IBAN' },
  { key: 'bic', label: 'BIC' },
];

export default function Settings({ state, update, onExportBackup, onImportBackup }: Props) {
  const s = state.settings;
  const set = (key: keyof AppState['settings'], value: string) =>
    update((st) => ({ ...st, settings: { ...st.settings, [key]: value } }));

  const tb = state.textBlocks;
  const setBlocks = (fn: (b: AppState['textBlocks']) => AppState['textBlocks']) =>
    update((st) => ({ ...st, textBlocks: fn(st.textBlocks) }));

  return (
    <>
      <div className="card">
        <h2>Absender</h2>
        <div className="grid2">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <label>{f.label}</label>
              <input
                type={f.type ?? 'text'}
                value={s[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Textbausteine</h2>
        <div className="grid2">
          <div>
            <label>Anreden (eine pro Zeile, %NAME% = Empfängername)</label>
            <textarea
              rows={4}
              value={tb.salutations.join('\n')}
              onChange={(e) => setBlocks((b) => ({ ...b, salutations: e.target.value.split('\n').map((l) => l.trimEnd()).filter((l) => l.length > 0) }))}
            />
          </div>
          <div>
            <label>Grußformeln (eine pro Zeile)</label>
            <textarea
              rows={4}
              value={tb.greetings.join('\n')}
              onChange={(e) => setBlocks((b) => ({ ...b, greetings: e.target.value.split('\n').map((l) => l.trimEnd()).filter((l) => l.length > 0) }))}
            />
          </div>
          <div>
            <label>Schlusssatz</label>
            <input
              value={tb.closingSentence}
              onChange={(e) => setBlocks((b) => ({ ...b, closingSentence: e.target.value }))}
            />
          </div>
          <div>
            <label>Fußzeile ({'{NAME}'} = Absendername)</label>
            <input
              value={tb.footer}
              onChange={(e) => setBlocks((b) => ({ ...b, footer: e.target.value }))}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Backup (alle Daten als JSON)</h2>
        <p className="hint">
          Exportiert Stammdaten, Empfänger, Textbausteine und das Rechnungsarchiv als JSON-Datei.
          Import ersetzt den aktuellen Datenstand – defekte Dateien werden abgelehnt, nicht überschrieben.
        </p>
        <div id="toolbar" style={{ marginTop: 12 }}>
          <button className="btn secondary" onClick={onExportBackup}>⬇ Backup exportieren</button>
          <label className="btn secondary" style={{ margin: 0, cursor: 'pointer' }}>
            ⬆ Backup importieren
            <input
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportBackup(f);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>
    </>
  );
}
