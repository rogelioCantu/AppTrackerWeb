import { pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  googleId: text().notNull().unique(),
  email: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// needs_reauth: Google rejected the refresh token (expires every 7 days in Testing mode,
// see ADR-0002). The UI shows a "Reconnect Gmail" banner.
export const gmailConnectionStatus = pgEnum('gmail_connection_status', ['active', 'needs_reauth']);

// One Gmail account per user, so the user id is the primary key.
export const gmailConnections = pgTable('gmail_connections', {
  userId: uuid()
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  // AES-256-GCM ciphertext (Checkpoint 3). Never store or log the plaintext token.
  encryptedRefreshToken: text().notNull(),
  // Gmail historyId of the last successful sync; null until the first backfill finishes.
  lastHistoryId: text(),
  status: gmailConnectionStatus().notNull().default('active'),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
