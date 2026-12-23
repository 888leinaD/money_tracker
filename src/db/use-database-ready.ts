import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { db, sqlite } from './client';
import migrations from './migrations/migrations';
import { syncLoanReminders } from '@/lib/loan-reminders';
import { syncWorkReminders } from '@/lib/work-reminders';

import { addDueRecurring } from './recurring';
import { moveOldBudget, seedCategories } from './seed';
import { fillAutomaticShifts } from './work';

let setup: Promise<void> | undefined;

async function prepare() {
  await migrate(db, migrations);
  // Enabled only after migrating: rebuilding a table with this on would cascade deletes.
  sqlite.execSync('PRAGMA foreign_keys = ON');
  seedCategories();
  moveOldBudget();
  catchUp();
}

/** Things that came due while the app was closed. */
function catchUp() {
  addDueRecurring();
  fillAutomaticShifts();
  // Reminders are a nicety: a failure there must not stop the app.
  syncWorkReminders().catch(() => {});
  syncLoanReminders().catch(() => {});
}

/** Brings the database up to date once per launch. Throws if that fails. */
export function useDatabaseReady() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    setup ??= prepare();
    setup.then(() => setReady(true), setError);
    // Repeats that came due while the app was in the background.
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void setup?.then(catchUp);
    });
    return () => listener.remove();
  }, []);

  if (error) throw error;
  return ready;
}
