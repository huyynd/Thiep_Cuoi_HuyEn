import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

const databaseUrl = process.env.SUPABASE_DATABASE_URL;
const temporaryModules = process.env.SUPABASE_TEMP_NODE_MODULES;

if (!databaseUrl || !temporaryModules) {
  throw new Error('Missing SUPABASE_DATABASE_URL or SUPABASE_TEMP_NODE_MODULES.');
}

const require = createRequire(import.meta.url);
const postgres = require(path.join(temporaryModules, 'postgres'));
const sql = postgres(databaseUrl, {
  ssl: 'require',
  max: 1,
  connect_timeout: 20,
  idle_timeout: 5,
  prepare: false,
});

const migrations = [
  'supabase/guestbook.sql',
  'supabase/invitations-admin.sql',
  'supabase/guestbook-admin-controls.sql',
];

try {
  await sql.begin(async (transaction) => {
    for (const migration of migrations) {
      const source = await fs.readFile(migration, 'utf8');
      await transaction.unsafe(source);
      process.stdout.write(`Applied ${migration}\n`);
    }
  });

  const tables = await sql`
    select table_name
    from information_schema.tables
    where table_schema = 'public'
      and table_name in ('guestbook_entries', 'invitations', 'wedding_admins')
    order by table_name
  `;
  const columns = await sql`
    select table_name, count(*)::int as column_count
    from information_schema.columns
    where table_schema = 'public'
      and table_name in ('guestbook_entries', 'invitations', 'wedding_admins')
    group by table_name
    order by table_name
  `;
  const invitationCount = await sql`select count(*)::int as count from public.invitations`;

  process.stdout.write(`${JSON.stringify({
    tables: tables.map((row) => row.table_name),
    columns,
    invitationCount: invitationCount[0].count,
  })}\n`);
} finally {
  await sql.end({ timeout: 5 });
}
