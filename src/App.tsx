import { useCallback, useMemo, useState } from 'react';
import type { AppState, ArchiveEntry, Invoice } from './types';
import { DEFAULT_RECIPIENT, defaultState } from './types';
import { loadState, saveState, exportBackup, importBackup } from './lib/storage';
import { dayKeyForISO, nextInvoiceNumber, counterForDay, bumpCounter, parseInvoiceNumber } from './lib/invoiceNumber';
import { todayISO, newId } from './lib/format';
import Settings from './components/Settings';
import Recipients from './components/Recipients';
import Editor from './components/Editor';
import Archive from './components/Archive';

type Tab = 'editor' | 'recipients' | 'archive' | 'settings';

export function emptyDraft(state: AppState): Invoice {
  const today = todayISO();
  const key = dayKeyForISO(today);
  return {
    id: newId(),
    number: nextInvoiceNumber(key, counterForDay(state.counters, key)),
    invoiceDate: today,
    deliveryDate: '',
    recipient: { id: '', name: '', attention: '', street: '', zipCity: '', country: 'Deutschland' },
    salutation: state.textBlocks.salutations[0] ?? '',
    intro: '',
    greeting: state.textBlocks.greetings[0] ?? '',
    closingSentence: state.textBlocks.closingSentence,
    footerNote: '',
    items: [],
    smallBusiness: false,
  };
}

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    try {
      const loaded = loadState(localStorage);
      if (loaded.recipients.length === 0 && loaded.archive.length === 0 && !loaded.settings.name) {
        return { ...loaded, recipients: [{ id: newId(), ...DEFAULT_RECIPIENT }] };
      }
      return loaded;
    } catch {
      return defaultState();
    }
  });
  const [tab, setTab] = useState<Tab>('editor');
  const [draft, setDraft] = useState<Invoice>(() => emptyDraft(state));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);

  const showToast = useCallback((msg: string, err = false) => {
    setToast({ msg, err });
    setTimeout(() => setToast((t) => (t?.msg === msg ? null : t)), 2600);
  }, []);

  const update = useCallback((fn: (s: AppState) => AppState) => {
    setState((prev) => {
      const next = fn(prev);
      try {
        saveState(localStorage, next);
      } catch {
        showToast('Speichern fehlgeschlagen (Speicher voll?)', true);
      }
      return next;
    });
  }, [showToast]);

  const saveDraft = useCallback(() => {
    if (!draft.number.trim() || !draft.recipient.name.trim() || draft.items.length === 0) {
      showToast('Rechnungsnummer, Empfänger und mindestens eine Position erforderlich.', true);
      return;
    }
    const parsed = parseInvoiceNumber(draft.number.trim());
    update((s) => {
      const counters = parsed ? bumpCounter(s.counters, parsed.dayKey, parsed.counter) : s.counters;
      const entry: ArchiveEntry = { invoice: { ...draft, id: editingId ?? draft.id }, savedAt: new Date().toISOString() };
      const exists = s.archive.findIndex((a) => a.invoice.id === entry.invoice.id);
      const archive = exists >= 0 ? s.archive.map((a, i) => (i === exists ? entry : a)) : [...s.archive, entry];
      return { ...s, archive, counters };
    });
    showToast(`Rechnung ${draft.number} gespeichert.`);
    setEditingId(null);
    setDraft(emptyDraft(state));
  }, [draft, editingId, state, update, showToast]);

  const editEntry = useCallback((entry: ArchiveEntry) => {
    setDraft({ ...entry.invoice, items: entry.invoice.items.map((it) => ({ ...it })) });
    setEditingId(entry.invoice.id);
    setTab('editor');
    showToast(`Rechnung ${entry.invoice.number} wird bearbeitet.`);
  }, [showToast]);

  const templateFromEntry = useCallback((entry: ArchiveEntry) => {
    setDraft(() => {
      const fresh = emptyDraft(state);
      return { ...fresh, ...entry.invoice, id: newId(), number: fresh.number, invoiceDate: fresh.invoiceDate, deliveryDate: fresh.deliveryDate };
    });
    setEditingId(null);
    setTab('editor');
    showToast('Als Vorlage übernommen – neue Rechnungsnummer vergeben.');
  }, [state, showToast]);

  const deleteEntry = useCallback((entry: ArchiveEntry) => {
    if (!confirm(`Rechnung ${entry.invoice.number} wirklich löschen?`)) return;
    update((s) => ({ ...s, archive: s.archive.filter((a) => a.invoice.id !== entry.invoice.id) }));
    showToast(`Rechnung ${entry.invoice.number} gelöscht.`);
  }, [update, showToast]);

  const newDraft = useCallback(() => {
    setDraft(emptyDraft(state));
    setEditingId(null);
  }, [state]);

  const handleExportBackup = useCallback(() => {
    const blob = new Blob([exportBackup(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rechnungs-app-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exportiert.');
  }, [state, showToast]);

  const handleImportBackup = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = importBackup(String(reader.result));
        update(() => imported);
        setDraft(emptyDraft(imported));
        showToast('Backup importiert.');
      } catch (e) {
        showToast('Backup ungültig: ' + (e as Error).message, true);
      }
    };
    reader.readAsText(file);
  }, [update, showToast]);

  const badge = useMemo(() => {
    const n = state.archive.length;
    return n ? `${n} ${n === 1 ? 'Rechnung' : 'Rechnungen'} gespeichert` : '';
  }, [state.archive.length]);

  return (
    <>
      <header>
        <h1>🧾 Rechnungs-App</h1>
        <nav>
          <button className={tab === 'editor' ? 'active' : ''} onClick={() => setTab('editor')}>Rechnung</button>
          <button className={tab === 'recipients' ? 'active' : ''} onClick={() => setTab('recipients')}>Empfänger</button>
          <button className={tab === 'archive' ? 'active' : ''} onClick={() => setTab('archive')}>Archiv</button>
          <button className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}>Einstellungen</button>
        </nav>
        <span className="badge">{badge}</span>
      </header>
      <main>
        {tab === 'editor' && (
          <Editor
            state={state}
            draft={draft}
            setDraft={setDraft}
            onSave={saveDraft}
            onNew={newDraft}
          />
        )}
        {tab === 'recipients' && (
          <Recipients state={state} update={update} showToast={showToast} />
        )}
        {tab === 'archive' && (
          <Archive
            state={state}
            onEdit={editEntry}
            onTemplate={templateFromEntry}
            onDelete={deleteEntry}
          />
        )}
        {tab === 'settings' && (
          <Settings
            state={state}
            update={update}
            showToast={showToast}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}
      </main>
      <div id="toast" className={toast ? 'show' + (toast.err ? ' err' : '') : ''}>{toast?.msg}</div>
    </>
  );
}
