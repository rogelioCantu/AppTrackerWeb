import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { gmailConnections, processedMessages, users } from './schema/index.ts';
import { createUser, pgErrorCode, useTestDb } from './test/db.ts';

const db = useTestDb();

describe('users + gmail_connections', () => {
  it('stores a connection with active status by default', async () => {
    const user = await createUser(db);
    await db
      .insert(gmailConnections)
      .values({ userId: user.id, encryptedRefreshToken: 'ciphertext' });

    const [conn] = await db
      .select()
      .from(gmailConnections)
      .where(eq(gmailConnections.userId, user.id));
    expect(conn).toMatchObject({ status: 'active', lastHistoryId: null });
  });

  it('rejects a duplicate googleId', async () => {
    const user = await createUser(db);
    const code = await pgErrorCode(
      db.insert(users).values({ googleId: user.googleId, email: 'other@example.com' }),
    );
    expect(code).toBe('23505'); // unique_violation
  });

  it('deleting a user removes their connection and processed messages', async () => {
    const user = await createUser(db);
    await db.insert(gmailConnections).values({ userId: user.id, encryptedRefreshToken: 'x' });
    await db
      .insert(processedMessages)
      .values({ userId: user.id, gmailMessageId: 'm1', classification: 'no' });

    await db.delete(users).where(eq(users.id, user.id));

    expect(
      await db.select().from(gmailConnections).where(eq(gmailConnections.userId, user.id)),
    ).toEqual([]);
    expect(
      await db.select().from(processedMessages).where(eq(processedMessages.userId, user.id)),
    ).toEqual([]);
  });
});

describe('processed_messages', () => {
  it('rejects processing the same message twice for a user (idempotent sync)', async () => {
    const user = await createUser(db);
    const row = { userId: user.id, gmailMessageId: 'msg-1', classification: 'yes' as const };
    await db.insert(processedMessages).values(row);
    expect(await pgErrorCode(db.insert(processedMessages).values(row))).toBe('23505');
  });

  it('allows the same message id for different users', async () => {
    const [a, b] = [await createUser(db), await createUser(db)];
    await db.insert(processedMessages).values([
      { userId: a.id, gmailMessageId: 'shared', classification: 'no' },
      { userId: b.id, gmailMessageId: 'shared', classification: 'no' },
    ]);
  });
});
