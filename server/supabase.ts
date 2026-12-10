import { AsyncLocalStorage } from 'node:async_hooks';
import type { DatabaseSync } from 'node:sqlite';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

interface TableSpec {
  name: string;
  columns: readonly string[];
  boolCols?: readonly string[];
  defaultEmptyCols?: readonly string[];
  pruneMissing?: boolean;
  naturalConflict?: string;
}

export const SYNC_TABLES: readonly TableSpec[] = [
  {
    name: 'admin_users',
    columns: ['id', 'email', 'password_hash', 'role', 'created_at'],
    pruneMissing: true,
    naturalConflict: 'email',
  },
  {
    name: 'users',
    columns: [
      'id',
      'client_code',
      'full_name',
      'email',
      'phone',
      'country',
      'country_code',
      'cash_tag',
      'password_hash',
      'account_status',
      'avatar_url',
      'notify_email',
      'notify_in_app',
      'notify_security',
      'dollar_account',
      'bitcoin_account',
      'transfer_account',
      'chime_account',
      'preferred_payout_account',
      'payout_choice_requested',
      'payout_choice_prompt',
      'payout_choice_updated_at',
      'created_at',
    ],
    boolCols: ['notify_email', 'notify_in_app', 'notify_security', 'payout_choice_requested'],
    defaultEmptyCols: ['cash_tag', 'dollar_account', 'bitcoin_account', 'transfer_account', 'chime_account'],
    naturalConflict: 'email',
  },
  {
    name: 'platform_settings',
    columns: [
      'id',
      'withdrawal_fee_cents',
      'fee_bitcoin_wallet',
      'fee_cash_tag',
      'fee_chime_handle',
      'fee_gift_card_instructions',
      'admin_contact_email',
      'admin_contact_handle',
      'admin_contact_note',
      'updated_at',
    ],
    defaultEmptyCols: ['fee_bitcoin_wallet', 'fee_cash_tag', 'fee_chime_handle'],
  },
  {
    name: 'demo_activities',
    columns: [
      'id',
      'client_name',
      'cash_tag',
      'avatar_url',
      'message',
      'activity_date',
      'active',
      'sort_order',
      'updated_at',
    ],
    boolCols: ['active'],
    pruneMissing: true,
  },
  {
    name: 'transactions',
    columns: [
      'id',
      'user_id',
      'transaction_type',
      'channel',
      'target_account',
      'amount',
      'status',
      'reference',
      'description',
      'hold_reason',
      'created_at',
      'updated_at',
    ],
    naturalConflict: 'reference',
  },
  {
    name: 'loading_requests',
    columns: [
      'id',
      'user_id',
      'amount',
      'cash_tag',
      'payment_reference',
      'target_account',
      'reference',
      'status',
      'description',
      'hold_reason',
      'reviewed_by',
      'created_at',
      'updated_at',
    ],
    naturalConflict: 'reference',
  },
  {
    name: 'withdrawal_requests',
    columns: [
      'id',
      'user_id',
      'amount',
      'payout_method',
      'payout_details',
      'reference',
      'status',
      'hold_reason',
      'reviewed_by',
      'created_at',
      'updated_at',
    ],
    naturalConflict: 'reference',
  },
  {
    name: 'notifications',
    columns: ['id', 'user_id', 'title', 'message', 'category', 'read_status', 'created_at'],
    boolCols: ['read_status'],
  },
  {
    name: 'admin_activity_logs',
    columns: ['id', 'admin_id', 'admin_email', 'action', 'target_user_id', 'details', 'created_at'],
  },
  {
    name: 'account_notes',
    columns: ['id', 'user_id', 'admin_id', 'admin_email', 'note', 'created_at'],
  },
  {
    name: 'password_reset_tokens',
    columns: ['id', 'user_id', 'token_hash', 'expires_at', 'used', 'created_at'],
    boolCols: ['used'],
  },
  {
    name: 'password_recovery_requests',
    columns: ['id', 'user_id', 'email', 'status', 'dispatched_by', 'created_at', 'updated_at'],
  },
  {
    name: 'sessions',
    columns: ['id', 'token_hash', 'subject_type', 'subject_id', 'subject_email', 'expires_at', 'created_at'],
    pruneMissing: true,
    naturalConflict: 'token_hash',
  },
  {
    name: 'withdrawal_fee_payments',
    columns: [
      'id',
      'user_id',
      'withdrawal_request_id',
      'amount_cents',
      'payment_method',
      'gift_card_brand',
      'gift_card_image_url',
      'payment_details',
      'status',
      'admin_note',
      'created_at',
      'updated_at',
    ],
  },
  {
    name: 'admin_contact_inquiries',
    columns: ['id', 'user_id', 'subject', 'message', 'created_at'],
  },
  {
    name: 'chat_threads',
    columns: ['id', 'user_id', 'client_email', 'escalated', 'escalation_reason', 'updated_at'],
    boolCols: ['escalated'],
    naturalConflict: 'user_id',
  },
  {
    name: 'chat_messages',
    columns: [
      'id',
      'user_id',
      'client_email',
      'sender_role',
      'sender_name',
      'message',
      'escalated',
      'read_by_admin',
      'read_by_client',
      'created_at',
    ],
    boolCols: ['escalated', 'read_by_admin', 'read_by_client'],
  },
  {
    name: 'registration_verifications',
    columns: [
      'id',
      'email',
      'full_name',
      'country',
      'country_code',
      'phone',
      'password_hash',
      'code_hash',
      'expires_at',
      'used',
      'created_at',
    ],
    boolCols: ['used'],
  },
];

export const SUPABASE_SCHEMA_SQL = `-- Run in Supabase SQL Editor (Safe to re-run — preserves existing records)
CREATE TABLE IF NOT EXISTS users (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  client_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  country TEXT NOT NULL,
  country_code TEXT NOT NULL,
  cash_tag TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  account_status TEXT NOT NULL DEFAULT 'active',
  avatar_url TEXT,
  notify_email BOOLEAN NOT NULL DEFAULT TRUE,
  notify_in_app BOOLEAN NOT NULL DEFAULT TRUE,
  notify_security BOOLEAN NOT NULL DEFAULT TRUE,
  dollar_account TEXT NOT NULL DEFAULT '',
  bitcoin_account TEXT NOT NULL DEFAULT '',
  transfer_account TEXT NOT NULL DEFAULT '',
  chime_account TEXT NOT NULL DEFAULT '',
  preferred_payout_account TEXT,
  payout_choice_requested BOOLEAN NOT NULL DEFAULT FALSE,
  payout_choice_prompt TEXT,
  payout_choice_updated_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_users (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'super_admin',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS platform_settings (
  id BIGINT PRIMARY KEY,
  withdrawal_fee_cents BIGINT NOT NULL DEFAULT 25000,
  fee_bitcoin_wallet TEXT NOT NULL DEFAULT '',
  fee_cash_tag TEXT NOT NULL DEFAULT '',
  fee_chime_handle TEXT NOT NULL DEFAULT '',
  fee_gift_card_instructions TEXT NOT NULL DEFAULT '',
  admin_contact_email TEXT NOT NULL DEFAULT '',
  admin_contact_handle TEXT NOT NULL DEFAULT '',
  admin_contact_note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS demo_activities (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  client_name TEXT NOT NULL,
  cash_tag TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL,
  message TEXT NOT NULL,
  activity_date TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS transactions (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'Cash loading',
  target_account TEXT,
  amount BIGINT NOT NULL,
  status TEXT NOT NULL,
  reference TEXT NOT NULL UNIQUE,
  description TEXT,
  hold_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS loading_requests (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL,
  cash_tag TEXT,
  payment_reference TEXT,
  target_account TEXT,
  reference TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending',
  description TEXT,
  hold_reason TEXT,
  reviewed_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS withdrawal_requests (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL,
  payout_method TEXT NOT NULL,
  payout_details TEXT NOT NULL,
  reference TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending',
  hold_reason TEXT,
  reviewed_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  read_status BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  admin_id BIGINT,
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_user_id BIGINT,
  details TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS account_notes (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  admin_id BIGINT,
  admin_email TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS password_recovery_requests (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  dispatched_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  subject_type TEXT NOT NULL,
  subject_id BIGINT NOT NULL,
  subject_email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS withdrawal_fee_payments (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  withdrawal_request_id BIGINT,
  amount_cents BIGINT NOT NULL,
  payment_method TEXT NOT NULL,
  gift_card_brand TEXT,
  gift_card_image_url TEXT,
  payment_details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_contact_inquiries (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_threads (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  client_email TEXT NOT NULL DEFAULT '',
  escalated BOOLEAN NOT NULL DEFAULT FALSE,
  escalation_reason TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_email TEXT NOT NULL DEFAULT '',
  sender_role TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  message TEXT NOT NULL,
  escalated BOOLEAN NOT NULL DEFAULT FALSE,
  read_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
  read_by_client BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS registration_verifications (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  country TEXT NOT NULL,
  country_code TEXT NOT NULL,
  phone TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL
);

-- Upgrade missing columns on older databases
ALTER TABLE users ADD COLUMN IF NOT EXISTS cash_tag TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS dollar_account TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS bitcoin_account TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS transfer_account TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS chime_account TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_payout_account TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS payout_choice_requested BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS payout_choice_prompt TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS payout_choice_updated_at TEXT;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS channel TEXT NOT NULL DEFAULT 'Cash loading';
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS target_account TEXT;
ALTER TABLE loading_requests ADD COLUMN IF NOT EXISTS target_account TEXT;
ALTER TABLE demo_activities ADD COLUMN IF NOT EXISTS cash_tag TEXT NOT NULL DEFAULT '';
ALTER TABLE withdrawal_fee_payments ADD COLUMN IF NOT EXISTS gift_card_image_url TEXT;
ALTER TABLE chat_threads ADD COLUMN IF NOT EXISTS client_email TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS client_email TEXT NOT NULL DEFAULT '';
ALTER TABLE platform_settings ADD COLUMN IF NOT EXISTS fee_cash_tag TEXT NOT NULL DEFAULT '';
ALTER TABLE platform_settings ADD COLUMN IF NOT EXISTS fee_chime_handle TEXT NOT NULL DEFAULT '';

-- Allow new receiving/withdrawal methods (e.g. Chime, Dollar Account) on older databases created with legacy CHECK constraints
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_preferred_payout_account_check;
ALTER TABLE loading_requests DROP CONSTRAINT IF EXISTS loading_requests_target_account_check;
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_target_account_check;
ALTER TABLE withdrawal_requests DROP CONSTRAINT IF EXISTS withdrawal_requests_payout_method_check;
ALTER TABLE withdrawal_fee_payments DROP CONSTRAINT IF EXISTS withdrawal_fee_payments_payment_method_check;

-- Disable RLS & grant access to service_role for server-side backend sync
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users DISABLE ROW LEVEL SECURITY;
ALTER TABLE platform_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE demo_activities DISABLE ROW LEVEL SECURITY;
ALTER TABLE transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE loading_requests DISABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawal_requests DISABLE ROW LEVEL SECURITY;
ALTER TABLE notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE admin_activity_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE account_notes DISABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens DISABLE ROW LEVEL SECURITY;
ALTER TABLE password_recovery_requests DISABLE ROW LEVEL SECURITY;
ALTER TABLE sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawal_fee_payments DISABLE ROW LEVEL SECURITY;
ALTER TABLE admin_contact_inquiries DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_threads DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE registration_verifications DISABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Align identity sequences with current MAX(id)
DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users','admin_users','demo_activities','transactions','loading_requests',
    'withdrawal_requests','notifications','admin_activity_logs','account_notes',
    'password_reset_tokens','password_recovery_requests','sessions',
    'withdrawal_fee_payments','admin_contact_inquiries','chat_threads',
    'chat_messages','registration_verifications'
  ] LOOP
    EXECUTE format(
      'SELECT setval(pg_get_serial_sequence(%L, ''id''), GREATEST(COALESCE((SELECT MAX(id) FROM %I), 1), 1), (SELECT COUNT(*) > 0 FROM %I))',
      tbl, tbl, tbl
    );
  END LOOP;
END $$;`;

const lockContext = new AsyncLocalStorage<{ acquired: true }>();
let lockChain: Promise<void> = Promise.resolve();

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';
let lastHydratedAt = 0;
let lastSyncWarnings: string[] = [];

export function runWithSupabaseLock<T>(fn: () => Promise<T>): Promise<T> {
  if (lockContext.getStore()?.acquired) {
    return fn();
  }
  const run = lockChain.then(
    () => lockContext.run({ acquired: true }, fn),
    () => lockContext.run({ acquired: true }, fn)
  );
  lockChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

export function invalidateSupabaseHydrationCache(): void {
  lastHydratedAt = 0;
}

function normalizeSupabaseUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (
      parsed.hostname.endsWith('.supabase.co') ||
      parsed.hostname.endsWith('.supabase.in') ||
      /^\/(rest|auth|storage|realtime|functions)\/v1(\/.*)?$/i.test(cleanPath)
    ) {
      return parsed.origin;
    }
    return cleanPath ? `${parsed.origin}${cleanPath}` : parsed.origin;
  } catch {
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL || '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  return Boolean(url && key);
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL || '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  if (!url || !key) return null;
  const configKey = `${url}::${key.length}`;
  if (!cachedClient || cachedConfigKey !== configKey) {
    cachedClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedConfigKey = configKey;
  }
  return cachedClient;
}

function toPgRow(row: Record<string, unknown>, spec: TableSpec, omittedCols?: Set<string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const boolSet = new Set(spec.boolCols || []);
  for (const col of spec.columns) {
    if (omittedCols?.has(col)) continue;
    const val = row[col];
    if (boolSet.has(col)) {
      out[col] = Boolean(val);
    } else if (val === undefined) {
      out[col] = null;
    } else {
      out[col] = val;
    }
  }
  return out;
}

const CASH_TAGS_META_REGEX = /\n?<!--cash_tags:(\{[\s\S]*?\})-->/g;

function packLegacyPlatformSettingsRow(
  row: Record<string, unknown>,
  omittedCols?: Set<string>
): Record<string, unknown> {
  if (!omittedCols || (!omittedCols.has('fee_cash_tag') && !omittedCols.has('fee_chime_handle'))) {
    return row;
  }
  const cleanNote = String(row.admin_contact_note || '')
    .replace(CASH_TAGS_META_REGEX, '')
    .trimEnd();
  const c = row.fee_cash_tag ? String(row.fee_cash_tag) : '';
  const h = row.fee_chime_handle ? String(row.fee_chime_handle) : '';
  if (!c && !h) {
    return { ...row, admin_contact_note: cleanNote };
  }
  const tag = `<!--cash_tags:${JSON.stringify({ c, h })}-->`;
  return {
    ...row,
    admin_contact_note: cleanNote ? `${cleanNote}\n${tag}` : tag,
  };
}

function applyLegacyChimeConstraintFallback(
  tableName: string,
  row: Record<string, unknown>
): Record<string, unknown> | null {
  if ((tableName === 'loading_requests' || tableName === 'transactions') && row.target_account === 'chime') {
    const desc = String(row.description || '');
    return {
      ...row,
      target_account: 'dollar',
      description: desc.startsWith('[chime] ') ? desc : `[chime] ${desc}`,
    };
  }
  if (tableName === 'withdrawal_requests' && row.payout_method === 'Chime') {
    const details = String(row.payout_details || '');
    return {
      ...row,
      payout_method: 'Bank Transfer',
      payout_details: details.startsWith('[Chime] ') ? details : `[Chime] ${details}`,
    };
  }
  if (tableName === 'withdrawal_requests' && row.payout_method === 'Dollar Account') {
    const details = String(row.payout_details || '');
    return {
      ...row,
      payout_method: 'Bank Transfer',
      payout_details: details.startsWith('[Dollar Account] ') ? details : `[Dollar Account] ${details}`,
    };
  }
  if (tableName === 'withdrawal_fee_payments' && row.payment_method === 'chime') {
    const details = String(row.payment_details || '');
    return {
      ...row,
      payment_method: 'cash_app',
      payment_details: details.startsWith('[chime] ') ? details : `[chime] ${details}`,
    };
  }
  if (tableName === 'users' && row.preferred_payout_account === 'chime') {
    return {
      ...row,
      preferred_payout_account: 'dollar',
    };
  }
  return null;
}

function decodeLegacyChimeRow(tableName: string, row: Record<string, unknown>): Record<string, unknown> {
  if (tableName === 'platform_settings') {
    const rawNote = String(row.admin_contact_note || '');
    let packedCash = '';
    let packedChime = '';
    const cleanNote = rawNote
      .replace(CASH_TAGS_META_REGEX, (_, jsonStr: string) => {
        try {
          const parsed = JSON.parse(jsonStr) as { c?: unknown; h?: unknown };
          if (typeof parsed.c === 'string') packedCash = parsed.c;
          if (typeof parsed.h === 'string') packedChime = parsed.h;
        } catch {
          // ignore
        }
        return '';
      })
      .trimEnd();
    return {
      ...row,
      fee_cash_tag: row.fee_cash_tag ? String(row.fee_cash_tag) : packedCash,
      fee_chime_handle: row.fee_chime_handle ? String(row.fee_chime_handle) : packedChime,
      admin_contact_note: cleanNote,
    };
  }
  if (tableName === 'loading_requests' || tableName === 'transactions') {
    const desc = String(row.description || '');
    if (row.target_account === 'dollar' && desc.startsWith('[chime] ')) {
      return {
        ...row,
        target_account: 'chime',
        description: desc.slice('[chime] '.length),
      };
    }
  }
  if (tableName === 'withdrawal_requests') {
    const details = String(row.payout_details || '');
    if (details.startsWith('[Chime] ')) {
      return {
        ...row,
        payout_method: 'Chime',
        payout_details: details.slice('[Chime] '.length),
      };
    }
    if (details.startsWith('[Dollar Account] ')) {
      return {
        ...row,
        payout_method: 'Dollar Account',
        payout_details: details.slice('[Dollar Account] '.length),
      };
    }
  }
  if (tableName === 'withdrawal_fee_payments') {
    const details = String(row.payment_details || '');
    if (details.startsWith('[chime] ')) {
      return {
        ...row,
        payment_method: 'chime',
        payment_details: details.slice('[chime] '.length),
      };
    }
  }
  return row;
}

function toSqliteValue(val: unknown, isBool: boolean): string | number | null {
  if (val === null || val === undefined) return null;
  if (isBool) return val === true || val === 1 || val === '1' || val === 'true' ? 1 : 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'boolean') return val ? 1 : 0;
  return String(val);
}

function syncSqliteSequence(db: DatabaseSync, tableName: string): void {
  try {
    const row = db.prepare(`SELECT COALESCE(MAX(id), 0) AS max_id FROM "${tableName}"`).get() as { max_id: number };
    const maxId = Number(row?.max_id || 0);
    db.prepare(`DELETE FROM sqlite_sequence WHERE name = ?`).run(tableName);
    if (maxId > 0) {
      db.prepare(`INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)`).run(tableName, maxId);
    }
  } catch {
    // Ignore for tables without AUTOINCREMENT (e.g. platform_settings)
  }
}

function chunkPayloadsBySize(rows: Array<Record<string, unknown>>, maxBatchBytes = 850_000, maxBatchCount = 20) {
  const batches: Array<Array<Record<string, unknown>>> = [];
  let current: Array<Record<string, unknown>> = [];
  let currentBytes = 2;

  for (const row of rows) {
    const rowSize = Buffer.byteLength(JSON.stringify(row), 'utf8');
    if (
      current.length > 0 &&
      (current.length >= maxBatchCount || currentBytes + rowSize > maxBatchBytes)
    ) {
      batches.push(current);
      current = [];
      currentBytes = 2;
    }
    current.push(row);
    currentBytes += rowSize + 1;
  }
  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
}

async function upsertTableResilient(
  client: SupabaseClient,
  spec: TableSpec,
  localRows: Array<Record<string, unknown>>
): Promise<string | null> {
  if (localRows.length === 0) return null;
  const omittedCols = new Set<string>();

  const runBatch = async (
    rowsToSend: Array<Record<string, unknown>>,
    conflictCol: string
  ): Promise<{ ok: boolean; errorMsg?: string; code?: string }> => {
    const mapForBatch = (list: Array<Record<string, unknown>>, useLegacyFallback = false) =>
      list.map((r) => {
        let prepared = useLegacyFallback ? applyLegacyChimeConstraintFallback(spec.name, r) || r : r;
        if (spec.name === 'platform_settings') {
          prepared = packLegacyPlatformSettingsRow(prepared, omittedCols);
        }
        return toPgRow(prepared, spec, omittedCols);
      });

    const payload = mapForBatch(rowsToSend);
    let { error } = await client.from(spec.name).upsert(payload, { onConflict: conflictCol });
    if (!error) return { ok: true };

    let warnMsg: string | undefined;
    const msg = error.message || '';
    for (let guard = 0; guard < 4; guard++) {
      const activeMsg = error?.message || '';
      const missingColMatch = activeMsg.match(/Could not find the '([^']+)' column/i);
      if ((error?.code === 'PGRST204' || missingColMatch) && missingColMatch?.[1]) {
        omittedCols.add(missingColMatch[1]);
        warnMsg = `Remote table "${spec.name}" is missing column "${missingColMatch[1]}". Run the Supabase Schema Upgrade SQL.`;
        ({ error } = await client.from(spec.name).upsert(mapForBatch(rowsToSend), { onConflict: conflictCol }));
        if (!error) return { ok: true, errorMsg: warnMsg };
      } else {
        break;
      }
    }

    if (error.code === '23514') {
      ({ error } = await client.from(spec.name).upsert(mapForBatch(rowsToSend, true), { onConflict: conflictCol }));
      if (!error) return { ok: true, errorMsg: warnMsg };
    }

    return { ok: false, errorMsg: error.message || msg, code: error.code };
  };

  const batches = chunkPayloadsBySize(localRows);
  let warning: string | null = null;

  for (const batch of batches) {
    const res = await runBatch(batch, 'id');
    if (res.ok) {
      if (res.errorMsg) warning = res.errorMsg;
      continue;
    }

    if (res.code === '23505' && spec.naturalConflict) {
      for (const singleRow of batch) {
        const singleRes = await runBatch([singleRow], 'id');
        if (!singleRes.ok && singleRes.code === '23505') {
          const withoutIdCols = new Set(omittedCols);
          withoutIdCols.add('id');
          const natPayload = toPgRow(singleRow, spec, withoutIdCols);
          const { error: natErr } = await client
            .from(spec.name)
            .upsert([natPayload], { onConflict: spec.naturalConflict });
          if (natErr) {
            warning = `${spec.name}: ${natErr.message}`;
          }
        } else if (!singleRes.ok && singleRes.errorMsg) {
          warning = `${spec.name}: ${singleRes.errorMsg}`;
        }
      }
      continue;
    }

    if (res.errorMsg) {
      warning = `${spec.name}: ${res.errorMsg}`;
    }
  }

  return warning;
}

export async function checkSupabaseHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  reason?: string;
}> {
  const rawUrl = process.env.SUPABASE_URL?.trim() || '';
  const rawKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  if (!rawUrl && !rawKey) {
    return { configured: false, connected: false, reason: 'Missing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.' };
  }
  if (!rawUrl) {
    return { configured: false, connected: false, reason: 'Missing SUPABASE_URL.' };
  }
  if (!rawKey) {
    return { configured: false, connected: false, reason: 'Missing SUPABASE_SERVICE_ROLE_KEY.' };
  }
  const client = getSupabaseAdminClient();
  if (!client) {
    return { configured: false, connected: false, reason: 'SUPABASE_URL is not a valid https:// project URL.' };
  }
  try {
    const { error } = await client.from('platform_settings').select('id').limit(1);
    if (error) {
      const msg = (error.message || '').toLowerCase();
      const code = error.code ? `[${error.code}] ` : '';
      let safeReason = `${code}${error.message || 'Supabase query returned an error.'}`
        .replace(/https?:\/\/\S+/gi, '[url]')
        .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[token]')
        .slice(0, 180);
      if (msg.includes('could not find the table') || msg.includes('does not exist') || error.code === '42P01' || error.code === 'PGRST205') {
        safeReason = 'Connected to Supabase, but database tables do not exist yet (paste and run the SQL schema script in Supabase SQL Editor).';
      } else if (msg.includes('invalid api key') || msg.includes('jwt') || msg.includes('unauthorized') || error.code === 'PGRST301') {
        safeReason = 'Invalid SUPABASE_SERVICE_ROLE_KEY or mismatched SUPABASE_URL.';
      } else if (msg.includes('permission denied') || error.code === '42501') {
        const hint = (error.hint || '').toLowerCase();
        if (hint.includes('service_role')) {
          safeReason =
            'Supabase tables are missing GRANT privileges for service_role — run GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role; in Supabase SQL Editor.';
        } else {
          safeReason =
            'Permission denied by Supabase RLS — verify SUPABASE_SERVICE_ROLE_KEY is the service_role key (not anon key).';
        }
      }
      return {
        configured: true,
        connected: false,
        reason: safeReason,
      };
    }
    return { configured: true, connected: true };
  } catch {
    return {
      configured: true,
      connected: false,
      reason: 'Network request to SUPABASE_URL failed (check SUPABASE_URL format: https://your-ref.supabase.co).',
    };
  }
}

export async function ensureSupabaseHydrated(
  db: DatabaseSync,
  options?: { refreshIfOlderThanMs?: number; force?: boolean }
): Promise<boolean> {
  if (!isSupabaseConfigured()) return true;

  return runWithSupabaseLock(async () => {
    const force = Boolean(options?.force);
    const maxAgeMs = options?.refreshIfOlderThanMs;
    if (!force && lastHydratedAt > 0) {
      if (maxAgeMs === undefined || maxAgeMs < 0) {
        return true;
      }
      if (Date.now() - lastHydratedAt <= maxAgeMs) {
        return true;
      }
    }

    const client = getSupabaseAdminClient();
    if (!client) return false;

    try {
      const warnings: string[] = [];
      const coreTableErrors: string[] = [];
      const fetched = new Map<string, Array<Record<string, unknown>>>();

      const results = await Promise.all(
        SYNC_TABLES.map(async (spec) => {
          try {
            const { data, error } = await client.from(spec.name).select('*').order('id', { ascending: true });
            return { spec, data: (data || []) as Array<Record<string, unknown>>, error };
          } catch (err) {
            return {
              spec,
              data: [] as Array<Record<string, unknown>>,
              error: { message: err instanceof Error ? err.message : 'Fetch failed' },
            };
          }
        })
      );

      const coreTables = new Set(['users', 'admin_users', 'transactions', 'loading_requests', 'withdrawal_requests', 'platform_settings']);
      for (const item of results) {
        if (item.error) {
          const msg = `${item.spec.name}: ${item.error.message}`;
          warnings.push(msg);
          if (coreTables.has(item.spec.name)) {
            coreTableErrors.push(msg);
          }
          console.warn(`Supabase hydrate table warning (${item.spec.name}):`, item.error.message);
          continue;
        }
        fetched.set(item.spec.name, item.data);
      }

      // Abort mirror replacement if any core table failed to fetch so we never serve partial/empty state
      if (coreTableErrors.length > 0) {
        lastSyncWarnings = warnings;
        return false;
      }

      const remoteHasCoreData =
        (fetched.get('users')?.length || 0) > 0 ||
        (fetched.get('admin_users')?.length || 0) > 0 ||
        (fetched.get('demo_activities')?.length || 0) > 0 ||
        (fetched.get('transactions')?.length || 0) > 0;

      if (remoteHasCoreData) {
        db.exec('PRAGMA foreign_keys = OFF');
        db.exec('BEGIN IMMEDIATE');
        try {
          for (const spec of SYNC_TABLES) {
            if (!fetched.has(spec.name)) continue;
            const rows = fetched.get(spec.name) || [];
            // Mirror remote completely: clear local table so stale/phantom IDs can never linger
            db.prepare(`DELETE FROM "${spec.name}"`).run();

            if (rows.length > 0) {
              const boolSet = new Set(spec.boolCols || []);
              const defaultEmptySet = new Set(spec.defaultEmptyCols || []);
              const placeholders = spec.columns.map(() => '?').join(', ');
              const colList = spec.columns.map((c) => `"${c}"`).join(', ');
              const stmt = db.prepare(
                `INSERT INTO "${spec.name}" (${colList}) VALUES (${placeholders})`
              );

              for (const rawRow of rows) {
                const row = decodeLegacyChimeRow(spec.name, rawRow);
                const values = spec.columns.map((col) => {
                  const val = toSqliteValue(row[col], boolSet.has(col));
                  if (val === null && defaultEmptySet.has(col)) return '';
                  return val;
                });
                stmt.run(...values);
              }
            }
            syncSqliteSequence(db, spec.name);
          }
          db.exec('COMMIT');
        } catch (err) {
          try {
            db.exec('ROLLBACK');
          } catch {
            // ignore
          }
          throw err;
        } finally {
          db.exec('PRAGMA foreign_keys = ON');
        }
      } else {
        // Brand-new empty Supabase project: seed initial defaults from local SQLite
        for (const spec of SYNC_TABLES) {
          if (!fetched.has(spec.name)) continue;
          const localRows = db.prepare(`SELECT * FROM "${spec.name}" ORDER BY id ASC`).all() as Array<
            Record<string, unknown>
          >;
          if (localRows.length > 0) {
            const warn = await upsertTableResilient(client, spec, localRows);
            if (warn) warnings.push(warn);
          }
        }
      }

      lastSyncWarnings = warnings;
      lastHydratedAt = Date.now();
      return true;
    } catch (err) {
      console.warn('Supabase hydration warning:', err instanceof Error ? err.message : err);
      return false;
    }
  });
}

export async function lookupSessionInSupabase(
  db: DatabaseSync,
  tokenHash: string,
  expectedType: 'client' | 'admin'
): Promise<{ subject_id: number; subject_email: string } | null> {
  const client = getSupabaseAdminClient();
  if (!client) return null;
  try {
    const nowIso = new Date().toISOString();
    const { data, error } = await client
      .from('sessions')
      .select('id, token_hash, subject_type, subject_id, subject_email, expires_at, created_at')
      .eq('token_hash', tokenHash)
      .eq('subject_type', expectedType)
      .gt('expires_at', nowIso)
      .maybeSingle();

    if (error || !data) return null;

    db.prepare(
      `INSERT OR REPLACE INTO sessions (id, token_hash, subject_type, subject_id, subject_email, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      Number(data.id),
      String(data.token_hash),
      String(data.subject_type),
      Number(data.subject_id),
      String(data.subject_email),
      String(data.expires_at),
      String(data.created_at)
    );

    return {
      subject_id: Number(data.subject_id),
      subject_email: String(data.subject_email),
    };
  } catch {
    return null;
  }
}

// ---------- ATOMIC DIRTY-ROW DELTA SYNC ----------

export type DatabaseSnapshot = Map<string, Map<number, { row: Record<string, unknown>; sig: string }>>;

export function captureLocalSnapshot(db: DatabaseSync): DatabaseSnapshot {
  const snapshot: DatabaseSnapshot = new Map();
  for (const spec of SYNC_TABLES) {
    const rows = db.prepare(`SELECT * FROM "${spec.name}" ORDER BY id ASC`).all() as Array<Record<string, unknown>>;
    const tableMap = new Map<number, { row: Record<string, unknown>; sig: string }>();
    for (const row of rows) {
      const id = Number(row.id);
      const clone: Record<string, unknown> = { ...row };
      const sig = JSON.stringify(toPgRow(clone, spec));
      tableMap.set(id, { row: clone, sig });
    }
    snapshot.set(spec.name, tableMap);
  }
  return snapshot;
}

export function restoreLocalSnapshot(db: DatabaseSync, snapshot: DatabaseSnapshot): void {
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const spec of SYNC_TABLES) {
      const tableMap = snapshot.get(spec.name);
      if (!tableMap) continue;
      db.prepare(`DELETE FROM "${spec.name}"`).run();
      const boolSet = new Set(spec.boolCols || []);
      const placeholders = spec.columns.map(() => '?').join(', ');
      const colList = spec.columns.map((c) => `"${c}"`).join(', ');
      const stmt = db.prepare(`INSERT INTO "${spec.name}" (${colList}) VALUES (${placeholders})`);
      for (const entry of tableMap.values()) {
        const values = spec.columns.map((col) => toSqliteValue(entry.row[col], boolSet.has(col)));
        stmt.run(...values);
      }
      syncSqliteSequence(db, spec.name);
    }
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
}

function remapUserIdInLocalSqlite(db: DatabaseSync, oldUserId: number, newUserId: number): void {
  if (oldUserId === newUserId) return;
  db.exec('PRAGMA foreign_keys = OFF');
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(`UPDATE users SET id = ? WHERE id = ?`).run(newUserId, oldUserId);
    const childTables = [
      'transactions',
      'loading_requests',
      'withdrawal_requests',
      'notifications',
      'account_notes',
      'password_reset_tokens',
      'password_recovery_requests',
      'withdrawal_fee_payments',
      'admin_contact_inquiries',
      'chat_threads',
      'chat_messages',
    ];
    for (const table of childTables) {
      db.prepare(`UPDATE "${table}" SET user_id = ? WHERE user_id = ?`).run(newUserId, oldUserId);
    }
    db.prepare(`UPDATE admin_activity_logs SET target_user_id = ? WHERE target_user_id = ?`).run(newUserId, oldUserId);
    db.prepare(`UPDATE sessions SET subject_id = ? WHERE subject_type = 'client' AND subject_id = ?`).run(
      newUserId,
      oldUserId
    );
    syncSqliteSequence(db, 'users');
    db.exec('COMMIT');
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    throw err;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
}

async function insertRowNonDestructive(
  client: SupabaseClient,
  spec: TableSpec,
  row: Record<string, unknown>,
  omittedCols: Set<string>
): Promise<{ ok: boolean; assignedId: number; warning?: string; error?: string }> {
  const localId = Number(row.id);

  if (spec.name === 'platform_settings') {
    let error: { message?: string; code?: string } | null = null;
    for (let guard = 0; guard < 4; guard++) {
      const prepared = packLegacyPlatformSettingsRow(row, omittedCols);
      const payload = toPgRow(prepared, spec, omittedCols);
      ({ error } = await client.from(spec.name).upsert([payload], { onConflict: 'id' }));
      if (!error) return { ok: true, assignedId: localId };
      const missingColMatch = (error.message || '').match(/Could not find the '([^']+)' column/i);
      if ((error.code === 'PGRST204' || missingColMatch) && missingColMatch?.[1]) {
        omittedCols.add(missingColMatch[1]);
        continue;
      }
      break;
    }
    return { ok: false, assignedId: localId, error: error?.message || 'platform_settings upsert failed' };
  }

  if (spec.name === 'chat_threads') {
    const noIdCols = new Set(omittedCols);
    noIdCols.add('id');
    const payload = toPgRow(row, spec, noIdCols);
    const { data, error } = await client
      .from(spec.name)
      .upsert([payload], { onConflict: 'user_id' })
      .select('id')
      .single();
    if (!error && data) return { ok: true, assignedId: Number(data.id) };
    return { ok: false, assignedId: localId, error: error?.message || 'chat_threads upsert failed' };
  }

  let activeRow = row;
  const tryInsert = async (explicitId: number) => {
    const payload = toPgRow({ ...activeRow, id: explicitId }, spec, omittedCols);
    return client.from(spec.name).insert(payload).select('id').single();
  };

  let warning: string | undefined;
  let { data, error } = await tryInsert(localId);

  if (error) {
    const missingColMatch = (error.message || '').match(/Could not find the '([^']+)' column/i);
    if ((error.code === 'PGRST204' || missingColMatch) && missingColMatch?.[1]) {
      omittedCols.add(missingColMatch[1]);
      warning = `Remote table "${spec.name}" is missing column "${missingColMatch[1]}".`;
      ({ data, error } = await tryInsert(localId));
    }
  }

  if (error && error.code === '23514') {
    const fallbackRow = applyLegacyChimeConstraintFallback(spec.name, activeRow);
    if (fallbackRow) {
      activeRow = fallbackRow;
      ({ data, error } = await tryInsert(localId));
    }
  }

  // Handle unique violations cleanly without overwriting unrelated rows
  if (error && error.code === '23505') {
    const errText = `${error.message || ''} ${error.details || ''}`.toLowerCase();
    const isPkeyCollision = errText.includes('_pkey') || errText.includes('(id)=') || !spec.naturalConflict;

    if (!isPkeyCollision && spec.naturalConflict) {
      const natCols = new Set(omittedCols);
      natCols.add('id');
      const natPayload = toPgRow(activeRow, spec, natCols);
      const natRes = await client
        .from(spec.name)
        .upsert([natPayload], { onConflict: spec.naturalConflict })
        .select('id')
        .single();
      if (!natRes.error && natRes.data) {
        return { ok: true, assignedId: Number(natRes.data.id), warning };
      }
      return { ok: false, assignedId: localId, warning, error: natRes.error?.message || error.message };
    }

    // Concurrent insert on another Lambda claimed localId: allocate next safe MAX(id) + 1
    let candidateId = localId;
    for (let attempt = 0; attempt < 8; attempt++) {
      const { data: maxRow } = await client
        .from(spec.name)
        .select('id')
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();
      const remoteMax = Number(maxRow?.id || 0);
      candidateId = Math.max(remoteMax + 1, candidateId + 1);
      const retry = await tryInsert(candidateId);
      if (!retry.error && retry.data) {
        return { ok: true, assignedId: Number(retry.data.id), warning };
      }
      if (retry.error?.code !== '23505') {
        return {
          ok: false,
          assignedId: localId,
          warning,
          error: retry.error?.message || 'Insert retry failed',
        };
      }
      const retryText = `${retry.error?.message || ''} ${retry.error?.details || ''}`.toLowerCase();
      if (!(retryText.includes('_pkey') || retryText.includes('(id)=')) && spec.naturalConflict) {
        const natCols = new Set(omittedCols);
        natCols.add('id');
        const natPayload = toPgRow(activeRow, spec, natCols);
        const natRes = await client
          .from(spec.name)
          .upsert([natPayload], { onConflict: spec.naturalConflict })
          .select('id')
          .single();
        if (!natRes.error && natRes.data) {
          return { ok: true, assignedId: Number(natRes.data.id), warning };
        }
        return { ok: false, assignedId: localId, warning, error: natRes.error?.message || retry.error.message };
      }
    }
    return { ok: false, assignedId: localId, warning, error: 'Failed to allocate unique ID in Supabase after retries.' };
  }

  if (error || !data) {
    return {
      ok: false,
      assignedId: localId,
      warning,
      error: error?.message || `Insert into ${spec.name} failed`,
    };
  }

  return { ok: true, assignedId: Number(data.id), warning };
}

async function updateRowTargeted(
  client: SupabaseClient,
  spec: TableSpec,
  row: Record<string, unknown>,
  omittedCols: Set<string>
): Promise<{ ok: boolean; warning?: string; error?: string }> {
  const noIdCols = new Set(omittedCols);
  noIdCols.add('id');
  const rowId = Number(row.id);
  let activeRow = row;

  const runUpdate = async (byNaturalOnly = false) => {
    const prepared = spec.name === 'platform_settings' ? packLegacyPlatformSettingsRow(activeRow, omittedCols) : activeRow;
    const payload = toPgRow(prepared, spec, noIdCols);
    let query = client.from(spec.name).update(payload);
    if (!byNaturalOnly) {
      query = query.eq('id', rowId);
      if (spec.naturalConflict && spec.naturalConflict === 'reference' && activeRow.reference) {
        query = query.eq('reference', String(activeRow.reference));
      }
    } else if (spec.naturalConflict && activeRow[spec.naturalConflict] !== undefined) {
      query = query.eq(spec.naturalConflict, activeRow[spec.naturalConflict]);
    }
    return query.select('id');
  };

  let warning: string | undefined;
  let { data, error } = await runUpdate(false);

  for (let guard = 0; guard < 4 && error; guard++) {
    const missingColMatch = (error.message || '').match(/Could not find the '([^']+)' column/i);
    if ((error.code === 'PGRST204' || missingColMatch) && missingColMatch?.[1]) {
      omittedCols.add(missingColMatch[1]);
      noIdCols.add(missingColMatch[1]);
      warning = `Remote table "${spec.name}" is missing column "${missingColMatch[1]}".`;
      ({ data, error } = await runUpdate(false));
    } else {
      break;
    }
  }

  if (error && error.code === '23514') {
    const fallbackRow = applyLegacyChimeConstraintFallback(spec.name, activeRow);
    if (fallbackRow) {
      activeRow = fallbackRow;
      ({ data, error } = await runUpdate(false));
    }
  }

  if (error) {
    return { ok: false, warning, error: error.message };
  }

  if (!data || data.length === 0) {
    if (spec.naturalConflict && activeRow[spec.naturalConflict] !== undefined) {
      const natRes = await runUpdate(true);
      if (!natRes.error && natRes.data && natRes.data.length > 0) {
        return { ok: true, warning };
      }
    }
    // Row not present remotely yet — insert it cleanly
    const ins = await insertRowNonDestructive(client, spec, activeRow, omittedCols);
    return { ok: ins.ok, warning: ins.warning || warning, error: ins.error };
  }

  return { ok: true, warning };
}

export async function syncDatabaseDeltaToSupabase(
  db: DatabaseSync,
  beforeSnapshot: DatabaseSnapshot
): Promise<{
  ok: boolean;
  errors: string[];
  warnings: string[];
  userIdRemap: Map<number, number>;
  changedCount: number;
}> {
  const userIdRemap = new Map<number, number>();
  if (!isSupabaseConfigured()) {
    return { ok: true, errors: [], warnings: [], userIdRemap, changedCount: 0 };
  }

  return runWithSupabaseLock(async () => {
    const client = getSupabaseAdminClient();
    if (!client) {
      return { ok: false, errors: ['Supabase client is not configured.'], warnings: [], userIdRemap, changedCount: 0 };
    }

    const errors: string[] = [];
    const warnings: string[] = [];
    let changedCount = 0;

    for (const spec of SYNC_TABLES) {
      const beforeMap = beforeSnapshot.get(spec.name) || new Map();
      const afterRows = db.prepare(`SELECT * FROM "${spec.name}" ORDER BY id ASC`).all() as Array<
        Record<string, unknown>
      >;

      // If an earlier new `users` row was remapped on a <50ms concurrent signup race, remap child FK references before reading diff
      if (userIdRemap.size > 0 && spec.name !== 'users') {
        for (const row of afterRows) {
          if ('user_id' in row && row.user_id !== null && userIdRemap.has(Number(row.user_id))) {
            row.user_id = userIdRemap.get(Number(row.user_id))!;
          }
          if (spec.name === 'sessions' && row.subject_type === 'client' && userIdRemap.has(Number(row.subject_id))) {
            row.subject_id = userIdRemap.get(Number(row.subject_id))!;
          }
          if (
            spec.name === 'admin_activity_logs' &&
            row.target_user_id !== null &&
            userIdRemap.has(Number(row.target_user_id))
          ) {
            row.target_user_id = userIdRemap.get(Number(row.target_user_id))!;
          }
        }
      }

      const afterIds = new Set<number>();
      const inserted: Array<Record<string, unknown>> = [];
      const updated: Array<Record<string, unknown>> = [];

      for (const row of afterRows) {
        const id = Number(row.id);
        afterIds.add(id);
        const prev = beforeMap.get(id);
        if (!prev) {
          inserted.push(row);
        } else {
          const sig = JSON.stringify(toPgRow(row, spec));
          if (sig !== prev.sig) {
            updated.push(row);
          }
        }
      }

      const deleted: Array<Record<string, unknown>> = [];
      for (const [id, entry] of beforeMap.entries()) {
        if (!afterIds.has(id)) {
          deleted.push(entry.row);
        }
      }

      if (inserted.length === 0 && updated.length === 0 && deleted.length === 0) {
        continue;
      }

      const omittedCols = new Set<string>();

      for (const row of inserted) {
        changedCount += 1;
        let res = await insertRowNonDestructive(client, spec, row, omittedCols);
        if (!res.ok) {
          await new Promise((r) => setTimeout(r, 150));
          res = await insertRowNonDestructive(client, spec, row, omittedCols);
        }
        if (res.warning) warnings.push(res.warning);
        if (!res.ok) {
          errors.push(`${spec.name} insert: ${res.error || 'failed'}`);
          continue;
        }
        const localId = Number(row.id);
        if (res.assignedId !== localId) {
          if (spec.name === 'users') {
            userIdRemap.set(localId, res.assignedId);
            remapUserIdInLocalSqlite(db, localId, res.assignedId);
          } else {
            db.exec('PRAGMA foreign_keys = OFF');
            try {
              db.prepare(`UPDATE "${spec.name}" SET id = ? WHERE id = ?`).run(res.assignedId, localId);
              syncSqliteSequence(db, spec.name);
            } finally {
              db.exec('PRAGMA foreign_keys = ON');
            }
          }
        }
      }

      for (const row of updated) {
        changedCount += 1;
        let res = await updateRowTargeted(client, spec, row, omittedCols);
        if (!res.ok) {
          await new Promise((r) => setTimeout(r, 150));
          res = await updateRowTargeted(client, spec, row, omittedCols);
        }
        if (res.warning) warnings.push(res.warning);
        if (!res.ok) {
          errors.push(`${spec.name} update: ${res.error || 'failed'}`);
        }
      }

      for (const row of deleted) {
        changedCount += 1;
        let delQuery = client.from(spec.name).delete();
        if (spec.name === 'sessions' && row.token_hash) {
          delQuery = delQuery.eq('token_hash', String(row.token_hash));
        } else {
          delQuery = delQuery.eq('id', Number(row.id));
        }
        const { error: delErr } = await delQuery;
        if (delErr) {
          errors.push(`${spec.name} delete: ${delErr.message}`);
        }
      }
    }

    lastSyncWarnings = [...warnings, ...errors];
    if (errors.length === 0) {
      lastHydratedAt = Date.now();
    } else {
      lastHydratedAt = 0;
    }

    return {
      ok: errors.length === 0,
      errors,
      warnings,
      userIdRemap,
      changedCount,
    };
  });
}

export async function syncDatabaseToSupabase(db: DatabaseSync): Promise<void> {
  if (!isSupabaseConfigured()) return;

  await runWithSupabaseLock(async () => {
    const client = getSupabaseAdminClient();
    if (!client) return;

    const warnings: string[] = [];
    for (const spec of SYNC_TABLES) {
      try {
        const localRows = db.prepare(`SELECT * FROM "${spec.name}" ORDER BY id ASC`).all() as Array<
          Record<string, unknown>
        >;
        if (localRows.length > 0) {
          const warn = await upsertTableResilient(client, spec, localRows);
          if (warn) warnings.push(warn);
        }

        if (spec.pruneMissing && spec.name !== 'sessions') {
          const localIds = new Set(localRows.map((r) => Number(r.id)));
          const { data: remoteIds, error: readErr } = await client.from(spec.name).select('id');
          if (!readErr && remoteIds) {
            const staleIds = remoteIds
              .map((r) => Number((r as { id: unknown }).id))
              .filter((id) => Number.isFinite(id) && !localIds.has(id));
            if (staleIds.length > 0) {
              await client.from(spec.name).delete().in('id', staleIds);
            }
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        warnings.push(`${spec.name}: ${msg}`);
        console.warn(`Supabase sync warning (${spec.name}):`, msg);
      }
    }
    lastSyncWarnings = warnings;
    if (warnings.length === 0) {
      lastHydratedAt = Date.now();
    }
  });
}

export async function getSupabaseSyncDiagnostics(db: DatabaseSync): Promise<{
  health: { configured: boolean; connected: boolean; reason?: string };
  warnings: string[];
  localCounts: Record<string, number>;
  remoteCounts: Record<string, number>;
}> {
  const health = await checkSupabaseHealth();
  const localCounts: Record<string, number> = {};
  const remoteCounts: Record<string, number> = {};

  for (const spec of SYNC_TABLES) {
    try {
      const row = db.prepare(`SELECT COUNT(*) AS cnt FROM "${spec.name}"`).get() as { cnt: number };
      localCounts[spec.name] = Number(row.cnt) || 0;
    } catch {
      localCounts[spec.name] = 0;
    }
  }

  const client = getSupabaseAdminClient();
  if (client && health.configured) {
    const counts = await Promise.all(
      SYNC_TABLES.map(async (spec) => {
        try {
          const { count, error } = await client.from(spec.name).select('*', { count: 'exact', head: true });
          if (error) return { name: spec.name, count: -1 };
          return { name: spec.name, count: Number(count || 0) };
        } catch {
          return { name: spec.name, count: -1 };
        }
      })
    );
    for (const item of counts) {
      remoteCounts[item.name] = item.count;
    }
  }

  return {
    health,
    warnings: [...lastSyncWarnings],
    localCounts,
    remoteCounts,
  };
}

export async function forcePushLocalToSupabase(db: DatabaseSync): Promise<{
  ok: boolean;
  warnings: string[];
  diagnostics: Awaited<ReturnType<typeof getSupabaseSyncDiagnostics>>;
}> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      warnings: ['SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured on this server.'],
      diagnostics: await getSupabaseSyncDiagnostics(db),
    };
  }
  await syncDatabaseToSupabase(db);
  const diagnostics = await getSupabaseSyncDiagnostics(db);
  return {
    ok: diagnostics.health.connected && diagnostics.warnings.length === 0,
    warnings: diagnostics.warnings,
    diagnostics,
  };
}
