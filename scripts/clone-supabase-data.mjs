import path from 'node:path';
import { createRequire } from 'node:module';

const sourceUrl = process.env.SOURCE_DATABASE_URL;
const targetUrl = process.env.TARGET_DATABASE_URL;
const temporaryModules = process.env.SUPABASE_TEMP_NODE_MODULES;
const shouldApply = process.argv.includes('--apply');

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
const tablePlan = [
  ['auth', 'users'],
  ['auth', 'identities'],
  ['public', 'invitations'],
  ['public', 'wedding_admins'],
  ['public', 'guestbook_entries'],
];

const quoteIdentifier = (value) => `"${value.replaceAll('"', '""')}"`;

async function getWritableColumns(sql, schema, table) {
  const rows = await sql`
    select column_name
    from information_schema.columns
    where table_schema = ${schema}
      and table_name = ${table}
      and is_generated = 'NEVER'
      and identity_generation is null
    order by ordinal_position
  `;
  return rows.map((row) => row.column_name);
}

async function readTable(sql, schema, table, columns) {
  const columnList = columns.map(quoteIdentifier).join(', ');
  return sql.unsafe(
    `select ${columnList} from ${quoteIdentifier(schema)}.${quoteIdentifier(table)}`,
  );
}

async function insertRows(sql, schema, table, columns, rows) {
  if (!rows.length) return;
  const columnList = columns.map(quoteIdentifier).join(', ');
  const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');
  const statement = `insert into ${quoteIdentifier(schema)}.${quoteIdentifier(table)} (${columnList}) values (${placeholders})`;

  for (const row of rows) {
    await sql.unsafe(statement, columns.map((column) => row[column]));
  }
}

async function countRows(sql) {
  const result = {};
  for (const [schema, table] of tablePlan) {
    const [{ count }] = await sql.unsafe(
      `select count(*)::int as count from ${quoteIdentifier(schema)}.${quoteIdentifier(table)}`,
    );
    result[`${schema}.${table}`] = count;
  }
  return result;
}

try {
  const snapshots = [];

  for (const [schema, table] of tablePlan) {
    const [sourceColumns, targetColumns] = await Promise.all([
      getWritableColumns(source, schema, table),
      getWritableColumns(target, schema, table),
    ]);
    const targetColumnSet = new Set(targetColumns);
    const columns = sourceColumns.filter((column) => targetColumnSet.has(column));
    const rows = await readTable(source, schema, table, columns);
    snapshots.push({ schema, table, columns, rows });
  }

  const sourceCounts = Object.fromEntries(
    snapshots.map(({ schema, table, rows }) => [`${schema}.${table}`, rows.length]),
  );

  if (!shouldApply) {
    process.stdout.write(
      `${JSON.stringify({ mode: 'dry-run', sourceCounts }, null, 2)}\n`,
    );
    process.exitCode = 2;
  } else {
    await target.begin(async (transaction) => {
      await transaction`delete from public.guestbook_entries`;
      await transaction`delete from public.wedding_admins`;
      await transaction`delete from public.invitations`;
      await transaction`delete from auth.identities`;
      await transaction`delete from auth.users`;

      for (const snapshot of snapshots) {
        await insertRows(
          transaction,
          snapshot.schema,
          snapshot.table,
          snapshot.columns,
          snapshot.rows,
        );
      }

      await transaction`
        select setval(
          'public.invitation_code_seq',
          greatest(coalesce((select max(invite_number) from public.invitations), 1), 1),
          true
        )
      `;
    });

    const targetCounts = await countRows(target);
    const matches = Object.entries(sourceCounts).every(
      ([table, count]) => targetCounts[table] === count,
    );

    process.stdout.write(
      `${JSON.stringify({
        mode: 'applied',
        sourceCounts,
        targetCounts,
        matches,
      }, null, 2)}\n`,
    );

    if (!matches) process.exitCode = 1;
  }
} finally {
  await Promise.all([
    source.end({ timeout: 5 }),
    target.end({ timeout: 5 }),
  ]);
}
