import { pgEnum, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from './auth.ts';

export const classification = pgEnum('classification', ['yes', 'no', 'maybe']);

// Every Gmail message the sync has looked at, job-related or not.
// The composite primary key makes reprocessing the same message impossible (idempotent sync).
export const processedMessages = pgTable(
  'processed_messages',
  {
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    gmailMessageId: text().notNull(),
    // Result of the rules classifier (Checkpoint 4a).
    classification: classification().notNull(),
    // Set when the LLM extractor ran, e.g. "claude-haiku-5-5@prompt-v1", to find rows to re-run.
    modelVersion: text(),
    processedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.gmailMessageId] })],
);
