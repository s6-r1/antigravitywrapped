import { discoverAntigravityData } from './discover.mjs';
import { aggregateWrappedMetrics } from './metrics.mjs';
import { parseConversationDb } from './parse-db.mjs';
import { parseAllTranscripts } from './parse-transcripts.mjs';
import { assertNoSensitiveFields } from './sanitize.mjs';

/**
 * Generates a complete, privacy-verified Antigravity Wrapped summary from local data.
 * Performs zero network calls and never reads prompt/thinking/code text.
 *
 * @param {{
 *   year?: number | 'all',
 *   dataDir?: string,
 *   timeZone?: string,
 *   redactProjects?: boolean,
 *   nowMs?: number
 * }} [options]
 */
export async function generateWrappedStats(options = {}) {
  const discovery = discoverAntigravityData({
    dataDir: options.dataDir,
  });

  if (!discovery.found) {
    const empty = aggregateWrappedMetrics({
      dbConversations: new Map(),
      transcripts: new Map(),
      year: options.year,
      timeZone: options.timeZone,
      redactProjects: options.redactProjects,
      nowMs: options.nowMs,
    });

    const payload = {
      ...empty,
      sourceStatus: {
        dataFound: false,
        sqliteAvailable: false,
        transcriptFilesScanned: 0,
        malformedLines: 0,
        skippedOversizedLines: 0,
      },
    };
    assertNoSensitiveFields(payload);
    return payload;
  }

  const [dbResult, transcriptResult] = await Promise.all([
    parseConversationDb(discovery.dbPath),
    parseAllTranscripts(discovery.transcripts),
  ]);

  const metrics = aggregateWrappedMetrics({
    dbConversations: dbResult.conversations,
    transcripts: transcriptResult.transcripts,
    year: options.year,
    timeZone: options.timeZone,
    redactProjects: options.redactProjects,
    nowMs: options.nowMs,
  });

  const payload = {
    ...metrics,
    sourceStatus: {
      dataFound: true,
      sqliteAvailable: dbResult.available,
      transcriptFilesScanned: discovery.transcripts.length,
      malformedLines: transcriptResult.malformedLines,
      skippedOversizedLines: transcriptResult.skippedOversizedLines,
    },
  };

  assertNoSensitiveFields(payload);
  return payload;
}

export { discoverAntigravityData, getCandidateDataDirs } from './discover.mjs';
export { aggregateWrappedMetrics, classifyTool, computeCodingAura, computeStreaks } from './metrics.mjs';
export { extractProjectName, extractProjectNames, createProjectRedactor, assertNoSensitiveFields } from './sanitize.mjs';
