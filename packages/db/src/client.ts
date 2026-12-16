import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index.ts';

export function createDb(url: string, { max = 2 }: { max?: number } = {}) {
  const client = postgres(url, {
    max, // Lambda: one instance serves one request at a time; keep the pool tiny (ADR-0002).
    prepare: false, // Required by Neon's pooled endpoint (PgBouncer in transaction mode).
    onnotice: () => {}, // Silence NOTICE messages (e.g. "relation already exists" during migrate).
  });
  const db = drizzle(client, { schema, casing: 'snake_case' });
  return { db, close: () => client.end() };
}

export type Db = ReturnType<typeof createDb>['db'];
