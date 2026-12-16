import { eq } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { applicationEvents, applications, meetings, users } from './schema/index.ts';
import { seedDemo } from './seed.ts';
import { useTestDb } from './test/db.ts';

const db = useTestDb();

it('seeds the demo user idempotently', async () => {
  await seedDemo(db);
  const user = await seedDemo(db);

  const apps = await db.select().from(applications).where(eq(applications.userId, user.id));
  expect(await db.select().from(users).where(eq(users.googleId, 'demo-user'))).toHaveLength(1);
  expect(apps).toHaveLength(8);
  expect(new Set(apps.map((a) => a.currentStatus))).toEqual(
    new Set(['applied', 'interviewing', 'offer', 'rejected', 'withdrawn']),
  );

  const linked = await db
    .select({ url: meetings.meetingUrl, eventType: applicationEvents.type })
    .from(meetings)
    .innerJoin(applications, eq(meetings.applicationId, applications.id))
    .leftJoin(applicationEvents, eq(meetings.eventId, applicationEvents.id))
    .where(eq(applications.userId, user.id));
  expect(linked).toHaveLength(2);
  expect(linked.every((m) => m.eventType === 'interview_scheduled')).toBe(true);
  expect(linked.some((m) => m.url?.startsWith('https://'))).toBe(true);
});
