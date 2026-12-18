import { defaultState, type AppState } from '../types';

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'rechnungs-app-state';
export const QUARANTINE_PREFIX = 'rechnungs-app-quarantine-';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function isValidState(value: unknown): value is AppState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.version === 'number' &&
    typeof v.settings === 'object' && v.settings !== null &&
    typeof v.textBlocks === 'object' && v.textBlocks !== null &&
    Array.isArray(v.recipients) &&
    Array.isArray(v.archive) &&
    typeof v.counters === 'object' && v.counters !== null
  );
}

export function migrateState(raw: unknown): AppState {
  if (!isValidState(raw)) throw new Error('Ungültiger Datenstand');
  if (raw.version > SCHEMA_VERSION) throw new Error(`Unbekannte Schema-Version ${raw.version}`);
  if (raw.version === SCHEMA_VERSION) return raw;
  return raw;
}

export function loadState(storage: StorageLike): AppState {
  const rawText = storage.getItem(STORAGE_KEY);
  if (rawText === null) return defaultState();
  try {
    const parsed = JSON.parse(rawText);
    return migrateState(parsed);
  } catch (err) {
    storage.setItem(QUARANTINE_PREFIX + new Date().toISOString().replace(/[:.]/g, '-'), rawText);
    storage.removeItem(STORAGE_KEY);
    throw new Error(`Defekter Datenstand wurde quarantäniert (${(err as Error).message})`);
  }
}

export function saveState(storage: StorageLike, state: AppState): void {
  storage.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: SCHEMA_VERSION }));
}

export function exportBackup(state: AppState): string {
  return JSON.stringify(
    { app: 'rechnungs-app', version: SCHEMA_VERSION, exportedAt: new Date().toISOString(), state },
    null,
    2,
  );
}

export function importBackup(json: string): AppState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('Backup ist kein gültiges JSON.');
  }
  const envelope = parsed as { state?: unknown; version?: number };
  const inner = envelope && typeof envelope === 'object' && 'state' in envelope ? envelope.state : parsed;
  return migrateState(inner);
}
