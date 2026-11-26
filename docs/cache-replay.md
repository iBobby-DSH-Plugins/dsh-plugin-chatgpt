# SIWC history and cache repair

This provider stays inside DSH: the host owns the agent loop, durable messages,
tools, compaction, and usage projections. The plugin owns OAuth, account model
discovery, Responses serialization, and its opaque replay envelope.

## Problems and changes

1. The old converter split messages and tool traffic, then appended all tools
   after all prose. Appending commentary therefore inserted content before
   previously sent tool results. One ordered message/block traversal now emits
   developer instructions, assistant text, calls, and results in place.
2. Stream parsing discarded output-item boundaries, IDs, phases, and encrypted
   reasoning. Native item IDs identify blocks; output indexes determine order
   when supplied. Missing indexes never become zero. Indexed gaps are buffered
   so an earlier item can still precede them in DSH's first-seen block order.
   Item-done events supply native replay data. Partial/reordered terminal arrays
   backfill metadata by ID; positions are used for new display items only after
   agreement with all observed positions and content. Unmatched/conflicting
   snapshots cannot overwrite a different block or throw away a completed turn.
   SIWC's `output: []` never erases previously received complete items.
   Structurally complete done-only messages lacking both index and ID retain
   their text in arrival order; no identity is invented. Malformed message items
   missing `role: "assistant"` or a supported `content` array are ignored, while
   any text already received through deltas remains visible. Tests cover both
   paths through the decoder and real DSH assembler.
3. DSH stores that data through the standard `finish.replayState` envelope.
   Each visible block has a fingerprint. Changed content, removed blocks, unknown
   envelope versions, different accounts/endpoints/providers/models, and foreign
   adapters fall back to visible history. Partial/failed responses do not claim
   reusable native state. Missing reasoning summaries are accepted, with
   `content` or streamed previews used for display. Requests supply the required
   empty summary array when absent. Unavailable ciphertext or reasoning IDs
   disable the entire native replay, including linked native call item IDs.
4. System/developer messages retain their instruction role. The resolved model
   advertises `systemPromptUpdate: "in-history"`, allowing DSH to append updates
   at their original positions. Tools remain in host-provided order.
5. A stable 64-character hash scopes `prompt_cache_key` and the `session_id`
   header to a local authorization namespace, client registration, endpoint,
   provider, session, and purpose (agent and compaction share one purpose group). The manager creates a fresh random namespace
   on adoption, even if a caller supplies the same client ID, subject, or email.
   Refresh and restart preserve it; reauthorization replaces it. Tokens, email
   addresses, and synthetic account labels are never used as replay identities.
   Sessionless calls omit cache identifiers. Missing/invalid namespaces disable
   both native replay and these identifiers until the credential is managed.
6. The Models page selects a fixed context budget per model: 1M, 800k, 500k,
   or 300k. Saved choices override exact `modelContextWindowLimits` entries,
   then the global `contextWindowLimit`, then the model-ID default. All settings
   are read when the model is resolved. Default output reservation fits within
   half the selected budget. DSH decides when and how to compact; the adapter
   does not delete history.

## Why borrow Pi's approach

Pi 1.1.0's `openai` provider implements the public SIWC flow. Its separate
`openai-codex` provider is legacy and uses a different backend. This repair
follows the public path's ordered history, native reasoning replay, developer
roles, session identity, and omission of unsupported cache-retention controls.
It does not introduce another agent loop or replace DSH's persistence with Pi's.

- [Pi public SIWC provider](https://github.com/earendil-works/pi/blob/v1.1.0/packages/ai/src/providers/openai.ts)
- [Pi Responses conversion and replay](https://github.com/earendil-works/pi/blob/v1.1.0/packages/ai/src/api/openai-responses-shared.ts)
- [Pi request construction](https://github.com/earendil-works/pi/blob/v1.1.0/packages/ai/src/api/openai-responses.ts)
- [Official SIWC endpoint and model discovery](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)
- [SIWC route limitations](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations)
- [Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching)
- [Stateless reasoning replay](https://developers.openai.com/api/docs/guides/reasoning#preserve-reasoning-without-stored-responses)

## Compatibility and migration

The interactive token exchange already rejects missing ID tokens and absent or
empty `sub` claims. Optional subjects exist at the credential/storage seam; a
programmatic adoption previously promoted its fallback map key into that field.
The account-scope hash also included `clientId`, so a collision required the same
issued client ID. Version 0.1.11 removes reliance on either subject provenance or
positional map keys: grants get independent replay namespaces. This is local
authorization isolation, not an assertion of cryptographic OIDC identity validation.

Legacy credential records acquire and persist a namespace on first load, without
changing tokens or account selection. The auth-file version remains 1 with an
additive field. Old replay scopes no longer match. Unknown subjects stay unknown;
their local UI account keys are random and are not written back into `subject`.

The host must support DSH's `ReplayEnvelope` on the terminal finish chunk and
`systemPromptUpdate` in resolved model metadata. No DSH core change or session
format migration is required. Old sessions remain readable but cannot recover
encrypted reasoning that an earlier adapter discarded.

Corrected roles/order and the new cache identity change the initial wire prefix.
Expect a cold request after upgrading. Model switches, effort switches on routes rejecting configuration updates, context compaction,
tool changes, account changes, and normal cache expiry can still reduce reuse.
The context budget does not impose a spending cap; SIWC rejects
`max_output_tokens`. DSH computes its own compaction threshold and output
headroom from the selected budget.

Without a saved model-page choice or config override, the stable model ID
(case-insensitive) determines the budget: `astra` or `sol` selects 1,000,000;
`terra` selects 500,000; `luna` selects 300,000; all other IDs select 1,000,000.
Editable display names do not affect these defaults. Catalog refreshes do not
change the selected budget.

The four model-page choices are stored alongside model switches and names in
`models.json`. Older files remain readable without a context field. Reads do
not rewrite them. Saving a choice preserves other settings under the existing
model-operation lock; resetting models clears all three kinds of saved override.

Existing config fields remain live: `modelContextWindowLimits` entries match
exact, case-sensitive model IDs and take precedence over `contextWindowLimit`.
Their values must be safe integers of at least 1,024 tokens. A custom config
value appears by its exact number in the dropdown's descending order as a
disabled option; it remains visible until a fixed choice is saved. It cannot be
reselected from the dropdown. Resetting models removes the saved choice and
restores the current config value, or the model-ID default when config is absent.

The complete priority is saved model-page choice, per-model config, global
config, then model-ID default. Values are not clamped to catalog defaults or
maximums, even for unlisted models. These budgets are independent of Codex
settings and do not increase the service-side request limit.

The model's published total context window, catalog metadata, and effective
client budget are separate values. The official model pages list
a 1,050,000-token total window and 128,000 maximum output tokens for
[GPT-6.1 Sol](https://developers.openai.com/api/docs/models/gpt-6.1-sol) and
[GPT-6 Astra](https://developers.openai.com/api/docs/models/gpt-6-astra).
This plugin follows [Pi 1.1.0's explicit override precedence](https://github.com/earendil-works/pi/blob/v1.1.0/packages/coding-agent/src/core/provider-composer.ts),
while using the account catalog for defaults. Pi's own defaults instead come
from its bundled catalog and pi.dev updates. Codex uses a different
[override rule](https://github.com/openai/codex/blob/rust-v0.160.1/codex-rs/models-manager/src/model_info.rs)
that clamps to `max_context_window`; this plugin does not apply that clamp.
Changing a client budget does not change the service's actual request limits.
An observed 872,000 catalog value is not evidence that a larger HTTP request
was tried and rejected, and a one-million client budget is not a live inference
capacity test.

Tests cover different defaults in one account, catalog updates, explicit one-million
budgets above catalog maxima, missing metadata, smaller budgets, invalid values,
clearing overrides after catalog changes, per-model/global/default precedence,
exact-ID matching, and independent budgets for models missing from the catalog.

## Continuous reasoning summaries

Consecutive reasoning summaries share one DSH reasoning block. Summary text streams
immediately; completing a native reasoning item leaves the display block open.
The next consecutive item appends its non-empty summary on a new line. Summary
parts within one item use a blank line, keyed by `summary_index`, rather than
adding separators between token deltas. Text or tool output ends the reasoning
block before its own display block starts. Completion, errors, truncation and
transport interruption also close the display block. Interleaved later output
waits for the preceding reasoning item to settle so late deltas remain visible.
These are model-provided summaries, not the model's raw reasoning process.

Native item IDs, order and encrypted reasoning remain separate from display
blocks. Merged histories use replay envelope version 2 with per-item blocks;
validation checks both native items and the merged visible fingerprints. Version 1
histories remain readable with their original block boundaries. No DSH session
format migration is required.

## Tool updates and compaction calls

Resolved models advertise `toolUpdate: "in-history"`. DSH retains historical
schemas and ordered tool-addition/removal blocks; the adapter reads those
blocks against their `toolHistory` message IDs. Initial active declarations stay
in top-level `tools`. New definitions become developer-role `additional_tools`
items at the original block position, splitting surrounding text as needed.
Removed definitions stay in history; a developer instruction marks them
unavailable. Reactivating the same definition adds a developer instruction,
without duplicating its native declaration. Removal is an instruction to the
model, not a server-side revocation: DSH's admitted tool set remains the
execution authority. A changed definition under an existing name needs a new
DSH declaration series; the adapter does not silently overwrite history.

Incomplete auxiliary histories use the host-projected complete declarations
rather than claiming an old baseline. Initially deferred tools are not sent as
active baseline tools. Missing definitions for retained addition blocks fail
explicitly. These paths use DSH's projection and executor; no second tool
registry or executor is introduced. SIWC documents support for
[`additional_tools`](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations),
which is separate from its unsupported Responses `tool_search` capability.

Ordinary agent and `compaction` calls now share `prompt_cache_key` and the
`session_id` header within the same authorization, endpoint, provider and actual
session ID. Other purposes remain isolated, and forks retain distinct session
identities. Ordinary conversation keys are unchanged; upgrading changes the
compaction key. This removes a client-side routing/accounting split, not a
measured service-side cache limitation.

For a live DSH session, compact **always uses the current conversation reasoning
selection**, overriding the auxiliary call's effort, including a host-materialized
model default. The plugin looks up the agent by the actual Session ID and snapshots
`agent.model.current()` once before asynchronous request preparation; a pending
selection made without another dialogue turn is included. A different route/model
selection is not borrowed for a separately configured summarization model. An
unsupported current choice fails before provider I/O. If the current selection
omits effort, the selected model's declared default is used when available.

Examples: medium dialogue → high dialogue → compact uses high; medium dialogue
→ high dialogue → select medium without another dialogue → compact uses medium;
medium dialogue → compact uses medium. The normal conversation's effort is not
rewritten. Changing the selected effort before compact can intentionally change
the rendered prefix; this policy guarantees the chosen effort, not a cache hit.

Headless callers without a live selection reader fall back to the last effective
GPT-6 effort only when native replay and its preceding input hash/count validate.
That verified fallback also overrides an auxiliary/default effort. Edited,
truncated, foreign or old metadata is never used to guess an effort or restore
unauthorized opaque state. Callers needing a current pending selection can supply
`ChatGptAdapterOptions.readCompactionSelection`. The host still owns summary
selection, thresholds and output budgets; no extra compression request or
provider-side compaction endpoint is introduced.

Validation uses synthetic HTTP responses and the real DSH LLM runtime,
projection and assembler. The three selection scenarios are tested with a
conflicting low model default and with configuration updates accepted/refused.
It establishes wire shape, ordering, restoration, isolation and fallback behavior;
it does not establish improved live cache hit rates. SIWC acceptance and cache
impact for the new tool-update/compaction combinations still need a live run.

## Reasoning effort changes

Standard GPT-6 family requests keep the initial top-level effort (including omission) fixed. A later selection is represented by a `configuration_update` before the next user message, or after the tool results when continuing without a new user message. Switching back adds another update; prior updates remain in their original positions. The selected effort is saved locally rather than inferred from the response’s request-level reasoning field. See [OpenAI’s configuration update guidance](https://developers.openai.com/api/docs/guides/reasoning#change-reasoning-mid-conversation).

The response replay metadata carries the initial and effective efforts, update positions, and a hash/count of the serialized request input. The next request reuses these only when the latest assistant’s native replay is valid and its preceding input matches that snapshot. JSON restore and forks preserve the updates; altered, pruned, compacted, foreign-account or foreign-model histories establish a new baseline using the current selection. Metadata stores no duplicate prompt text. Old replay envelopes remain readable but cannot recover historical effort selections; their first upgraded response establishes a baseline. Unsupported model IDs keep the previous request-level behavior. No DSH core or session-format change is required.

The subscription endpoint can expose fewer capabilities than the general Responses API. On 2026-10-31, a live synthetic GPT-6.1 Sol test accepted the initial low-effort request but rejected a medium-effort `configuration_update` with `subscription_sharing_unsupported_capability` and a message to remove unsupported input items. This is a route limitation, not proof of a malformed update. The adapter retries that explicit refusal once before any stream event is exposed, removes configuration updates, and sends the current top-level effort. A successful fallback records the refusal and an input hash/count with the actual request-level effort (without configuration updates) in native replay metadata, so later calls and restores of that history do not repeat the probe. Other errors propagate unchanged; no fallback starts after streaming begins. A new session can probe again if the route gains support. The fallback preserves native output replay but cannot preserve caching across effort changes.

## Redacted request diagnostics

Request diagnostics are **on by default** for the installed Host adapter. They
write `<stateDir>/request-diagnostics.jsonl` (normally
`~/.dsh/chatgpt-subscription/request-diagnostics.jsonl`); set the plugin's live
`requestDiagnostics` config to `false` to stop diagnostic attempts and writes.
An in-flight request can then retain a start record without an end record.
Headless `ChatGptAdapter` callers provide `stateDir` for the same default;
without a state directory the adapter writes no files. No diagnostic records
are sent to the browser, a remote logger, or an LLM.

The HTTP client serializes its final prepared body once and fingerprints the
**same string passed to fetch**, after any authentication renewal or
configuration-update fallback. Each HTTP attempt has request/response/end JSONL
records joined by `attemptId`; `callId` and an attempt ordinal join retries from
one adapter call. Request records precede fetch; they show an HTTP attempt, not
proof that bytes reached the server. End outcomes distinguish wire completion,
failed/incomplete terminal events, HTTP errors, timeout, abort, early EOF and
consumer cancellation. A wire `completed` record does not override the host's
output validation or turn an invalid response into a successful turn.

Request records include SHA-256 fingerprints of the exact serialized body,
full input array, tools, reasoning and remaining settings; hashes of the actual
body `prompt_cache_key` and `session_id` header; and cumulative input-prefix
hashes. `prefixSha256[i]` is the hash of the exact serialized first `i + 1` input
items. At most 8,192 prefix hashes are retained per attempt, with explicit
`prefixesTruncated`; the full input hash and count are always retained. These
are item/byte comparisons, **not** token counts or fingerprints of OpenAI's
hidden rendered prefix.

Version 2 adds serialized body/input byte lengths, per-field hashes for known
settings, top-level and effective wire reasoning effort (after ordered
`configuration_update` items), and the update/tool counts. Effort uses a fixed
allowlist; unknown effort strings are only fingerprinted. `inputDifference`
locates the first differing or appended item with its byte length, hash and
allowlisted type/role, without its contents. It is `null` for identical inputs,
no baseline, or a difference beyond the 8,192-item comparison cap; consult
`comparison` and `prefixesTruncated` to distinguish these cases.

Within the running adapter, comparison uses the last recorded wire-completed
attempt in the same authorization/endpoint scope, provider, actual session and
purpose group. Agent/compaction share a group. It reports the matching item
prefix, whether the entire earlier input is preserved (unknown if capped), and
whether tools, reasoning, remaining settings and cache key match. Only 32 recent
baseline groups are kept in memory; after restart, eviction or disabled logging,
use retained JSONL records for offline comparison. Concurrent completions do not
replace a newer baseline with an older-started attempt. Comparison is evidence
about requests, never an assertion that OpenAI should have hit its cache.

`previousCompleted` embeds that baseline's start/completion timestamps, response
ID, request ID, usage and server fingerprints, so a nearby rotated record is
not needed just to identify its result. Its gap in milliseconds uses a monotonic
clock within the recorder. Every record carries a random `recorderId` and the
Host process ID to distinguish restarts and concurrent Hosts; baselines are
still in memory only. Response/end records include elapsed milliseconds to
headers and the first observed payload, total observed duration, payload count
and payload bytes. These timings include local stream consumption and are not
measurements of server compute or proof that a prompt cache expired.

Response/end records retain the HTTP status, `x-request-id`, Responses ID,
returned model, known `service_tier`, a hash of `system_fingerprint`, and
provider usage counters (including explicit cache zeroes). Missing counters
remain missing; unavailable IDs/usage/diagnostics are `null` or explicitly marked
absent. `prompt_cache_diagnostics` uses an allowlist of documented type/reason
enums and nonnegative integer token counts. Unknown strings/IDs are hashed
rather than copied; extra fields and free-text explanations are discarded,
with a full fingerprint of returned `prompt_cache_diagnostics` retained.
Request IDs with the standard `req_`/UUID form and Responses IDs
with `resp_` form remain readable for provider support correlation. Session UUIDs
remain readable for matching DSH records; other identities and cache keys are
fingerprints. Prompts, outputs, tool names/schemas, image bytes, opaque reasoning,
error messages, endpoint URLs, email addresses, tokens and HTTP authorization or
cookie headers are never written as content.

The ID lookup also checks `request-id`, `openai-request-id` and
`x-openai-request-id`, retaining all present candidates in `requestIds`; the
first candidate in that order after `x-request-id` supplies `requestId`.
`responseHeaderSha256` fingerprints only a fixed allowlist: those ID headers,
`cf-ray`, `cf-cache-status`, `server`, `via`, `x-served-by`, `x-cache`,
`x-cache-hits`, `x-amz-cf-pop`, `x-amz-cf-id`, `traceparent`, `tracestate`,
`age`, `cache-control`, `date`, `retry-after`, `openai-processing-ms`,
`x-openai-processing-ms`, `x-envoy-upstream-service-time`, `openai-version` and
`x-openai-region`. Their values are never copied verbatim. An empty object means
no allowlisted headers were returned; `null` means no headers were observed.
Other headers, including cookies and authorization, are discarded. These are
optional observations, not a claim that SIWC returns them. Edge/HTTP cache and
routing headers do not identify the model worker or establish prompt-cache
residency, hits or eviction; a changed fingerprint alone cannot prove causality.

The official [cache diagnostic endpoint contract](https://developers.openai.com/api/docs/guides/prompt-caching/diagnostics)
describes `prompt_cache_options.comparison_response_id` and returned streaming
`response.completed.response.prompt_cache_diagnostics`. This implementation
**only captures diagnostics actually returned**; it does not add unverified
cache options to SIWC requests or send extra inference/probe calls. An absent
server diagnostic does not mean a cache hit and cannot identify eviction or
routing by itself. The raw usage counters remain the cache-rate evidence.

The active file is limited to 8 MiB, with three numbered backups (about 32 MiB
in total). Files are owner-only (`0600`); the writer refuses a symlink as an
active log file. Each record has bounded prefix metadata. Writes are best effort:
a filesystem failure emits one fixed, content-free warning and never fails
inference. Rotation and in-memory comparisons are not a cross-process transaction;
when several Hosts share a state directory, correlate the UUID attempt IDs and
allow for rotation races. Diagnostics are local metadata and are not included in
plugin packages or source control. A Host restart is needed to load new code;
the diagnostics switch is read before each new HTTP attempt and file write.

Automated coverage checks actual prepared-body fingerprints, prefix comparisons,
auth renewal/capability retries, alternative request IDs, header allowlisting,
effective wire effort, monotonic gaps, first-item differences,
content exclusion with adversarial extra fields,
explicit zero vs missing counters, opt-out, rotation, symlinks, and honest failure/
cancellation outcomes. These are synthetic transport tests, not a live SIWC
cache-diagnostics acceptance test.

## Verification

On a clean checkout, install development dependencies with `pnpm install --frozen-lockfile`.
Run `pnpm build:runtime` before `pnpm verify:package`; packaging validation reads
the generated `lib/` artifacts. Typechecking requires the installed `@types/node`.
The separate strict test configuration includes every test and fixture; it does not
disable strict null checks, unchecked-index checks, or exact optional properties.

`pnpm test` includes:

- Exact previous-input prefix assertions after further tool calls and commentary.
- Multiple text/reasoning items, empty summaries, interleaved indexed deltas,
  authoritative final arguments, refusal output, and terminal-only snapshots.
- Missing output indexes, late earlier items, partial/reordered/conflicting
  terminal arrays, missing reasoning summaries, and parallel calls correlated by ID.
- Native item/ID/phase/argument preservation through JSON session restore.
- Edited/pruned/cross-account/cross-model/malformed replay fallback.
- A local HTTP/SSE round trip through the adapter with captured request bodies
  and headers; it checks native replay after a fresh adapter instance.
- Account/session/purpose isolation and context budget validation.
- Unchanged provider usage accounting and existing authentication/error tests.

Run `pnpm verify:harness /path/to/deepseek-harness` against a DSH checkout.
It bundles that checkout's real BlockAssembler and verifies assembly, empty
encrypted reasoning, JSON restore, the plugin request boundary, and DSH's
max-token block-pruning behavior. It neither boots a profile nor calls a model.
Both CI and release checks run it against public DSH commit
`66491b05e3f05ad35bcdd4f6cd7ed26041d9e3db`, with the same malformed-stream
fixtures as the unit tests. This is a checked contract for that pinned host,
not a claim about every future DSH version. Run it against a candidate checkout
when updating the host. Block-count guards deliberately invalidate pruned
whole-response snapshots; separate same-length mutations test fingerprints
without relying on those count guards.

The legacy `include: ["reasoning.encrypted_content"]` hint is sent only when an
explicit reasoning effort is selected, matching Pi's request path. This is
request compatibility discipline, not evidence that unconditional inclusion
caused the measured cache misses.

These checks establish serialization and persistence correctness. They do not
measure the service's live cache hit rate or ChatGPT allowance deduction.

A bounded live smoke check on 2026-10-12 used the initial repair working tree,
before the authorization and stream-reconciliation fixes in `3016090` and
`272cbce`. The probe did not record an exact Git revision, so these historical
numbers must not be attributed to the current revision. It used GPT-6.1 Sol
with medium effort and three short synthetic requests (including a function
call and a developer update).
All three completed and saved native replay state. The two continuation requests
preserved the complete preceding input and reported 2,816 / 3,062 (91.97%) and
2,944 / 3,096 (95.09%) cached input tokens. The cold first request reported none.
This sample produced zero reasoning tokens, so encrypted reasoning is covered by
offline/real-assembler fixtures, not demonstrated by that live sample. The check
does not establish a sustained hit rate, a controlled comparison with Pi or the old
adapter, or an exact reduction in ChatGPT plan usage.

A separate live fallback check on 2026-10-12 used GPT-6 Astra / high. A short
arithmetic prompt produced 207 reasoning tokens, one encrypted reasoning item,
and one function call. Replaying the native reasoning and call completed
successfully. Removing replay metadata then sending the same visible call and
tool result also completed: the fallback kept `call_id` but omitted the native
call item `id` and the reasoning item. This validates endpoint acceptance for
that concrete fallback, not equivalent answer quality for arbitrary histories.

For a bounded live comparison, use the same public SIWC endpoint, account,
model, effort, stable tools, synthetic prompt, and request spacing for each
variant. Compare the old adapter, repaired adapter, and Pi's `openai` provider;
do not mix in Pi's legacy Codex provider. Separate the cold first request from
later tool turns. Record per-request input tokens, cached tokens, cache writes
when reported, output/reasoning tokens, latency, and ChatGPT usage changes.
Use an explicit request/token budget and stop on a quota or authentication error.
Never publish credentials, authorization URLs, encrypted reasoning, or user prompts.

Compute the aggregate read ratio as total cached tokens divided by total input,
not the average of per-request percentages. Verify request prefix identity
independently of the hit rate. No particular cache ratio is promised.
