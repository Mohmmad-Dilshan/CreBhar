import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import * as SQLite from 'expo-sqlite';

import { migrations } from './migrations';
import * as schema from './schema';

export type CrebharDatabase = ExpoSQLiteDatabase<typeof schema>;

const DB_NAME = 'crebhar.db';

let sqliteClient: SQLite.SQLiteDatabase | null = null;
let drizzleInstance: CrebharDatabase | null = null;
let initPromise: Promise<CrebharDatabase> | null = null;

/**
 * Opens the local SQLite database once and runs forward-only Drizzle migrations.
 * Never drops user data on schema evolution.
 */
export async function getDb(): Promise<CrebharDatabase> {
  if (drizzleInstance) {
    return drizzleInstance;
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    const client = SQLite.openDatabaseSync(DB_NAME);
    await client.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    const instance = drizzle(client, { schema });
    await migrate(instance, migrations);
    sqliteClient = client;
    drizzleInstance = instance;
    return instance;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

export function getSqliteClient(): SQLite.SQLiteDatabase | null {
  return sqliteClient;
}
