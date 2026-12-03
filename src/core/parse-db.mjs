import { extractProjectNames, sanitizeLabel } from './sanitize.mjs';

const SAFE_COLUMNS_SQL = `
  SELECT
    conversation_id,
    workspace_uris,
    step_count,
    last_modified_time,
    last_user_input_time,
    parent_conversation_id,
    nesting_depth,
    agent_name,
    killed
  FROM conversation_summaries
`;

/**
 * Parses timestamps from SQLite (`2026-08-30 20:36:39.5361938+00:00` or ISO 8601).
 * Returns epoch milliseconds or null if invalid.
 * @param {unknown} raw
 * @returns {number | null}
 */
export function parseFlexibleTimestamp(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Normalize "YYYY-MM-DD HH:MM:SS.1234567+00:00" -> ISO with millisecond precision.
  const normalized = trimmed
    .replace(' ', 'T')
    .replace(/(\.\d{3})\d+/, '$1');

  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Reads non-sensitive conversation metadata from conversation_summaries.db in read-only mode.
 * Never selects `title`, `preview`, or `raw_summary`.
 * Gracefully degrades if `node:sqlite` is unavailable (e.g. Node 20).
 * @param {string | null} dbPath
 * @returns {Promise<{
 *   available: boolean,
 *   conversations: Map<string, {
 *     conversationId: string,
 *     projects: string[],
 *     stepCount: number,
 *     lastModifiedMs: number | null,
 *     lastUserInputMs: number | null,
 *     parentConversationId: string | null,
 *     nestingDepth: number,
 *     agentName: string | null,
 *     killed: boolean
 *   }>
 * }>}
 */
export async function parseConversationDb(dbPath) {
  const conversations = new Map();
  if (!dbPath) {
    return { available: false, conversations };
  }

  let sqliteModule;
  try {
    sqliteModule = await import('node:sqlite');
  } catch {
    return { available: false, conversations };
  }

  const { DatabaseSync } = sqliteModule;
  if (typeof DatabaseSync !== 'function') {
    return { available: false, conversations };
  }

  let db;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    const rows = db.prepare(SAFE_COLUMNS_SQL).all();

    for (const row of rows) {
      if (!row || typeof row.conversation_id !== 'string' || !row.conversation_id) continue;

      conversations.set(row.conversation_id, {
        conversationId: row.conversation_id,
        projects: extractProjectNames(row.workspace_uris),
        stepCount: Number.isFinite(Number(row.step_count)) ? Math.max(0, Number(row.step_count)) : 0,
        lastModifiedMs: parseFlexibleTimestamp(row.last_modified_time),
        lastUserInputMs: parseFlexibleTimestamp(row.last_user_input_time),
        parentConversationId:
          typeof row.parent_conversation_id === 'string' && row.parent_conversation_id
            ? row.parent_conversation_id
            : null,
        nestingDepth: Number.isFinite(Number(row.nesting_depth))
          ? Math.max(0, Number(row.nesting_depth))
          : 0,
        agentName: sanitizeLabel(row.agent_name, 48) || null,
        killed: Boolean(row.killed),
      });
    }

    return { available: true, conversations };
  } catch {
    return { available: false, conversations };
  } finally {
    try {
      db?.close();
    } catch {
      // Ignore close errors on read-only handle.
    }
  }
}
