import { useState } from 'react';
import type { AppState, Recipient } from '../types';
import { newId } from '../lib/format';

interface Props {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  showToast: (msg: string, err?: boolean) => void;
}

const empty: Omit<Recipient, 'id'> = { name: '', attention: '', street: '', zipCity: '', country: 'Deutschland' };

export default function Recipients({ state, update, showToast }: Props) {
  const [form, setForm] = useState<Omit<Recipient, 'id'> | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  const startNew = () => { setForm({ ...empty }); setEditId(null); };
  const startEdit = (r: Recipient) => {
    const { id, ...rest } = r;
    setForm(rest);
    setEditId(id);
  };
  const save = () => {
    if (!form || !form.name.trim()) {
      showToast('Name des Empfängers erforderlich.', true);
      return;
    }
    update((s) => ({
      ...s,
      recipients: editId
        ? s.recipients.map((r) => (r.id === editId ? { id: editId, ...form } : r))
        : [...s.recipients, { id: newId(), ...form }],
    }));
    showToast(editId ? 'Empfänger aktualisiert.' : 'Empfänger gespeichert.');
    setForm(null);
    setEditId(null);
  };
  const remove = (r: Recipient) => {
    if (!confirm(`Empfänger „${r.name}“ löschen?`)) return;
    update((s) => ({ ...s, recipients: s.recipients.filter((x) => x.id !== r.id) }));
    showToast('Empfänger gelöscht.');
  };

  return (
    <>
      <div className="card">
        <h2>Empfänger</h2>
        <table className="list">
          <thead>
            <tr><th>Name</th><th>Adresse</th><th>Land</th><th>Aktionen</th></tr>
          </thead>
          <tbody>
            {state.recipients.map((r) => (
              <tr key={r.id}>
                <td>{r.name}{r.attention ? <><br /><span className="hint">{r.attention}</span></> : null}</td>
                <td>{r.street}<br />{r.zipCity}</td>
                <td>{r.country}</td>
                <td>
                  <button className="btn secondary small" onClick={() => startEdit(r)}>Bearbeiten</button>{' '}
                  <button className="btn danger small" onClick={() => remove(r)}>Löschen</button>
                </td>
              </tr>
            ))}
            {state.recipients.length === 0 && (
              <tr><td colSpan={4} className="hint">Noch keine Empfänger gespeichert.</td></tr>
            )}
          </tbody>
        </table>
        <div style={{ marginTop: 14 }}>
          <button className="btn secondary small" onClick={startNew}>+ Empfänger hinzufügen</button>
        </div>
      </div>

      {form && (
        <div className="card">
          <h2>{editId ? 'Empfänger bearbeiten' : 'Neuer Empfänger'}</h2>
          <div className="grid2">
            <div><label>Name</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label>z.Hd. (optional)</label><input value={form.attention} onChange={(e) => setForm({ ...form, attention: e.target.value })} /></div>
            <div><label>Straße + Nr.</label><input value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} /></div>
            <div><label>PLZ Ort</label><input value={form.zipCity} onChange={(e) => setForm({ ...form, zipCity: e.target.value })} /></div>
            <div><label>Land</label><input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
          </div>
          <div id="toolbar" style={{ marginTop: 14 }}>
            <button className="btn" onClick={save}>💾 Speichern</button>
            <button className="btn secondary" onClick={() => { setForm(null); setEditId(null); }}>Abbrechen</button>
          </div>
        </div>
      )}
    </>
  );
}
