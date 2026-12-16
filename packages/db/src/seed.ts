import { eq } from 'drizzle-orm';
import { createDb, type Db } from './client.ts';
import { applicationEvents, applications, meetings, users } from './schema/index.ts';

type EventType = (typeof applicationEvents.$inferInsert)['type'];
type Status = NonNullable<(typeof applications.$inferInsert)['currentStatus']>;

const DEMO_GOOGLE_ID = 'demo-user';

/** A date `days` from today (negative = past) at `hour`:`minute` UTC. */
function day(days: number, hour = 14, minute = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hour, minute, 0, 0);
  return d;
}

// Event offsets are days from today; the first event is always "applied" and sets appliedAt.
const DEMO: {
  company: string;
  role: string;
  source: string | null;
  currentStatus: Status;
  events: [['applied', number], ...[EventType, number][]];
  meeting?: { inDays: number; hour: number; minutes: number; url: string | null };
}[] = [
  {
    company: 'Acme Corp',
    role: 'Frontend Engineer',
    source: 'greenhouse',
    currentStatus: 'interviewing',
    events: [
      ['applied', -21],
      ['interview_scheduled', -10],
    ],
    meeting: { inDays: 2, hour: 15, minutes: 45, url: 'https://meet.google.com/abc-defg-hij' },
  },
  {
    company: 'Globex',
    role: 'Backend Engineer',
    source: 'lever',
    currentStatus: 'rejected',
    events: [
      ['applied', -18],
      ['rejected', -5],
    ],
  },
  {
    company: 'Initech',
    role: 'Full Stack Developer',
    source: 'workday',
    currentStatus: 'applied',
    events: [['applied', -14]],
  },
  {
    company: 'Umbrella Labs',
    role: 'Platform Engineer',
    source: 'ashby',
    currentStatus: 'offer',
    events: [
      ['applied', -12],
      ['interview_scheduled', -9],
      ['offer', -1],
    ],
    meeting: { inDays: -7, hour: 17, minutes: 30, url: null },
  }, // phone screen: no link
  {
    company: 'Hooli',
    role: 'Software Engineer',
    source: 'greenhouse',
    currentStatus: 'applied',
    events: [
      ['applied', -9],
      ['update', -4],
    ],
  },
  {
    company: 'Stark Industries',
    role: 'DevOps Engineer',
    source: null,
    currentStatus: 'withdrawn',
    events: [['applied', -7]],
  },
  {
    company: 'Wayne Enterprises',
    role: 'React Developer',
    source: 'lever',
    currentStatus: 'interviewing',
    events: [
      ['applied', -3],
      ['interview_scheduled', -1],
    ],
  },
  {
    company: 'Soylent',
    role: 'Node.js Engineer',
    source: 'workday',
    currentStatus: 'applied',
    events: [['applied', -1]],
  },
];

/** Replaces the demo user's data. Safe to run repeatedly; touches no other user. */
export async function seedDemo(db: Db) {
  return db.transaction(async (tx) => {
    await tx.delete(users).where(eq(users.googleId, DEMO_GOOGLE_ID)); // cascades to everything below
    const [user] = await tx
      .insert(users)
      .values({ googleId: DEMO_GOOGLE_ID, email: 'demo@example.com' })
      .returning();
    if (!user) throw new Error('demo user insert returned no row');

    for (const { events, meeting, ...app } of DEMO) {
      const [row] = await tx
        .insert(applications)
        .values({ ...app, userId: user.id, appliedAt: day(events[0][1]) })
        .returning();
      if (!row) throw new Error('application insert returned no row');

      const inserted = await tx
        .insert(applicationEvents)
        .values(events.map(([type, d]) => ({ applicationId: row.id, type, occurredAt: day(d) })))
        .returning();

      if (meeting) {
        const startsAt = day(meeting.inDays, meeting.hour);
        await tx.insert(meetings).values({
          applicationId: row.id,
          eventId: inserted.find((e) => e.type === 'interview_scheduled')?.id ?? null,
          startsAt,
          endsAt: new Date(startsAt.getTime() + meeting.minutes * 60_000),
          timezone: 'America/Chicago',
          meetingUrl: meeting.url,
        });
      }
    }
    return user;
  });
}

// CLI: pnpm db:seed
if (import.meta.main) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set (copy .env.example to .env)');
  const { db, close } = createDb(url, { max: 1 });
  try {
    await seedDemo(db);
    console.log(`Seeded demo user with ${DEMO.length} applications`);
  } finally {
    await close();
  }
}
