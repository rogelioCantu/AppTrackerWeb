// Contract for 🧑‍💻 Checkpoint 2 (src/schema/tracking.ts). Do not edit to make it pass. 🙂
// Run: pnpm --filter @apptracker/db test:checkpoint
// When everything passes, Claude renames this file to tracking.test.ts.
import { eq, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { applicationEvents, applications, meetings, users } from './schema/index.ts';
import { createUser, pgErrorCode, useTestDb } from './test/db.ts';

const db = useTestDb();

async function createApplication(
  userId: string,
  overrides: Partial<typeof applications.$inferInsert> = {},
) {
  const [app] = await db
    .insert(applications)
    .values({
      userId,
      company: 'Acme',
      role: 'Software Engineer',
      appliedAt: new Date(),
      ...overrides,
    })
    .returning();
  if (!app) throw new Error('insert returned no row');
  return app;
}

describe('applications', () => {
  it('round-trips all fields and defaults currentStatus to "applied"', async () => {
    const user = await createUser(db);
    const app = await createApplication(user.id, { source: 'greenhouse' });

    expect(app).toMatchObject({
      userId: user.id,
      company: 'Acme',
      role: 'Software Engineer',
      source: 'greenhouse',
      currentStatus: 'applied',
    });
    expect(app.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(app.createdAt).toBeInstanceOf(Date);
    expect(app.updatedAt).toBeInstanceOf(Date);
  });

  it('source is optional', async () => {
    const user = await createUser(db);
    const app = await createApplication(user.id);
    expect(app.source).toBeNull();
  });

  it('stores appliedAt as an instant (timestamptz), not a local wall-clock time', async () => {
    const user = await createUser(db);
    const app = await createApplication(user.id, {
      appliedAt: new Date('2026-03-01T09:00:00-05:00'),
    });
    expect(app.appliedAt.toISOString()).toBe('2026-03-01T14:00:00.000Z');

    const [row] = await db.execute<{ type: string }>(
      sql`select data_type as type from information_schema.columns
          where table_name = 'applications' and column_name = 'applied_at'`,
    );
    expect(row?.type).toBe('timestamp with time zone');
  });

  it('rejects a status outside the enum', async () => {
    const user = await createUser(db);
    const code = await pgErrorCode(
      db.execute(sql`insert into applications (user_id, company, role, applied_at, current_status)
                     values (${user.id}, 'Acme', 'SWE', now(), 'ghosted')`),
    );
    expect(code).toBe('22P02'); // invalid_text_representation (bad enum value)
  });

  it('requires company, role and appliedAt', async () => {
    const user = await createUser(db);
    const all = { company: sql`'Acme'`, role: sql`'SWE'`, applied_at: sql`now()` };
    for (const missing of Object.keys(all)) {
      const cols = Object.entries(all).filter(([name]) => name !== missing);
      const names = sql.raw(cols.map(([name]) => name).join(', '));
      const values = sql.join(
        cols.map(([, value]) => value),
        sql`, `,
      );
      const code = await pgErrorCode(
        db.execute(
          sql`insert into applications (user_id, ${names}) values (${user.id}, ${values})`,
        ),
      );
      expect(code, `${missing} should be NOT NULL`).toBe('23502'); // not_null_violation
    }
  });

  it('has an index on (user_id, applied_at) for the dashboard and calendar queries', async () => {
    const rows = await db.execute<{ indexdef: string }>(
      sql`select indexdef from pg_indexes where tablename = 'applications'`,
    );
    expect(rows.some((r) => r.indexdef.includes('(user_id, applied_at'))).toBe(true);
  });
});

describe('application_events', () => {
  it('stores an event with an enum type and optional gmail message id', async () => {
    const user = await createUser(db);
    const app = await createApplication(user.id);
    const [event] = await db
      .insert(applicationEvents)
      .values({
        applicationId: app.id,
        type: 'interview_scheduled',
        occurredAt: new Date(),
        gmailMessageId: 'm1',
        summary: 'Phone screen',
      })
      .returning();
    expect(event).toMatchObject({
      type: 'interview_scheduled',
      gmailMessageId: 'm1',
      summary: 'Phone screen',
    });
  });

  it('rejects the same gmail message twice on one application', async () => {
    const user = await createUser(db);
    const app = await createApplication(user.id);
    const row = {
      applicationId: app.id,
      type: 'update' as const,
      occurredAt: new Date(),
      gmailMessageId: 'dup',
    };
    await db.insert(applicationEvents).values(row);
    expect(await pgErrorCode(db.insert(applicationEvents).values(row))).toBe('23505');
  });

  it('allows several manual events (no gmail message id) on one application', async () => {
    const user = await createUser(db);
    const app = await createApplication(user.id);
    const row = { applicationId: app.id, type: 'update' as const, occurredAt: new Date() };
    await db.insert(applicationEvents).values([row, row]);
  });
});

describe('meetings', () => {
  it('stores a meeting with link and timezone; endsAt is optional', async () => {
    const user = await createUser(db);
    const app = await createApplication(user.id);
    const [m] = await db
      .insert(meetings)
      .values({
        applicationId: app.id,
        startsAt: new Date('2026-03-05T15:00:00Z'),
        timezone: 'America/Chicago',
        meetingUrl: 'https://meet.google.com/abc-defg-hij',
      })
      .returning();
    expect(m).toMatchObject({ endsAt: null, eventId: null, timezone: 'America/Chicago' });
  });

  it('rejects a meeting that ends before it starts', async () => {
    const user = await createUser(db);
    const app = await createApplication(user.id);
    const code = await pgErrorCode(
      db.insert(meetings).values({
        applicationId: app.id,
        startsAt: new Date('2026-03-05T15:00:00Z'),
        endsAt: new Date('2026-03-05T14:00:00Z'),
      }),
    );
    expect(code).toBe('23514'); // check_violation
  });

  it('keeps the meeting but clears eventId when its source event is deleted', async () => {
    const user = await createUser(db);
    const app = await createApplication(user.id);
    const [event] = await db
      .insert(applicationEvents)
      .values({ applicationId: app.id, type: 'interview_scheduled', occurredAt: new Date() })
      .returning();
    if (!event) throw new Error('no event');
    const [m] = await db
      .insert(meetings)
      .values({ applicationId: app.id, eventId: event.id, startsAt: new Date() })
      .returning();
    if (!m) throw new Error('no meeting');

    await db.delete(applicationEvents).where(eq(applicationEvents.id, event.id));

    const [after] = await db.select().from(meetings).where(eq(meetings.id, m.id));
    expect(after?.eventId).toBeNull();
  });
});

describe('cascades', () => {
  it('deleting a user removes their applications, events and meetings', async () => {
    const user = await createUser(db);
    const app = await createApplication(user.id);
    await db
      .insert(applicationEvents)
      .values({ applicationId: app.id, type: 'applied', occurredAt: new Date() });
    await db.insert(meetings).values({ applicationId: app.id, startsAt: new Date() });

    await db.delete(users).where(eq(users.id, user.id));

    expect(await db.select().from(applications).where(eq(applications.id, app.id))).toEqual([]);
    expect(
      await db.select().from(applicationEvents).where(eq(applicationEvents.applicationId, app.id)),
    ).toEqual([]);
    expect(await db.select().from(meetings).where(eq(meetings.applicationId, app.id))).toEqual([]);
  });
});
