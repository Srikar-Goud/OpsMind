// Extra steps belong to the illustrated walkthrough, not the search index.
const paths = {
  pool: ['Client|Gateway|Payments API', 'Database|Query'],
  locks: ['Transfers|Tx A + B', 'Detector'],
  scan: ['Client|Orders|Filter', 'Matches|Result'],
  redis: ['Reader|Cache', 'Miss|Database'],
  heap: ['Jobs|Worker|Batch', 'GC|Free space'],
  oauth: ['Browser|App', 'Provider|Callback'],
  quota: ['Jobs|Client', 'Provider|Response'],
  socket: ['Browser|Socket|Reconnect', 'Stream|Resume'],
  herd: ['Clients|Cache', 'Database|Reply'],
  jwt: ['Browser|Gateway', 'API|Session'],
  dns: ['Client|Resolver', 'IP record|Origin'],
  tls: ['Browser|Edge', 'Trust check|Origin'],
  timeout: ['Client|Proxy|Request', 'Origin|Reply'],
  probe: ['Kubelet|Pod', 'Liveness|Service'],
  disk: ['App|Logger', 'Volume|Write'],
  image: ['Build|Copy|Image', 'Runtime|Startup'],
  tokens: ['Query|Retriever|Passages', 'Model|Answer'],
  vector: ['Query|Encoder', 'Index|Matches'],
  cite: ['Question|Recall|Excerpts', 'ID check|Answer'],
  queue: ['Producer|Broker', 'Consumer|Sink|Commit'],
  cors: ['Browser|Preflight', 'API|Reply'],
  tenant: ['Member|API', 'Records|Result'],
  dupe: ['Provider|Receiver', 'Write|Ledger'],
  threads: ['Client|Executor', 'Worker|Response'],
  'outer-join': ['Report|Customers', 'Paid filter|Summary'],
  fanout: ['Billing|Invoices', 'Sum|Export'],
  'null-list': ['Search|Rooms', 'Exclude|Results'],
  'page-order': ['Agent|Tickets', 'Offset|Page'],
  'running-total': ['Ledger|Postings|Order', 'Balance'],
  'stale-search': ['Typing|Search API', 'Render|Results'],
  'batch-await': ['Uploader|File list|Uploads', 'Receipt'],
  'partial-feed': ['Browser|Widgets', 'Render|Dashboard'],
  'large-id': ['Carrier|JSON feed', 'Lookup|Shipment'],
  'object-set': ['Import|Contacts', 'Save|Directory'],
  iterator: ['Export|Rows', 'Count|Write|Archive'],
  'csv-fields': ['Upload|CSV text', 'Fields|Address'],
  grouping: ['Worker|Event feed', 'Counts|Rollup'],
};

export function blocks(c) {
  const [left, right] = paths[c.id] ?? [
    c.nodes.slice(0, 2).join('|'),
    c.nodes[3],
  ];
  return [left.split('|'), c.nodes[2], right.split('|')];
}

// Index of the first destination that cannot receive the request on failure.
// A wrong result, in contrast, still travels to the caller.
const blockedOutput = {
  pool: 0,
  heap: 0,
  oauth: 1,
  jwt: 0,
  dns: 1,
  tls: 1,
  timeout: 1,
  probe: 1,
  disk: 1,
  image: 1,
  tokens: 0,
  vector: 0,
  cite: 1,
  queue: 2,
  cors: 0,
  threads: 0,
  'epoch-ms': 0,
  'empty-body': 0,
  'login-busy': 0,
};

// Use two short columns around the incident on wide screens. On narrow
// screens the same ordered chain runs across the top and bottom instead.
export default function Trace({
  c,
  t,
  color,
  narrow,
  children,
  caption,
  failed,
}) {
  const [before, title, after] = blocks(c);
  const w = narrow ? 420 : 640;
  const h = narrow ? 348 : 210;
  const center = { x: w / 2, y: h / 2, width: 240, height: 156, label: title };
  const side = (labels, first) =>
    labels.map((label, i) => {
      const n = labels.length;
      return {
        x: narrow ? w / 2 + (i - (n - 1) / 2) * 144 : first ? 75 : w - 75,
        y: narrow ? (first ? 30 : h - 30) : h / 2 + (i - (n - 1) / 2) * 76,
        width: narrow ? 122 : 144,
        height: 48,
        label,
      };
    });
  const nodes = [...side(before, true), center, ...side(after, false)];
  return (
    <svg
      className="diagram"
      role="img"
      aria-label={nodes.map((n) => n.label).join(' → ') + '. ' + caption}
      viewBox={`0 0 ${w} ${h}`}
      textAnchor="middle"
      fill="var(--ink)"
      fontSize="17"
    >
      {nodes.slice(1).map((b, i) => {
        const a = nodes[i];
        const stopped =
          (((c.id === 'redis' && !failed) || (c.id === 'herd' && t < 3)) &&
            i >= before.length) ||
          (failed &&
            i - before.length >=
              (c.scene?.blocked ? 0 : (blockedOutput[c.id] ?? Infinity)));
        const turn = a === center || b === center;
        const vertical = narrow ? turn : !turn;
        const x = a.x + (vertical ? 0 : a.width / 2),
          y = a.y + (vertical ? a.height / 2 : 0);
        const u = b.x - (vertical ? 0 : b.width / 2),
          v = b.y - (vertical ? b.height / 2 : 0);
        const midX = (x + u) / 2,
          midY = (y + v) / 2;
        const d = vertical
          ? `M${x} ${y} V${midY} H${u} V${v}`
          : `M${x} ${y} H${midX} V${v} H${u}`;
        return (
          <g key={i} fill="none" strokeWidth="2">
            <path
              d={d}
              stroke="var(--soft)"
              strokeDasharray={stopped ? '4 4' : undefined}
              strokeLinejoin="round"
            />
            <path
              d={d}
              opacity={stopped ? 0 : 1}
              pathLength="100"
              stroke={color}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="10 90"
              strokeDashoffset={-100 * (t / 1.4 - i * 0.22)}
            />
            <path
              d={
                vertical
                  ? `M${u - 5} ${v - 8}l5 6 5 -6`
                  : `M${u - 8} ${v - 5}l6 5 -6 5`
              }
              stroke={stopped ? 'var(--soft)' : color}
            />
          </g>
        );
      })}
      {nodes.map((node, i) => (
        <g
          key={i}
          transform={`translate(${node.x - node.width / 2} ${node.y - node.height / 2})`}
        >
          <rect
            width={node.width}
            height={node.height}
            rx="10"
            fill="var(--panel)"
            stroke={node === center ? color : 'var(--line)'}
            strokeWidth="2"
          />
          <text
            x={node.width / 2}
            y={node === center ? 24 : 30}
            fontWeight="600"
          >
            {node.label}
          </text>
          {node === center && children}
        </g>
      ))}
    </svg>
  );
}
