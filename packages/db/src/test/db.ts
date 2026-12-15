import { afterAll, inject } from 'vitest';
import { createDb } from '../client.ts';
import { users } from '../schema/index.ts';

/** A Drizzle client for the test container, closed after the file's tests. */
export function useTestDb() {
  const { db, close } = createDb(inject('databaseUrl'));
  afterAll(close);
  return db;
}

/** Each test creates its own user, so tests never see each other's rows. */
export async function createUser(db: ReturnType<typeof useTestDb>) {
  const id = crypto.randomUUID();
  const [user] = await db
    .insert(users)
    .values({ googleId: `google-${id}`, email: `${id}@example.com` })
    .returning();
  if (!user) throw new Error('insert returned no row');
  return user;
}

/** Postgres error code (e.g. 23505 unique violation) from a failed query, or undefined if it succeeded. */
export async function pgErrorCode(query: PromiseLike<unknown>): Promise<string | undefined> {
  try {
    await query;
    return undefined;
  } catch (err) {
    // Drizzle wraps the driver error; the Postgres error with `code` is on `cause`.
    const e = err as { code?: string; cause?: { code?: string } };
    return e.cause?.code ?? e.code;
  }
}
