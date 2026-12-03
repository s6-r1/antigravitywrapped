# Security & Privacy Policy

Antigravity Wrapped is built on a **strict local-first, zero-network, metadata-only** architecture.

## Privacy Guarantees

1. **Zero Network Calls in Core:** The core engine (`src/core/`) uses only Node.js built-in filesystem, path, readline, and read-only SQLite APIs. It never imports `http`, `https`, `net`, `dgram`, `tls`, or `fetch`.
2. **Metadata-Only Ingestion:**
   - From `transcript.jsonl`, the parser reads only `created_at`, `type`, `source`, `input_tokens`, `cache_read_tokens`, `output_tokens`, and `tool_calls[].name`.
   - It **never** reads or retains `content`, `thinking`, or `tool_calls[].args`.
   - From `conversation_summaries.db`, the parser reads only `conversation_id`, `workspace_uris`, `step_count`, `last_modified_time`, `last_user_input_time`, `parent_conversation_id`, `nesting_depth`, `agent_name`, and `killed`.
   - It **never** selects `title`, `preview`, or `raw_summary`.
3. **Path Stripping & Redaction:** Full filesystem paths are stripped down to the project folder basename before aggregation. Users can also enable `--redact` (or the UI toggle) to anonymize project names (`Project A`, `Project B`, ...).
4. **Read-Only Access:** Local databases and logs are opened read-only and are never modified.
5. **No Runtime Dependencies:** The core engine has zero third-party npm dependencies to minimize supply-chain exposure.
