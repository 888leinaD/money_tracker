import Constants from 'expo-constants';
import Storage from 'expo-sqlite/kv-store';

import { syncLoanReminders } from '@/lib/loan-reminders';
import { useSettings } from '@/lib/settings';
import { syncWorkReminders } from '@/lib/work-reminders';

import { sqlite } from './client';

/**
 * A full backup: every row of every table, plus the settings, as one JSON file.
 * Receipt photos stay in the phone's gallery and are not included.
 */
export type Backup = {
  app: 'bloceq';
  format: 1;
  createdAt: string;
  appVersion: string;
  /** How many database migrations had run. A backup from a newer app can't be restored into an older one. */
  migrations: number;
  tables: Record<string, Record<string, unknown>[]>;
  settings: string | null;
};

const SETTINGS_KEY = 'settings';
const MIGRATIONS_TABLE = '__drizzle_migrations';

const quote = (name: string) => `"${name.replace(/"/g, '""')}"`;

function userTables() {
  return sqlite
    .getAllSync<{ name: string }>(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name != ? ORDER BY name`,
      [MIGRATIONS_TABLE]
    )
    .map((row) => row.name);
}

function migrationCount() {
  return sqlite.getFirstSync<{ n: number }>(`SELECT count(*) AS n FROM ${quote(MIGRATIONS_TABLE)}`)?.n ?? 0;
}

export function createBackup(): Backup {
  const tables: Backup['tables'] = {};
  for (const name of userTables()) tables[name] = sqlite.getAllSync(`SELECT * FROM ${quote(name)}`);
  return {
    app: 'bloceq',
    format: 1,
    createdAt: new Date().toISOString(),
    appVersion: Constants.expoConfig?.version ?? '',
    migrations: migrationCount(),
    tables,
    settings: Storage.getItemSync(SETTINGS_KEY),
  };
}

export type BackupSummary = { createdAt: Date; transactions: number };

export class BackupError extends Error {
  constructor(readonly reason: 'not-a-backup' | 'newer-app' | 'broken') {
    super(reason);
  }
}

/** Checks a file's text before anything is changed. Throws a BackupError if it can't be restored. */
export function readBackup(text: string): { backup: Backup; summary: BackupSummary } {
  let backup: Backup;
  try {
    backup = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new BackupError('not-a-backup');
  }
  if (backup?.app !== 'bloceq' || typeof backup.tables !== 'object' || backup.tables === null) {
    throw new BackupError('not-a-backup');
  }
  if (backup.format !== 1 || backup.migrations > migrationCount()) throw new BackupError('newer-app');
  return {
    backup,
    summary: { createdAt: new Date(backup.createdAt), transactions: backup.tables.transactions?.length ?? 0 },
  };
}

/**
 * Replaces everything in the app with the backup, in one transaction: if any row fails, nothing changes.
 * Columns added since the backup was made get their defaults; tables or columns that no longer exist are skipped.
 */
export function restoreBackup(backup: Backup) {
  const tables = userTables();
  // Foreign keys can't be switched inside a transaction, and rows arrive in any order, so they are checked at the end.
  sqlite.execSync('PRAGMA foreign_keys = OFF');
  try {
    sqlite.withTransactionSync(() => {
      for (const name of tables) sqlite.runSync(`DELETE FROM ${quote(name)}`);
      for (const name of tables) {
        const rows = backup.tables[name];
        if (!Array.isArray(rows) || rows.length === 0) continue;
        const columns = new Set(
          sqlite.getAllSync<{ name: string }>(`PRAGMA table_info(${quote(name)})`).map((c) => c.name)
        );
        for (const row of rows) {
          const keys = Object.keys(row).filter((key) => columns.has(key));
          if (keys.length === 0) continue;
          sqlite.runSync(
            `INSERT INTO ${quote(name)} (${keys.map(quote).join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
            keys.map((key) => row[key] as string | number | null)
          );
        }
      }
      if (sqlite.getAllSync('PRAGMA foreign_key_check').length > 0) throw new BackupError('broken');
    });
  } finally {
    sqlite.execSync('PRAGMA foreign_keys = ON');
  }

  if (backup.settings) {
    Storage.setItemSync(SETTINGS_KEY, backup.settings);
    void useSettings.persist.rehydrate();
  }
  syncWorkReminders().catch(() => {});
  syncLoanReminders().catch(() => {});
}
