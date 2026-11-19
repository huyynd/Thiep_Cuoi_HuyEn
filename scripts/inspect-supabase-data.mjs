import path from 'node:path';
import { createRequire } from 'node:module';

const sourceUrl = process.env.SOURCE_DATABASE_URL;
const targetUrl = process.env.TARGET_DATABASE_URL;
const temporaryModules = process.env.SUPABASE_TEMP_NODE_MODULES;
const summaryOnly = process.env.SUMMARY_ONLY === '1';

if (!sourceUrl || !targetUrl || !temporaryModules) {
  throw new Error(
    'Missing SOURCE_DATABASE_URL, TARGET_DATABASE_URL or SUPABASE_TEMP_NODE_MODULES.',
  );
}

const require = createRequire(import.meta.url);
const postgres = require(path.join(temporaryModules, 'postgres'));

const connect = (url) =>
  postgres(url, {
    ssl: 'require',
    max: 1,
    connect_timeout: 20,
    idle_timeout: 5,
    prepare: false,
  });

const source = connect(sourceUrl);
const target = connect(targetUrl);
const applicationTables = ['guestbook_entries', 'invitations', 'wedding_admins'];

async function inspect(sql, label) {
  const tables = await sql`
    select table_name
    from information_schema.tables
    where table_schema = 'public'
      and table_name = any(${applicationTables})
    order by table_name
  `;

  const counts = {};
  for (const { table_name: tableName } of tables) {
    const [{ count }] = await sql.unsafe(
      `select count(*)::int as count from public."${tableName}"`,
    );
    counts[tableName] = count;
  }

  let authUsers = null;
  let authIdentities = null;
  try {
    [{ count: authUsers }] = await sql`select count(*)::int as count from auth.users`;
    [{ count: authIdentities }] = await sql`select count(*)::int as count from auth.identities`;
  } catch {
    authUsers = 'unavailable';
    authIdentities = 'unavailable';
  }

  const columns = await sql`
    select table_schema, table_name, column_name, data_type, udt_name
    from information_schema.columns
    where (table_schema = 'public' and table_name = any(${applicationTables}))
       or (table_schema = 'auth' and table_name in ('users', 'identities'))
    order by table_schema, table_name, ordinal_position
  `;

  const invitationSamples = await sql`
    select slug
    from public.invitations
    order by invite_number
    limit 3
  `;

  return {
    label,
    counts,
    authUsers,
    authIdentities,
    invitationSamples: invitationSamples.map((row) => row.slug),
    ...(summaryOnly ? {} : { columns }),
  };
}

try {
  const result = await Promise.all([
    inspect(source, 'source'),
    inspect(target, 'target'),
  ]);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} finally {
  await Promise.all([
    source.end({ timeout: 5 }),
    target.end({ timeout: 5 }),
  ]);
}
