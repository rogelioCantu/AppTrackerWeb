// 🧑‍💻 USER-OWNED: Checkpoint 2. Claude must not write the tables in this file.
//
// Define and export (names must match; tests import them):
//   - applicationStatus  pgEnum: applied | interviewing | offer | rejected | withdrawn
//   - eventType          pgEnum: applied | update | interview_scheduled | rejected | offer
//   - applications       table
//   - applicationEvents  table
//   - meetings           table
//
// The full contract is in ../tracking.checkpoint.test.ts. Run it with:
//   pnpm --filter @apptracker/db test:checkpoint
// After writing the tables, generate the migration: pnpm db:generate (and read the SQL!)
//
// Conventions (see auth.ts and sync.ts for examples):
//   - camelCase property names; columns become snake_case automatically (casing option)
//   - timestamps: timestamp({ withTimezone: true })
//   - uuid primary keys: uuid().primaryKey().defaultRandom()

export {};
