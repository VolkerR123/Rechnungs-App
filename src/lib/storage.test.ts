import { describe, expect, it } from 'vitest';
import { exportBackup, importBackup, loadState, saveState, STORAGE_KEY, QUARANTINE_PREFIX, type StorageLike } from './storage';
import { defaultState } from '../types';

function mockStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v; },
    removeItem: (k) => { delete data[k]; },
  };
}

describe('storage', () => {
  it('lädt leeren Stand als Default', () => {
    const s = loadState(mockStorage());
    expect(s.version).toBe(1);
    expect(s.archive).toEqual([]);
  });

  it('save/load roundtrip', () => {
    const storage = mockStorage();
    const state = { ...defaultState(), settings: { ...defaultState().settings, name: 'Saskia Kirstätter' } };
    saveState(storage, state);
    const loaded = loadState(storage);
    expect(loaded.settings.name).toBe('Saskia Kirstätter');
    expect(JSON.parse(storage.data[STORAGE_KEY]).version).toBe(1);
  });

  it('defekter Datenstand wird quarantäniert, nicht überschrieben', () => {
    const storage = mockStorage({ [STORAGE_KEY]: '{kaputt' });
    expect(() => loadState(storage)).toThrow(/quarantäniert/i);
    expect(storage.data[STORAGE_KEY]).toBeUndefined();
    const quarantineKeys = Object.keys(storage.data).filter((k) => k.startsWith(QUARANTINE_PREFIX));
    expect(quarantineKeys).toHaveLength(1);
    expect(storage.data[quarantineKeys[0]]).toBe('{kaputt');
  });

  it('ungültige Struktur wird abgelehnt', () => {
    const storage = mockStorage({ [STORAGE_KEY]: JSON.stringify({ version: 1, foo: 1 }) });
    expect(() => loadState(storage)).toThrow();
  });

  it('Backup export/import roundtrip', () => {
    const state = { ...defaultState(), settings: { ...defaultState().settings, iban: 'DE89370400440532013000' } };
    const backup = exportBackup(state);
    const imported = importBackup(backup);
    expect(imported.settings.iban).toBe('DE89370400440532013000');
  });

  it('Backup-Import lehnt ungültiges JSON ab', () => {
    expect(() => importBackup('kein json')).toThrow();
    expect(() => importBackup('{"version":1}')).toThrow();
  });
});
