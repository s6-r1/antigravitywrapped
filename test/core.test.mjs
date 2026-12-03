import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  assertNoSensitiveFields,
  computeCodingAura,
  computeStreaks,
  createProjectRedactor,
  discoverAntigravityData,
  extractProjectName,
  extractProjectNames,
  generateWrappedStats,
  getCandidateDataDirs,
} from '../src/core/index.mjs';
import { resolveInsideRoot } from '../src/core/discover.mjs';
import { parseTranscriptFile } from '../src/core/parse-transcripts.mjs';

test('extractProjectName strips paths and handles Windows/macOS/Linux URIs', () => {
  assert.equal(extractProjectName('file:///c%3A/Users/dev/Projects/My%20App'), 'My App');
  assert.equal(extractProjectName('file:///Users/dev/code/orbital-ui/'), 'orbital-ui');
  assert.equal(extractProjectName('C:\\Users\\dev\\repos\\antigravity-wrapped\\'), 'antigravity-wrapped');
  assert.equal(extractProjectName('/home/dev/workspace/core'), 'core');
  assert.equal(extractProjectName('file:///c%3A/'), null);
  assert.equal(extractProjectName('C:'), null);
  assert.equal(extractProjectName('/'), null);
  assert.equal(extractProjectName(''), null);
});

test('extractProjectNames deduplicates and ignores invalid entries', () => {
  const names = extractProjectNames(
    JSON.stringify([
      'file:///c%3A/Users/dev/Alpha',
      'file:///c%3A/Users/dev/Alpha/',
      'file:///Users/dev/Beta',
      '/',
    ]),
  );
  assert.deepEqual(names, ['Alpha', 'Beta']);
});

test('createProjectRedactor assigns deterministic labels A..Z, AA..', () => {
  const redact = createProjectRedactor(true);
  assert.equal(redact('SecretClientRepo'), 'Project A');
  assert.equal(redact('AnotherRepo'), 'Project B');
  assert.equal(redact('SecretClientRepo'), 'Project A');

  for (let i = 2; i < 27; i += 1) {
    redact(`Repo_${i}`);
  }
  assert.equal(redact('Repo_26'), 'Project AA');
});

test('assertNoSensitiveFields rejects forbidden keys', () => {
  assert.doesNotThrow(() => assertNoSensitiveFields({ totals: { inputTokens: 10 }, prompts: 5 }));
  assert.throws(() => assertNoSensitiveFields({ nested: { thinking: 'secret' } }), /forbidden key/);
  assert.throws(() => assertNoSensitiveFields({ items: [{ args: { cmd: 'ls' } }] }), /forbidden key/);
  assert.throws(() => assertNoSensitiveFields({ prompts: ['raw prompt text'] }), /forbidden key/);
});

test('computeStreaks handles DST-safe consecutive days and resets', () => {
  const { longestStreak, currentStreak } = computeStreaks(
    ['2026-03-07', '2026-03-08', '2026-03-09', '2026-03-11', '2026-03-12'],
    '2026-03-13',
  );
  assert.equal(longestStreak, 3);
  assert.equal(currentStreak, 2);

  const stale = computeStreaks(['2026-01-01', '2026-01-02'], '2026-01-10');
  assert.equal(stale.longestStreak, 2);
  assert.equal(stale.currentStreak, 0);
});

test('getCandidateDataDirs covers Windows, macOS, Linux, and env overrides', () => {
  const winDirs = getCandidateDataDirs({
    platform: 'win32',
    homeDir: 'C:\\Users\\alice',
    env: { APPDATA: 'C:\\Users\\alice\\AppData\\Roaming', ANTIGRAVITY_HOME: 'D:\\AgHome' },
  });
  assert.ok(winDirs.some((d) => d.includes('AgHome')));
  assert.ok(winDirs.some((d) => d.includes('.gemini')));

  const macDirs = getCandidateDataDirs({
    platform: 'darwin',
    homeDir: '/Users/alice',
    env: {},
  });
  assert.ok(macDirs.some((d) => d.includes('Application Support')));
});

test('resolveInsideRoot blocks path traversal outside root', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agw-root-'));
  const inside = path.join(tmp, 'brain');
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'agw-outside-'));
  fs.mkdirSync(inside);

  try {
    const realRoot = fs.realpathSync(tmp);
    assert.ok(resolveInsideRoot(realRoot, inside));
    assert.equal(resolveInsideRoot(realRoot, outside), null);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});

test('parseTranscriptFile streams malformed and oversized lines safely', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agw-stream-'));
  const filePath = path.join(tmp, 'transcript.jsonl');
  const lines = [
    JSON.stringify({
      created_at: '2026-05-10T14:00:00Z',
      type: 'USER_INPUT',
      source: 'USER_EXPLICIT',
      content: 'CANARY_SHOULD_NOT_BE_READ',
    }),
    '{broken json line',
    JSON.stringify({
      created_at: '2026-05-10T14:01:00Z',
      type: 'PLANNER_RESPONSE',
      source: 'MODEL',
      input_tokens: 1000,
      cache_read_tokens: 3000,
      output_tokens: 250,
      thinking: 'CANARY_THINKING_SECRET',
      tool_calls: [{ name: 'run_command', args: { CommandLine: 'CANARY_CMD_SECRET' } }],
    }),
    JSON.stringify({
      created_at: '2026-05-10T14:02:00Z',
      type: 'PLANNER_RESPONSE',
      content: 'x'.repeat(4000),
    }),
  ];
  fs.writeFileSync(filePath, lines.join('\n'), 'utf8');

  try {
    const res = await parseTranscriptFile(filePath, { maxLineBytes: 1024 });
    assert.equal(res.events.length, 2);
    assert.equal(res.malformedLines, 1);
    assert.equal(res.skippedOversizedLines, 1);
    assert.equal(res.events[1].toolNames[0], 'run_command');
    const serialized = JSON.stringify(res);
    assert.ok(!serialized.includes('CANARY_'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('generateWrappedStats aggregates synthetic workspace + SQLite without leaking secrets', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agw-e2e-'));
  const conv1Dir = path.join(tmp, 'brain', 'conv-1', '.system_generated', 'logs');
  const conv2Dir = path.join(tmp, 'brain', 'conv-2', '.system_generated', 'logs');
  fs.mkdirSync(conv1Dir, { recursive: true });
  fs.mkdirSync(conv2Dir, { recursive: true });

  // Create synthetic SQLite DB if node:sqlite is available
  let sqliteAvailable = false;
  try {
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(path.join(tmp, 'conversation_summaries.db'));
    db.exec(`
      CREATE TABLE conversation_summaries (
        conversation_id TEXT PRIMARY KEY,
        title TEXT NOT NULL DEFAULT "",
        preview TEXT NOT NULL DEFAULT "",
        step_count INTEGER NOT NULL DEFAULT 0,
        last_modified_time TEXT NOT NULL,
        workspace_uris TEXT NOT NULL,
        parent_conversation_id TEXT NOT NULL DEFAULT "",
        nesting_depth INTEGER NOT NULL DEFAULT 0,
        agent_name TEXT NOT NULL DEFAULT "",
        killed INTEGER NOT NULL DEFAULT 0,
        last_user_input_time TEXT NOT NULL,
        raw_summary BLOB
      );
    `);
    db.prepare(
      `INSERT INTO conversation_summaries
       (conversation_id, title, preview, step_count, last_modified_time, workspace_uris, parent_conversation_id, nesting_depth, agent_name, killed, last_user_input_time, raw_summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'conv-1',
      'CANARY_DB_TITLE_SECRET',
      'CANARY_DB_PREVIEW_SECRET',
      12,
      '2026-06-15 23:10:00.000000+00:00',
      '["file:///c%3A/Users/CANARY_USERNAME/Projects/SecretClientApp"]',
      '',
      0,
      'main',
      0,
      '2026-06-15 23:00:00.000000+00:00',
      Buffer.from('CANARY_RAW_BLOB'),
    );
    db.prepare(
      `INSERT INTO conversation_summaries
       (conversation_id, title, preview, step_count, last_modified_time, workspace_uris, parent_conversation_id, nesting_depth, agent_name, killed, last_user_input_time, raw_summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      'conv-2',
      'CANARY_SUB_TITLE',
      'CANARY_SUB_PREVIEW',
      4,
      '2026-06-16 00:15:00.000000+00:00',
      '["file:///Users/CANARY_MAC_USER/code/OpenTool"]',
      'conv-1',
      2,
      'research',
      0,
      '2026-06-16 00:05:00.000000+00:00',
      Buffer.from('CANARY_RAW_BLOB_2'),
    );
    db.close();
    sqliteAvailable = true;
  } catch {
    sqliteAvailable = false;
  }

  fs.writeFileSync(
    path.join(conv1Dir, 'transcript.jsonl'),
    [
      JSON.stringify({
        created_at: '2026-06-15T23:00:00Z',
        type: 'USER_INPUT',
        source: 'USER_EXPLICIT',
        content: 'CANARY_PROMPT_SECRET_KEY_12345',
      }),
      JSON.stringify({
        created_at: '2026-06-15T23:01:00Z',
        type: 'PLANNER_RESPONSE',
        source: 'MODEL',
        input_tokens: 1000,
        cache_read_tokens: 4000,
        output_tokens: 500,
        thinking: 'CANARY_THOUGHT_SECRET',
        tool_calls: [
          { name: 'edit_file', args: { Target: 'CANARY_CODE_SECRET' } },
          { name: 'run_command', args: { CommandLine: 'CANARY_ENV_TOKEN' } },
        ],
      }),
      JSON.stringify({
        created_at: '2025-12-31T10:00:00Z',
        type: 'USER_INPUT',
        source: 'USER_EXPLICIT',
        content: 'Old year prompt',
      }),
    ].join('\n'),
    'utf8',
  );

  fs.writeFileSync(
    path.join(conv2Dir, 'transcript.jsonl'),
    [
      JSON.stringify({
        created_at: '2026-06-16T00:05:00Z',
        type: 'USER_INPUT',
        source: 'USER_EXPLICIT',
        content: 'CANARY_SUBAGENT_PROMPT',
      }),
      JSON.stringify({
        created_at: '2026-06-16T00:06:00Z',
        type: 'PLANNER_RESPONSE',
        source: 'MODEL',
        input_tokens: 500,
        cache_read_tokens: 1500,
        output_tokens: 200,
        tool_calls: [{ name: 'read_file', args: { Path: '/etc/passwd' } }],
      }),
    ].join('\n'),
    'utf8',
  );

  try {
    const stats = await generateWrappedStats({
      dataDir: tmp,
      year: 2026,
      timeZone: 'UTC',
      redactProjects: false,
      nowMs: Date.parse('2026-06-16T12:00:00Z'),
    });

    assert.equal(stats.sourceStatus.dataFound, true);
    assert.equal(stats.sourceStatus.transcriptFilesScanned, 2);
    assert.equal(stats.totals.sessions, 2);
    assert.equal(stats.totals.userPrompts, 2);
    assert.equal(stats.totals.inputTokens, 1500);
    assert.equal(stats.totals.cacheReadTokens, 5500);
    assert.equal(stats.totals.outputTokens, 700);
    assert.equal(stats.totals.totalTokens, 7700);
    assert.equal(stats.totals.cacheHitRate, 78.6);
    assert.equal(stats.totals.totalToolCalls, 3);
    assert.equal(stats.activity.longestStreak, 2);
    assert.equal(stats.activity.currentStreak, 2);
    assert.deepEqual(stats.availableYears, [2026, 2025]);

    if (sqliteAvailable) {
      assert.equal(stats.totals.subagentSessions, 1);
      assert.equal(stats.totals.maxNestingDepth, 2);
      assert.equal(stats.aura.id, 'swarm-conductor');
      assert.deepEqual(
        stats.topProjects.map((p) => p.name).sort(),
        ['OpenTool', 'SecretClientApp'],
      );
    }

    const serialized = JSON.stringify(stats);
    assert.ok(!serialized.includes('CANARY_'), 'No canary secret or username may appear in output');

    // Also verify project redaction mode
    const redactedStats = await generateWrappedStats({
      dataDir: tmp,
      year: 2026,
      timeZone: 'UTC',
      redactProjects: true,
    });
    const redactedSerialized = JSON.stringify(redactedStats);
    assert.ok(!redactedSerialized.includes('SecretClientApp'));
    assert.ok(!redactedSerialized.includes('OpenTool'));
    if (sqliteAvailable) {
      assert.ok(redactedStats.topProjects.every((p) => /^Project [A-Z]+$/.test(p.name)));
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('computeCodingAura returns expected personas', () => {
  const blank = computeCodingAura({
    totalPrompts: 0,
    totalTokens: 0,
    cacheHitRate: 0,
    subagentSessions: 0,
    maxNestingDepth: 0,
    hourlyPrompts: new Array(24).fill(0),
    categoryCounts: new Map(),
    totalToolCalls: 0,
  });
  assert.equal(blank.id, 'blank-canvas');

  const nightHours = new Array(24).fill(0);
  nightHours[23] = 8;
  nightHours[14] = 2;
  const night = computeCodingAura({
    totalPrompts: 10,
    totalTokens: 5000,
    cacheHitRate: 40,
    subagentSessions: 0,
    maxNestingDepth: 0,
    hourlyPrompts: nightHours,
    categoryCounts: new Map(),
    totalToolCalls: 0,
  });
  assert.equal(night.id, 'night-owl');
});
