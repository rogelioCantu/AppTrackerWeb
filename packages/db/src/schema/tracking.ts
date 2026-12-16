// Checkpoint 2: schema written by the user (see docs/LEARNING.md). Contract: ../tracking.test.ts

import { sql } from 'drizzle-orm';
import { check, index, pgEnum, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { users } from './auth.ts';

export const applicationStatus = pgEnum('application_status', [
  'applied',
  'interviewing',
  'offer',
  'rejected',
  'withdrawn',
]);
export const eventType = pgEnum('event_type', [
  'applied',
  'update',
  'interview_scheduled',
  'rejected',
  'offer',
]);

export const applications = pgTable(
  'applications',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    company: text().notNull(),
    role: text().notNull(),
    source: text(),
    appliedAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    currentStatus: applicationStatus().notNull().default('applied'),
  },
  (t) => [index().on(t.userId, t.appliedAt)],
);

export const applicationEvents = pgTable(
  'application_events',
  {
    id: uuid().primaryKey().defaultRandom(),
    applicationId: uuid()
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    type: eventType().notNull(),
    // No default: this is the email's date, not when sync ran.
    occurredAt: timestamp({ withTimezone: true }).notNull(),
    gmailMessageId: text(),
    summary: text(),
  },
  (t) => [unique().on(t.applicationId, t.gmailMessageId)],
);

export const meetings = pgTable(
  'meetings',
  {
    id: uuid().primaryKey().defaultRandom(),
    applicationId: uuid()
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    eventId: uuid().references(() => applicationEvents.id, { onDelete: 'set null' }),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }),
    timezone: text(),
    meetingUrl: text(),
  },
  (t) => [
    // FK lookups/cascades and the calendar's per-application date-range query.
    index().on(t.applicationId, t.startsAt),
    check('meetings_time_range', sql`${t.endsAt} >= ${t.startsAt}`),
  ],
);
