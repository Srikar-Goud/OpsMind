# Incident Atlas · catalog and review notes

All cases are synthetic. Open `/demo/lesson/<id>` on a local demo build. A category number is a display label. Bookmarks, notes, completion, recent history, route parameters and the server allowlist use the permanent ID.

## Review the changes

- Choose All and compare the numbered cards to a category. Previously the source index skipped numbers within every group. Now each section starts at 01. Filtering or following a recommended path keeps the original category number.
- Choose Labs, open `pool`, move the scrubber to evidence and compare the log to the diagram. The time input pauses playback when seeking. Space toggles playback on the focused player. Left and right change stages on the player or move 0.1 seconds on the focused slider. Home and End reach the endpoints. Text walkthrough provides static stage buttons. Under reduced motion, previews show evidence and the player waits for explicit input.
- Select Investigate. The neutral heading, case trace, log, two hints and three hypotheses replace the runbook, assistant, related links and solution download. A mismatched hypothesis shows the other case’s signal for comparison. Selecting the supported explanation enables the resolution shortcut. Modes are open for self-study, so the answer is accessible by switching modes.
- Choose Resolve. In the pool case, try a cap of 80 per replica. Even though local queuing stops, two pools plus 16 other clients and 14 reserved slots exceed the 140-connection limit. At 50 per replica the same model leaves 10 unallocated slots. Increase peak replicas to three and the budget fails again. The model counts concurrent checkouts. It cannot forecast requests per second, database CPU or query latency.
- The other 88 lessons offer guided checks, code and verification. Examples are illustrative fragments and require review in a disposable environment. The local assistant maps questions to curated fields. No question is sent to a model. Following an external reference is an explicit navigation.

## Author a walkthrough

1. Start with a distinct failure mechanism and a primary reference. Create an object in [shared/scenarios.js](../shared/scenarios.js) using `split-snapshot` for the field layout. For a new collection, export another array and append it in [shared/library.js](../shared/library.js). Keep existing IDs and the order within each category. Never use a customer incident or real credentials as a fixture.
2. Supply a stable lowercase slug, title, one existing category, technology, level and keywords. Include the normal condition, trigger and symptom, a unique synthetic log, cause, diagnostic check, fix, verification, prevention, language, file, code, prerequisites, risk, rollback and reference. Use `before` only for a valid comparison. Check highlighted grammars in [Code.jsx](../frontend/src/atlas/Code.jsx). Use short node names describing the actual direction of work. The third of four nodes is the mechanism.
3. Define four short `stages` and a `scene`. Choose gate, pair, split, merge, buffer, cycle or clock. Supply source, healthy, fault and restored strings. Split uses two values separated by ` / `. Buffer values are integer strings from 0 through 9. Mark `blocked` true if the output cannot leave the center during failure. Incorrect results that do travel should stay visible. The source, values and labels are illustrative. Custom cases can use their own geometry.
4. For a mechanism with distinct geometry add a case in [IncidentMotion.jsx](../frontend/src/atlas/IncidentMotion.jsx). Use the shared time, phase and fault envelope. Draw in the central 240 × 156 coordinate space below the node title and above the stage label. Use the shared color variables. Never start another animation loop. Add optional side steps in [Trace.jsx](../frontend/src/atlas/Trace.jsx). Inspect the four stage samples at 0, 5, 7 and 12 seconds and scrub between them. A trend should progress in the direction of the underlying event and reverse on seek.
5. For a lab, register the same ID in [labs.js](../frontend/src/atlas/labs.js). Declare integer inputs with explicit units or ordered choices, assumptions, a reference patch and a pure evaluator. Return a modeled decision, named metrics and a reason covering trade-offs. Reject contradictory inputs with a RangeError. Do not access the clock, network, incident store or random numbers. Use [test/labs.test.js](../test/labs.test.js) for boundary, counterexample and reset cases. The shared practice view automatically exposes a lab with that ID.
6. Check rankings and add the slug to a relevant path in Atlas.jsx. Review the closest alternatives as investigation distractors. For an intentional catalog size change update `catalogSize` in [featured.js](../shared/featured.js), the total and category assertions, the lab count if appropriate, the discovery browser assertions and this inventory. The landing app loads only the 24 gallery fixtures. The console loads the rest. Cards keep their textual content and keyboard targets while previews mount near the viewport. The current implementation has no hard player limit of 100. Benchmark again before publishing a larger catalog.
7. The existing personal learning endpoint validates the library IDs and stores only progress in the authenticated user scope. The demo uses session storage. Do not add lessons to incident seeds, workspace memory or remediation tools.

## Reproduce checks

From the repository root with the existing dependencies and Chromium available, run the following in PowerShell.

```powershell
$env:CHROMIUM_PATH = node -p "require('@playwright/test').chromium.executablePath()"
npm.cmd run lint
npm.cmd run build
npm.cmd test -- --test-concurrency=1
$env:VITE_DEMO_ONLY = 'true'
npm.cmd run build -w frontend
Set-Location frontend
..\node_modules\.bin\vite.cmd preview --host 127.0.0.1 --port 4173 --strictPort
```

In another shell at the repository root, run the following.

```powershell
$env:CHROMIUM_PATH = node -p "require('@playwright/test').chromium.executablePath()"
$env:STATIC_TARGET = 'http://127.0.0.1:4173'
node tooling/atlas.mjs
node tooling/learning.mjs
```

Use a normal build for the private workspace tests. Set `CAPTURES` to a local directory to save representative browser views. The checks use headless Chromium and synthetic fixtures. They do not test deployed services.

## Catalog

The linked sources explain platform behavior. Example counts, names, failure thresholds and model outcomes belong to the teaching fixtures. The first 60 IDs retain their saved-progress keys. All 40 additions are marked new.

### Database · 18

| No. | ID | Walkthrough and reference | Resolution |
|---|---|---|---|
| 01 | `pool` | [Payment requests return 502](https://node-postgres.com/guides/pool-sizing) | Lab |
| 02 | `scan` | [Why is my MongoDB query slow?](https://www.mongodb.com/docs/manual/indexes/) | Lab |
| 03 | `locks` | [Transfers deadlock](https://www.postgresql.org/docs/current/explicit-locking.html) | Lab |
| 04 | `outer-join` | [Customers with no orders disappear](https://www.postgresql.org/docs/current/queries-table-expressions.html) | Guided |
| 05 | `fanout` | [Invoice totals double after a join](https://www.postgresql.org/docs/current/functions-subquery.html) | Guided |
| 06 | `null-list` | [Available rooms vanish from search](https://www.postgresql.org/docs/current/functions-subquery.html) | Guided |
| 07 | `page-order` | [Tickets repeat across pages](https://www.postgresql.org/docs/current/queries-limit.html) | Guided |
| 08 | `ratio` | [Completion rate stays at zero](https://www.postgresql.org/docs/current/functions-math.html) | Guided |
| 09 | `empty-sum` | [Quiet days break the totals widget](https://www.postgresql.org/docs/current/functions-aggregate.html) | Guided |
| 10 | `midnight` | [Midnight events appear in two batches](https://www.postgresql.org/docs/current/functions-comparison.html) | Guided |
| 11 | `latest` | [Latest reading shows an empty timestamp](https://www.postgresql.org/docs/current/queries-order.html) | Guided |
| 12 | `union-all` | [Identical sales collapse in the export](https://www.postgresql.org/docs/current/queries-union.html) | Guided |
| 13 | `running-total` | [Running balance skips an intermediate amount](https://www.postgresql.org/docs/current/tutorial-window.html) | Guided |
| 14 | `distinct-visitors` | [Repeat visits inflate the daily audience](https://www.postgresql.org/docs/current/sql-expressions.html#SYNTAX-AGGREGATES) | Guided |
| 15 | `split-snapshot` | [Two totals disagree in one report](https://www.postgresql.org/docs/current/transaction-iso.html) · new | Guided |
| 16 | `upsert-batch` | [A bulk upsert aborts the entire batch](https://www.postgresql.org/docs/current/sql-insert.html) · new | Guided |
| 17 | `array-match` | [A store returns impossible size and color combinations](https://www.mongodb.com/docs/manual/reference/operator/query/elemMatch/) · new | Guided |
| 18 | `lost-expiry` | [A refreshed cache entry never expires](https://redis.io/docs/latest/commands/expire/) · new | Guided |

### Backend · 22

| No. | ID | Walkthrough and reference | Resolution |
|---|---|---|---|
| 01 | `redis` | [Redis evictions flood the database](https://redis.io/docs/latest/develop/reference/eviction/) | Lab |
| 02 | `heap` | [A Node.js memory leak](https://nodejs.org/en/learn/diagnostics/memory/understanding-and-tuning-memory) | Lab |
| 03 | `quota` | [Retries amplify HTTP 429](https://www.rfc-editor.org/rfc/rfc6585) | Lab |
| 04 | `herd` | [Cache stampede at expiry](https://pkg.go.dev/golang.org/x/sync/singleflight) | Guided |
| 05 | `dupe` | [Webhook delivers twice](https://www.postgresql.org/docs/current/sql-insert.html) | Lab |
| 06 | `threads` | [Thread pool stops accepting jobs](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html) | Guided |
| 07 | `zip-short` | [Imports silently drop the last row](https://docs.python.org/3/library/functions.html#zip) | Guided |
| 08 | `default-list` | [Earlier warnings leak into a fresh job](https://docs.python.org/3/faq/programming.html#why-are-default-values-shared-between-objects) | Guided |
| 09 | `iterator` | [Second export has no records](https://docs.python.org/3/library/stdtypes.html#iterator-types) | Guided |
| 10 | `elapsed` | [Long jobs appear to finish in minutes](https://docs.python.org/3/library/datetime.html#datetime.timedelta.total_seconds) | Guided |
| 11 | `epoch-ms` | [Event timestamps fail to parse](https://docs.python.org/3/library/datetime.html#datetime.datetime.fromtimestamp) | Guided |
| 12 | `csv-fields` | [Commas split one address into two fields](https://docs.python.org/3/library/csv.html#csv.reader) | Guided |
| 13 | `money` | [Half-cent invoices round inconsistently](https://docs.python.org/3/library/decimal.html#decimal.Decimal.quantize) | Guided |
| 14 | `suffix` | [Archive names lose their final letters](https://docs.python.org/3/library/stdtypes.html#str.removesuffix) | Guided |
| 15 | `grouping` | [Daily buckets overwrite earlier events](https://docs.python.org/3/library/collections.html#collections.Counter) | Guided |
| 16 | `unicode` | [Identical product names fail to match](https://docs.python.org/3/library/unicodedata.html#unicodedata.normalize) | Guided |
| 17 | `empty-body` | [A successful delete reports a JSON error](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/204) | Guided |
| 18 | `stream-pressure` | [An export buffers faster than the disk writes](https://nodejs.org/api/stream.html) · new | Guided |
| 19 | `split-utf8` | [An emoji breaks at a stream boundary](https://nodejs.org/api/string_decoder.html) · new | Guided |
| 20 | `lost-cancel` | [A cancelled worker keeps polling](https://docs.python.org/3/library/asyncio-task.html) · new | Guided |
| 21 | `trace-bleed` | [Concurrent requests exchange trace IDs](https://nodejs.org/api/async_context.html) · new | Guided |
| 22 | `buffer-alias` | [An archived header changes after parsing](https://nodejs.org/api/buffer.html) · new | Guided |

### Authentication · 8

| No. | ID | Walkthrough and reference | Resolution |
|---|---|---|---|
| 01 | `oauth` | [Google rejects the redirect](https://developers.google.com/identity/protocols/oauth2/web-server) | Guided |
| 02 | `jwt` | [JWT expired during a session](https://www.rfc-editor.org/rfc/rfc7519) | Guided |
| 03 | `login-clock` | [Sign-in countdown expires immediately](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now) | Guided |
| 04 | `login-busy` | [Sign-in stays busy after a network error](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch) | Guided |
| 05 | `cookie-path` | [Sign-in succeeds but the dashboard asks again](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie) · new | Guided |
| 06 | `pkce-tab` | [A second login tab cancels the first exchange](https://www.rfc-editor.org/rfc/rfc7636) · new | Guided |
| 07 | `wrong-audience` | [A valid session cannot open billing](https://www.rfc-editor.org/rfc/rfc7519) · new | Guided |
| 08 | `missing-scope` | [Calendar export lacks consent](https://www.rfc-editor.org/rfc/rfc6749) · new | Guided |

### Real-time · 8

| No. | ID | Walkthrough and reference | Resolution |
|---|---|---|---|
| 01 | `socket` | [WebSocket reconnect loses updates](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket) | Lab |
| 02 | `queue` | [Consumer lag keeps growing](https://kafka.apache.org/40/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html) | Lab |
| 03 | `event-version` | [Late shipment updates undo delivery](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket/message_event) | Guided |
| 04 | `sse-boundary` | [Events arrive only in clumps](https://html.spec.whatwg.org/multipage/server-sent-events.html) · new | Guided |
| 05 | `socket-pressure` | [Cursor updates fall seconds behind](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket/bufferedAmount) · new | Guided |
| 06 | `false-heartbeat` | [Brief pauses disconnect healthy consumers](https://www.rabbitmq.com/docs/heartbeats) · new | Guided |
| 07 | `consumer-hoard` | [One worker reserves the entire queue](https://www.rabbitmq.com/docs/consumer-prefetch) · new | Guided |
| 08 | `trim-gap` | [A slow reader misses retained stream entries](https://redis.io/docs/latest/commands/xtrim/) · new | Guided |

### Networking · 7

| No. | ID | Walkthrough and reference | Resolution |
|---|---|---|---|
| 01 | `dns` | [Traffic reaches a retired host](https://www.rfc-editor.org/rfc/rfc1034) | Guided |
| 02 | `tls` | [TLS handshake fails](https://www.rfc-editor.org/rfc/rfc8446) | Guided |
| 03 | `timeout` | [Upstream stalls past deadline](https://pkg.go.dev/context) | Guided |
| 04 | `locale-cache` | [A cache serves the wrong translation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Vary) · new | Guided |
| 05 | `proxy-prefix` | [A reverse proxy preserves an unwanted prefix](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) · new | Guided |
| 06 | `double-decode` | [An edge delivers unreadable compressed content](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Encoding) · new | Guided |
| 07 | `range-resume` | [A resumed download contains a repeated prefix](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Range) · new | Guided |

### Cloud · 10

| No. | ID | Walkthrough and reference | Resolution |
|---|---|---|---|
| 01 | `probe` | [Pods restart during startup](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/) | Lab |
| 02 | `disk` | [Logs fill the volume](https://man7.org/linux/man-pages/man1/df.1.html) | Guided |
| 03 | `image` | [Container cannot find its entrypoint](https://docs.docker.com/reference/dockerfile/) | Guided |
| 04 | `env-flag` | [A disabled feature turns on in production](https://nodejs.org/api/environment_variables.html) | Guided |
| 05 | `publish-port` | [The container responds only from inside](https://docs.docker.com/engine/network/port-publishing/) · new | Guided |
| 06 | `ignored-build` | [COPY cannot find a generated bundle](https://docs.docker.com/build/concepts/context/) · new | Guided |
| 07 | `service-selector` | [A Service loses every ready endpoint](https://kubernetes.io/docs/concepts/services-networking/service/) · new | Guided |
| 08 | `node-affinity` | [A job stays Pending despite spare CPU](https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/) · new | Guided |
| 09 | `oom-limit` | [A batch container dies at peak memory](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) · new | Guided |
| 10 | `config-refresh` | [Pods keep an obsolete configuration](https://kubernetes.io/docs/concepts/configuration/configmap/) · new | Guided |

### AI systems · 7

| No. | ID | Walkthrough and reference | Resolution |
|---|---|---|---|
| 01 | `tokens` | [Prompt exceeds context length](https://platform.openai.com/docs/guides/conversation-state) | Lab |
| 02 | `vector` | [Vector search rejects new queries](https://github.com/pgvector/pgvector) | Guided |
| 03 | `cite` | [Answer cites an unknown source](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-contextual-grounding-check.html) | Lab |
| 04 | `vector-metric` | [Magnitude overwhelms semantic ranking](https://github.com/pgvector/pgvector) · new | Guided |
| 05 | `filtered-ann` | [A filtered nearest-neighbor query returns too few hits](https://github.com/pgvector/pgvector) · new | Guided |
| 06 | `missing-field` | [A summary passes validation without a verdict](https://json-schema.org/understanding-json-schema/reference/object) · new | Guided |
| 07 | `ragged-batch` | [Unequal token lists break batch creation](https://huggingface.co/docs/transformers/main/en/pad_truncation) · new | Guided |

### Security · 6

| No. | ID | Walkthrough and reference | Resolution |
|---|---|---|---|
| 01 | `cors` | [Browser blocks a trusted origin](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) | Guided |
| 02 | `tenant` | [A lookup crosses workspace boundaries](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/) | Guided |
| 03 | `image-policy` | [A content policy blocks the approved image host](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/img-src) · new | Guided |
| 04 | `embed-policy` | [A private report can be embedded unexpectedly](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) · new | Guided |
| 05 | `log-privacy` | [Diagnostic logs include private request fields](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) · new | Guided |
| 06 | `bound-values` | [A valid surname breaks a lookup](https://node-postgres.com/features/queries) · new | Guided |

### Frontend · 14

| No. | ID | Walkthrough and reference | Resolution |
|---|---|---|---|
| 01 | `price-sort` | [Prices sort in the wrong order](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) | Guided |
| 02 | `zero-limit` | [A zero retry limit is ignored](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing) | Guided |
| 03 | `stale-search` | [Old results replace a newer search](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) | Guided |
| 04 | `batch-await` | [Upload finishes before the files arrive](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all) | Guided |
| 05 | `partial-feed` | [One failed widget blanks the dashboard](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled) | Guided |
| 06 | `utc-day` | [Local dates slip back a day](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat) | Guided |
| 07 | `large-id` | [Two shipment IDs open the same record](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER) | Guided |
| 08 | `object-set` | [Duplicate contacts survive import](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map) | Guided |
| 09 | `shared-grid` | [Editing one seat changes a whole column](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/from) | Guided |
| 10 | `reverse-list` | [Sorting history changes the live feed](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reverse) | Guided |
| 11 | `row-identity` | [An edited row moves to a different customer](https://react.dev/learn/rendering-lists) · new | Guided |
| 12 | `batched-count` | [Three increments advance the counter once](https://react.dev/learn/queueing-a-series-of-state-updates) · new | Guided |
| 13 | `orphan-listener` | [A resize handler fires after its panel closes](https://react.dev/reference/react/useEffect) · new | Guided |
| 14 | `union-state` | [Loading a profile crashes the view](https://www.typescriptlang.org/docs/handbook/2/narrowing.html) · new | Guided |
