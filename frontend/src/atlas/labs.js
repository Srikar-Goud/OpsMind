// Integer controls keep simulations reproducible across browsers. Units belong
// to the model and labels, never to a live service or workspace.
const number = (label, initial, min, max) => ({ label, initial, min, max });
const choice = (label, ...options) => ({
  ...number(label, 0, 0, options.length - 1),
  options,
});
const result = (ok, metrics, reason) => ({ ok, metrics, reason });

export const labs = {
  pool: {
    assumption:
      'Each simultaneous checkout needs one connection. Demand counts concurrent clients per replica. All pools may fill during rollout. No leaks or slow queries are assumed.',
    controls: {
      demand: number('Concurrent checkouts per replica', 30, 1, 200),
      pool: number('Pool slots per replica', 20, 1, 200),
      replicas: number('Peak replicas', 2, 1, 30),
      limit: number('Database connection limit', 140, 1, 2000),
      other: number('Other clients', 16, 0, 500),
      reserve: number('Reserved slots', 14, 0, 500),
    },
    reference: { pool: 50 },
    evaluate({ demand, pool, replicas, limit, other, reserve }) {
      const free = limit - other - reserve - pool * replicas;
      const waiting = Math.max(0, demand - pool) * replicas;
      return result(
        free >= 0 && !waiting,
        {
          'Configured pool slots': pool * replicas,
          'Unallocated slots': free,
          'Local waiters': waiting,
        },
        free < 0
          ? 'The configured pools breach the database budget. Lower peak concurrency or pool caps before increasing capacity.'
          : waiting
            ? 'Local pools queue checkouts. Bound concurrency or check the database budget before increasing the cap.'
            : 'The modeled peak fits. Replay load and check acquisition time and database CPU before rollout.',
      );
    },
  },
  scan: {
    assumption:
      'Each order is a document. The fixture fetches matching documents without a covered query. The target is at most two reads per match.',
    controls: {
      plan: choice(
        'Selected access path',
        'Collection scan',
        'Customer index',
        'Customer + status index',
      ),
      rows: number('Customers', 300, 1, 1000),
      orders: number('Orders per customer', 30, 1, 100),
      matches: number('Matching orders per customer', 2, 1, 100),
    },
    reference: { plan: 2 },
    evaluate({ plan, rows, orders, matches }) {
      if (matches > orders)
        throw new RangeError(
          'Matching orders cannot exceed orders per customer.',
        );
      const examined = [rows * orders, orders, matches][plan];
      return result(
        examined <= matches * 2,
        {
          'Documents examined': examined,
          Returned: matches,
          'Excess reads': examined - matches,
        },
        examined > matches * 2
          ? 'The scan exceeds two reads per match. Compare predicate selectivity and index order.'
          : 'The read budget holds. Confirm the actual winning plan and account for index writes.',
      );
    },
  },
  locks: {
    assumption:
      'Two transactions each lock rows 1 and 2. With overlap each takes its first available lock before requesting the second. A rejected transaction needs a fresh attempt.',
    controls: {
      a: choice('Transfer A order', '1 then 2', '2 then 1'),
      b: choice('Transfer B order', '2 then 1', '1 then 2'),
      serial: choice('Execution', 'Overlap', 'Serialize'),
    },
    reference: { b: 1 },
    evaluate({ a, b, serial }) {
      const cycle = !serial && a === b;
      return result(
        !cycle,
        {
          'Wait cycles': +cycle,
          'Aborted transfers': +cycle,
          'Commits without retry': cycle ? 1 : 2,
        },
        cycle
          ? 'Opposite order creates a cycle. Align lock order across writers.'
          : serial
            ? 'Serialization avoids overlap but reduces concurrency.'
            : 'Consistent ordering removes this cycle. One writer can still wait.',
      );
    },
  },
  redis: {
    assumption:
      'A disposable allkeys cache holds equal-sized hot records. KiB includes object overhead. This compares working set to budget, without estimating LRU hit rate.',
    controls: {
      keys: number('Hot records', 1024, 1, 5000),
      size: number('KiB per record', 24, 1, 100),
      budget: number('Usable MiB', 16, 1, 200),
    },
    reference: { size: 12 },
    evaluate({ keys, size, budget }) {
      const missing = Math.max(0, keys - Math.floor((budget * 1024) / size));
      return result(
        !missing,
        {
          'Required KiB': keys * size,
          'Capacity in keys': Math.floor((budget * 1024) / size),
          'Keys outside cache': missing,
        },
        missing
          ? 'Churn is possible. Shrink values or narrow the hot set before adding memory.'
          : 'The working set fits. Check actual evictions, overhead and database fallback load.',
      );
    },
  },
  quota: {
    assumption:
      'One fixed 60-second window, fresh idempotent jobs, no carry-in. Excess calls beyond the provider cap receive 429. Local pacing defers extra jobs.',
    controls: {
      jobs: number('Arrivals per minute', 90, 1, 500),
      cap: number('Provider calls per minute', 60, 1, 500),
      pace: number('Local dispatches per minute', 90, 1, 500),
    },
    reference: { pace: 60 },
    evaluate({ jobs, cap, pace }) {
      const sent = Math.min(jobs, pace),
        rejected = Math.max(0, sent - cap);
      return result(
        !rejected,
        {
          Accepted: sent - rejected,
          'HTTP 429': rejected,
          Deferred: jobs - sent,
        },
        rejected
          ? 'Pace the client to the quota. Respect Retry-After before bounded retries.'
          : jobs > sent
            ? 'No 429 in this window. Sustained excess still builds backlog.'
            : 'This window fits. Bursts and shared quota still require monitoring.',
      );
    },
  },
  heap: {
    assumption:
      'One job at a time, 32 MiB baseline. Each retains its batch until released. Estimate peak reachable data with immediate reclamation and no allocator overhead.',
    controls: {
      cleanup: choice('On completion', 'Keep reference', 'Delete in finally'),
      jobs: number('Jobs', 16, 1, 200),
      size: number('MiB per batch', 8, 1, 64),
      limit: number('Heap budget in MiB', 128, 32, 1024),
    },
    reference: { cleanup: 1 },
    evaluate({ cleanup, jobs, size, limit }) {
      const peak = 32 + (cleanup ? 1 : jobs) * size;
      return result(
        !!cleanup && peak <= limit,
        {
          'Peak MiB needed': peak,
          'MiB retained after jobs': cleanup ? 0 : jobs * size,
          'Budget MiB': limit,
        },
        !cleanup
          ? 'The map grows with every job even if this run fits. Release completed references.'
          : peak > limit
            ? 'One batch already exceeds the budget. Split the work.'
            : 'Retention is bounded. Check actual heap snapshots under repeated load.',
      );
    },
  },
  probe: {
    assumption:
      'The first startup probe runs at t = 0. Each check is immediate. The container must be healthy by the last attempt. Readiness is checked separately.',
    controls: {
      boot: number('Warmup seconds', 75, 1, 300),
      period: number('Probe interval in seconds', 5, 1, 30),
      threshold: number('Consecutive failure limit', 6, 1, 100),
    },
    reference: { threshold: 24 },
    evaluate({ boot, period, threshold }) {
      const last = (threshold - 1) * period,
        success = Math.ceil(boot / period) * period;
      return result(
        success <= last,
        {
          'Last check (s)': last,
          'First possible pass (s)': success,
          Startup: success <= last ? 'Pass' : 'Restart',
        },
        success > last
          ? 'Kubelet restarts the container before warmup completes.'
          : 'The startup probe can pass. A long window delays detection of broken boots.',
      );
    },
  },
  socket: {
    assumption:
      'Last applied sequence is 41. Live traffic resumes at 44. The server keeps a contiguous tail of missed events and supports snapshot resync.',
    controls: {
      resume: choice(
        'On reconnect',
        'Live only',
        'Replay after 41',
        'Fresh snapshot',
      ),
      retained: number('Missed events retained', 2, 0, 2),
    },
    reference: { resume: 1 },
    evaluate({ resume, retained }) {
      const lost = [2, 2 - retained, 0][resume];
      return result(
        !lost,
        {
          'Missed events': 2,
          Replayed: resume === 1 ? retained : 0,
          'Unresolved gaps': lost,
        },
        lost
          ? 'Events 42 and 43 must both be recovered. Request a snapshot when replay is incomplete.'
          : resume === 2
            ? 'A snapshot restores current state but costs bandwidth and omits event history.'
            : 'Replay closes this gap. Deduplicate and advance the watermark only after applying each event.',
      );
    },
  },
  queue: {
    assumption:
      'A partitioned queue starts 300 messages behind. Assume even load, one worker per partition at most, a shared durable sink and a 60-second window.',
    controls: {
      arrival: number('Incoming messages/s', 50, 1, 500),
      workers: number('Workers', 2, 1, 12),
      partitions: number('Partitions', 4, 1, 12),
      rate: number('Messages/s per worker', 30, 1, 200),
      sink: number('Durable sink writes/s', 35, 1, 500),
    },
    reference: { sink: 60 },
    evaluate({ arrival, workers, partitions, rate, sink }) {
      const capacity = Math.min(workers, partitions) * rate,
        service = Math.min(sink, capacity),
        lag = Math.max(0, 300 + (arrival - service) * 60);
      return result(
        !lag,
        {
          'Worker capacity/s': capacity,
          'Durable capacity/s': service,
          'Lag after 60 s': lag,
        },
        lag
          ? service === sink
            ? 'The sink limits progress. Test bounded batching before adding workers.'
            : 'Check partition parallelism and worker throughput against arrivals.'
          : 'The backlog drains within the window. Commit only after durable writes and test replay.',
      );
    },
  },
  dupe: {
    assumption:
      'Identical webhook deliveries within one workspace. An atomic receipt and ledger write commit together. A non-atomic check races when arrivals overlap.',
    controls: {
      deliveries: number('Identical deliveries', 2, 2, 12),
      policy: choice(
        'Delivery handling',
        'Always write',
        'Check then write',
        'Atomic unique receipt',
      ),
      schedule: choice('Timing', 'Concurrent', 'Sequential'),
    },
    reference: { policy: 2 },
    evaluate({ deliveries, policy, schedule }) {
      const writes =
        policy === 2 || (policy === 1 && schedule) ? 1 : deliveries;
      return result(
        policy === 2,
        {
          'Ledger entries': writes,
          'Extra charges modeled': writes - 1,
          'Ignored repeats': deliveries - writes,
        },
        policy === 2
          ? 'One transaction wins. Keep keys workspace-scoped and plan for external effects separately.'
          : writes === 1
            ? 'This timing hides the race. Try concurrent arrivals.'
            : 'Duplicate writes escaped. A pre-check alone cannot serialize arrivals.',
      );
    },
  },
  tokens: {
    assumption:
      'Token counts include formatting. Retrieved passages are indivisible and equal in length. Output is reserved up front. At least one passage is required.',
    controls: {
      window: number('Context window in tokens', 4096, 256, 32768),
      fixed: number('Instruction and history tokens', 1200, 0, 32000),
      passages: number('Passages', 6, 1, 30),
      size: number('Tokens per passage', 500, 1, 4096),
      reserve: number('Output tokens', 600, 1, 8192),
    },
    reference: { passages: 4 },
    evaluate({ window, fixed, passages, size, reserve }) {
      const free = window - fixed - reserve,
        spare = free - passages * size;
      return result(
        spare >= 0,
        {
          'Passages that fit': Math.max(0, Math.floor(free / size)),
          'Required tokens': window - spare,
          'Spare tokens': spare,
        },
        spare < 0
          ? 'The request overflows. Rank and trim whole passages or shorten history without losing attribution.'
          : 'Budget fits. Verify tokenization and evidence coverage before reducing context further.',
      );
    },
  },
  cite: {
    assumption:
      'Authorized excerpts A, B and C are retrieved. Only B supports the claim in this fixture. Human review is modeled against that known label.',
    controls: {
      id: choice('Proposed source', 'D', 'A', 'B', 'C'),
      review: choice('Validation', 'None', 'Check ID', 'Check ID and support'),
    },
    reference: { id: 2, review: 2 },
    evaluate({ id, review }) {
      const known = id !== 0,
        supported = id === 2,
        publish = (!review || known) && (review !== 2 || supported);
      return result(
        review === 2 && supported,
        {
          'In retrieval': known ? 'Yes' : 'No',
          'Supports claim': supported ? 'Yes' : 'No',
          Decision: publish ? 'Would show' : 'Withhold',
        },
        review !== 2
          ? 'Membership alone cannot establish support. Require a review of the cited excerpt.'
          : !supported
            ? 'The claim is withheld. Choose a supporting source or abstain.'
            : 'The citation passes both fixture checks. Production claims still need human verification.',
      );
    },
  },
};

export function initialValues(id) {
  return Object.fromEntries(
    Object.entries(labs[id].controls).map(([key, c]) => [key, c.initial]),
  );
}
export function simulate(id, values) {
  if (!Object.hasOwn(labs, id) || !values || typeof values !== 'object')
    throw new RangeError('Unknown lab or missing inputs.');
  const lab = labs[id];
  for (const [key, c] of Object.entries(lab.controls)) {
    const n = values[key];
    if (!Number.isInteger(n) || n < c.min || n > c.max)
      throw new RangeError(
        c.label +
          ' must be a whole number from ' +
          c.min +
          ' to ' +
          c.max +
          '.',
      );
  }
  return lab.evaluate(values);
}
