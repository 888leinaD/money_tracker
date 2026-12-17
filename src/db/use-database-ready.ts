import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { useEffect, useState } from 'react';

import { db, sqlite } from './client';
import migrations from './migrations/migrations';
import { moveOldBudget, seedCategories } from './seed';

let setup: Promise<void> | undefined;

async function prepare() {
  await migrate(db, migrations);
  // Enabled only after migrating: rebuilding a table with this on would cascade deletes.
  sqlite.execSync('PRAGMA foreign_keys = ON');
  seedCategories();
  moveOldBudget();
}

/** Brings the database up to date once per launch. Throws if that fails. */
export function useDatabaseReady() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    setup ??= prepare();
    setup.then(() => setReady(true), setError);
  }, []);

  if (error) throw error;
  return ready;
}
