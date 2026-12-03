const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/g;
const DRIVE_ONLY_RE = /^[a-zA-Z]:$/;
const FORBIDDEN_OUTPUT_KEYS = new Set([
  'content',
  'thinking',
  'preview',
  'title',
  'raw_summary',
  'rawSummary',
  'args',
  'user_body',
  'agent_body',
  'workspace_uris',
  'workspaceUris',
]);

/**
 * Normalizes a string to a safe single-line label without control characters.
 * @param {unknown} value
 * @param {number} [maxLen=80]
 * @returns {string}
 */
export function sanitizeLabel(value, maxLen = 80) {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(CONTROL_CHARS_RE, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

/**
 * Extracts only the final project folder basename from a file URI or OS path.
 * Full paths, usernames, and drive letters are discarded.
 * @param {unknown} rawUriOrPath
 * @returns {string | null}
 */
export function extractProjectName(rawUriOrPath) {
  if (typeof rawUriOrPath !== 'string') return null;
  let candidate = rawUriOrPath.trim();
  if (!candidate) return null;

  if (candidate.startsWith('file://')) {
    try {
      const parsed = new URL(candidate);
      candidate = parsed.pathname || '';
    } catch {
      candidate = candidate.replace(/^file:\/\//i, '');
    }
  }

  try {
    candidate = decodeURIComponent(candidate);
  } catch {
    // Keep partially decoded value if malformed % encoding appears.
  }

  // Normalize Windows & POSIX separators and drop trailing slashes.
  candidate = candidate.replace(/\\/g, '/').replace(/\/+$/, '');

  // Strip leading slash before Windows drive letter (e.g. /c:/Users/...).
  if (/^\/[a-zA-Z]:/.test(candidate)) {
    candidate = candidate.slice(1);
  }

  if (!candidate || candidate === '/' || DRIVE_ONLY_RE.test(candidate)) {
    return null;
  }

  const segments = candidate.split('/').filter(Boolean);
  if (segments.length === 0) return null;

  const base = sanitizeLabel(segments[segments.length - 1], 80);
  if (!base || base === '.' || base === '..' || DRIVE_ONLY_RE.test(base)) {
    return null;
  }

  return base;
}

/**
 * Parses a workspace_uris column (JSON array or single string) into deduplicated
 * project folder basenames.
 * @param {unknown} rawWorkspaceUris
 * @returns {string[]}
 */
export function extractProjectNames(rawWorkspaceUris) {
  if (!rawWorkspaceUris) return [];

  let items = [];
  if (Array.isArray(rawWorkspaceUris)) {
    items = rawWorkspaceUris;
  } else if (typeof rawWorkspaceUris === 'string') {
    const trimmed = rawWorkspaceUris.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) items = parsed;
      } catch {
        items = [trimmed];
      }
    } else {
      items = [trimmed];
    }
  }

  const seen = new Set();
  const names = [];
  for (const item of items) {
    const name = extractProjectName(item);
    if (name && !seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
  }
  return names;
}

/**
 * Converts a 0-based index into alphabetical label (A, B, ..., Z, AA, AB...).
 * @param {number} index
 * @returns {string}
 */
function indexToAlpha(index) {
  let n = index;
  let label = '';
  while (n >= 0) {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

/**
 * Creates a deterministic project name redactor for privacy-safe sharing.
 * @param {boolean} enabled
 * @returns {(projectName: string) => string}
 */
export function createProjectRedactor(enabled) {
  if (!enabled) {
    return (name) => sanitizeLabel(name, 80) || 'Unnamed Project';
  }

  const map = new Map();
  return (name) => {
    const key = sanitizeLabel(name, 80) || 'Unnamed Project';
    if (!map.has(key)) {
      map.set(key, `Project ${indexToAlpha(map.size)}`);
    }
    return map.get(key);
  };
}

/**
 * Runtime defense-in-depth check ensuring no forbidden raw-text keys exist
 * anywhere in the returned Wrapped stats payload.
 * @param {unknown} payload
 * @throws {Error}
 */
export function assertNoSensitiveFields(payload) {
  const visited = new Set();

  function walk(node, path) {
    if (node === null || typeof node !== 'object') return;
    if (visited.has(node)) return;
    visited.add(node);

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i += 1) {
        walk(node[i], `${path}[${i}]`);
      }
      return;
    }

    for (const [key, value] of Object.entries(node)) {
      const isForbiddenPromptText =
        (key === 'prompt' || key === 'prompts') && typeof value !== 'number';
      if (FORBIDDEN_OUTPUT_KEYS.has(key) || isForbiddenPromptText) {
        throw new Error(`Security invariant violated: forbidden key "${key}" at ${path}`);
      }
      walk(value, `${path}.${key}`);
    }
  }

  walk(payload, 'root');
}
