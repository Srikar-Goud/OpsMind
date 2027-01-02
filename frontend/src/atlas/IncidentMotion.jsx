// All coordinates are local to the central node. Derive every pose from the
// player clock so pause, speed, keyboard seeking and static previews agree.
function ease(value) {
  const x = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
}

export default function IncidentMotion({ id, scene, t, state, color }) {
  const { stage, detail, recovery } = state;
  const fault = ease((t - 3) / 1.5) * (1 - ease((t - 9.5) / 1.35));
  const bad = fault > 0.5;
  const beat = (t / 2) % 1;
  const pulse = 0.65 + 0.35 * Math.cos(t * Math.PI);
  const ink = 'var(--ink)';
  const panel = 'var(--panel)';
  const line = 'var(--line)';
  const repeat = (n, draw) =>
    Array.from({ length: n }, (_, i) => <g key={i}>{draw(i)}</g>);
  const word = (x, y, value, fill = ink, size = 17) => (
    <text x={x} y={y} fontSize={size} fontWeight="600" fill={fill}>
      {value}
    </text>
  );
  const chip = (x, y, w, value, active = false) => (
    <g>
      <rect
        x={x - w / 2}
        y={y - 15}
        width={w}
        height="30"
        rx="8"
        fill={panel}
        stroke={active ? color : line}
        strokeWidth="2"
      />
      {word(
        x,
        y + 6,
        value,
        active ? color : ink,
        String(value).length > w / 11 ? 15 : 17,
      )}
    </g>
  );
  const dot = (x, y, r = 5, fill = color) => (
    <circle cx={x} cy={y} r={r} fill={fill} />
  );
  const path = (d, stroke = color, width = 2) => (
    <path
      d={d}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
  const flow = (d, offset = 0) => (
    <g>
      {path(d, line)}
      <path
        d={d}
        pathLength="100"
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="6 94"
        strokeDashoffset={-100 * (beat + offset)}
      />
    </g>
  );
  const ring = (x, y, r, fraction) => (
    <g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={line} strokeWidth="6" />
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="6"
        pathLength="100"
        strokeDasharray={100 * fraction + ' 100'}
        transform={`rotate(-90 ${x} ${y})`}
      />
    </g>
  );
  function draw() {
    if (scene) {
      const { kind, source, healthy, restored } = scene;
      const value = bad ? scene.fault : recovery ? restored : healthy;
      // These cases need a spatial explanation beyond the shared motifs.
      switch (id) {
        case 'vector-metric':
          return (
            <>
              {path('M32 36V110H216', line)}
              {path('M32 110H76', ink, 3)}
              {dot(76, 110, 5, ink)}
              {path('M32 110L76 66', line)}
              {flow(
                'M76 110L' + (208 - 132 * fault) + ' ' + (110 - 44 * fault),
              )}
              {dot(76, 66, 6, bad ? color : line)}
              {dot(208, 110, 6, bad ? line : color)}
              {word(76, 52, 'B')}
              {word(208, 91, 'A')}
              {word(148, 53, bad ? 'L2' : 'cosine', color)}
            </>
          );
        case 'ragged-batch':
          return (
            <>
              {repeat(16, (i) => (
                <rect
                  x={17 + (i % 8) * 26}
                  y={49 + Math.floor(i / 8) * 36}
                  width="20"
                  height="24"
                  rx="4"
                  stroke={color}
                  fill={i >= 5 && i < 8 ? panel : color}
                  opacity={i >= 5 && i < 8 ? 1 - fault : 1}
                />
              ))}
              {path('M' + (222 - 78 * fault) + ' 40v37', ink, 2)}
            </>
          );
        case 'trim-gap':
          return (
            <>
              {word(110, 51, 'Need 81')}
              {path('M19 90H221', line)}
              {repeat(4, (i) => (
                <g opacity={i < 2 ? 1 - fault : 1}>
                  {chip(38 + i * 55, 90, 45, 81 + i * 5, i === 0)}
                </g>
              ))}
              {path('M' + (11 + 110 * fault) + ' 65v49', color, 3)}
            </>
          );
        case 'array-match':
          return (
            <>
              {chip(62, 55, 80, 'Blue', true)}
              {chip(176, 55, 76, bad ? 'S' : 'L', !bad)}
              {chip(62, 98, 80, 'Red')}
              {chip(176, 98, 76, 'L', bad)}
              {flow('M102 55L138 ' + (55 + 43 * fault))}
            </>
          );
        case 'row-identity':
        case 'pkce-tab':
        case 'trace-bleed':
        case 'locale-cache':
        case 'service-selector': {
          const [from, to] = {
            'row-identity': [
              ['Row A', 'Draft B'],
              ['A', 'B'],
            ],
            'pkce-tab': [
              ['Flow A', 'Flow B'],
              ['Key A', 'Key B'],
            ],
            'trace-bleed': [
              ['Job A', 'Job B'],
              ['Log A', 'Log B'],
            ],
            'locale-cache': [
              ['FR', 'EN'],
              ['FR', 'EN'],
            ],
            'service-selector': [
              ['Service', ''],
              ['shop', 'web'],
            ],
          }[id];
          const offset = id === 'row-identity' ? 1 : 0;
          const single = id === 'service-selector';
          return (
            <>
              {repeat(2, (i) => (
                <>
                  {(!single || !i) && (
                    <>
                      {chip(48, 54 + i * 44, 80, from[i], i === offset)}
                      {flow(
                        'M88 ' +
                          (54 + i * 44) +
                          'L152 ' +
                          (54 +
                            i * 44 +
                            (i === offset || id === 'row-identity'
                              ? (i ? -44 : 44) * fault
                              : 0)),
                        i * 0.4,
                      )}
                    </>
                  )}
                  {chip(
                    193,
                    54 + i * 44,
                    76,
                    to[i],
                    i === (bad ? 1 - offset : offset),
                  )}
                </>
              ))}
            </>
          );
        }
        case 'range-resume':
          return (
            <>
              {word(69, 53, 'Saved')}
              {word(174, 53, bad ? '200' : '206', color)}
              {repeat(3, (i) => (
                <g opacity={i === 2 ? fault : 1}>
                  {chip(
                    45 + i * 75,
                    88,
                    65,
                    i === 0 || (i === 1 && bad) ? '0–499' : '500+',
                    i > 0,
                  )}
                </g>
              ))}
            </>
          );
        case 'orphan-listener':
          return (
            <>
              {chip(52, 77, 84, 'Resize', true)}
              {repeat(4, (i) => (
                <g opacity={i ? fault : 1}>
                  {flow('M94 77L181 ' + (45 + i * 21), i / 4)}
                  {dot(186, 45 + i * 21)}
                </g>
              ))}
            </>
          );
        case 'log-privacy':
        case 'embed-policy':
          return (
            <>
              {word(51, 60, source)}
              {word(189, 60, id === 'log-privacy' ? 'Log' : 'Report')}
              {path('M26 91H216', line)}
              {path('M118 73V110', color, 4)}
              {dot(30 + beat * (82 + 104 * fault), 91, 7)}
              {word(187, 109, value, color, 15)}
            </>
          );
        case 'split-utf8':
          return (
            <>
              {repeat(4, (i) =>
                chip(42 + i * 52, 65, 44, ['F0', '9F', '98', '80'][i], true),
              )}
              {path('M120 38V' + (38 + 53 * fault), ink, 3)}
              {word(120, 111, bad ? '3 replacements' : '1 character', color)}
            </>
          );
        case 'sse-boundary':
          return (
            <>
              {repeat(3, (i) => (
                <>
                  {word(53, 52 + i * 27, 'data ' + (i + 1))}
                  {flow(
                    'M87 ' +
                      (46 + i * 27) +
                      'L162 ' +
                      (46 + i * 27 + (1 - i) * 27 * fault),
                    i / 3,
                  )}
                  <g opacity={i === 1 ? 1 : 1 - fault}>
                    {dot(176, 46 + i * 27, 8)}
                  </g>
                </>
              ))}
            </>
          );
      }
      if (kind === 'buffer') {
        const count = Math.round(
          +healthy +
            (scene.fault - healthy) * fault +
            (recovery ? (restored - healthy) * (1 - fault) : 0),
        );
        return (
          <>
            {word(120, 55, source + ' × ' + count, color)}
            {repeat(9, (i) => (
              <rect
                x={14 + i * 24}
                y={76 - 4 * Math.sin((beat * 2 - i / 9) * Math.PI)}
                width="19"
                height="26"
                rx="4"
                fill={i < count ? color : line}
              />
            ))}
            {id === 'oom-limit' && path('M107 63V114', ink, 3)}
          </>
        );
      }
      if (kind === 'split') {
        return (
          <>
            {chip(52, 76, 86, source)}
            {repeat(2, (i) => (
              <>
                {flow('M95 76L153 ' + (53 + i * 46), i / 2)}
                {chip(186, 53 + i * 46, 64, value.split(' / ')[i], true)}
              </>
            ))}
          </>
        );
      }
      if (kind === 'clock')
        return (
          <>
            {ring(54, 76, 34, bad ? 1 : 1 - beat)}
            {word(54, 82, bad ? '!' : 's', color)}
            {word(163, 65, source)}
            {chip(163, 94, 109, value, true)}
          </>
        );
      if (kind === 'merge')
        return (
          <>
            {word(56, 82, source)}
            {repeat(id === 'batched-count' ? 3 : 2, (i) =>
              flow('M93 ' + (49 + i * 27) + 'L127 76H144', i * 0.35),
            )}
            {chip(185, 76, 90, value, true)}
          </>
        );
      if (kind === 'pair')
        return (
          <>
            {chip(54, 75, 96, source)}
            {chip(186, 75, 96, value, true)}
            {path('M106 75H134', line)}
            {bad
              ? path('M113 68l14 14M113 82l14 -14', color, 3)
              : dot(106 + 28 * beat, 75)}
          </>
        );
      return (
        <>
          {kind === 'cycle' && bad
            ? flow('M88 70C88 21 147 21 147 70S88 119 88 70')
            : flow(bad && scene.blocked ? 'M91 78H116' : 'M91 78H148')}
          {chip(50, 78, 88, source)}
          {chip(187, 78, 92, value, true)}
          {kind === 'gate' && (
            <g transform={'rotate(' + 90 * fault + ' 119 78)'}>
              {path('M103 78H135', color, 4)}
            </g>
          )}
        </>
      );
    }
    switch (id) {
      case 'scan':
        return (
          <>
            {repeat(18, (i) => (
              <rect
                x={51 + (i % 6) * 24}
                y={37 + Math.floor(i / 6) * 26}
                width="18"
                height="20"
                rx="4"
                fill={
                  (bad ? i === Math.floor(beat * 18) : i === 16) ? color : line
                }
              />
            ))}
            {bad
              ? path('M42 ' + (34 + 78 * beat) + 'h156')
              : flow('M22 48V99H144')}
          </>
        );
      case 'redis':
        return (
          <>
            {repeat(3, (i) => (
              <g
                transform={`translate(0 ${i === 0 ? -13 * fault * pulse : 0})`}
              >
                {chip(46 + i * 74, 65, 62, ['hot', 'B', 'C'][i], i === 0)}
              </g>
            ))}
            {path('M12 87H228', line)}
            {word(120, 111, bad ? 'miss → DB' : 'cache hit', color)}
            <g opacity={fault}>{path('M46 81V98H64')}</g>
          </>
        );
      case 'heap':
        return (
          <>
            {chip(44, 75, 68, 'Map', true)}
            {repeat(6, (i) => {
              const x = 112 + (i % 3) * 46,
                y = 52 + Math.floor(i / 3) * 46;
              return (
                <g opacity={i === 0 ? 1 : ease(fault * 6 - i + 1)}>
                  {path('M78 75L' + x + ' ' + y)}
                  {dot(x, y, 14, panel)}
                  {word(x, y + 6, '✓', color)}
                </g>
              );
            })}
            {!bad && dot(104 + 105 * beat, 52, 6)}
          </>
        );
      case 'oauth':
        return (
          <>
            {word(48, 60, 'Saved')}
            {word(48, 100, 'Sent')}
            {word(149, 60, '/callback')}
            {word(149, 100, '/callback')}
            <g opacity={fault} transform={`translate(${14 * (1 - fault)} 0)`}>
              {chip(201, 94, 24, '/', true)}
            </g>
          </>
        );
      case 'socket':
        return (
          <>
            {path('M22 77H218', line)}
            {repeat(5, (i) => (
              <g
                transform={`translate(0 ${i === 2 || i === 3 ? -26 * fault : 0})`}
                opacity={i === 2 || i === 3 ? 1 - 0.55 * fault : 1}
              >
                {chip(30 + i * 45, 77, 39, 40 + i, i === Math.floor(beat * 5))}
              </g>
            ))}
            <g opacity={fault}>{flow('M75 94 Q140 132 210 94')}</g>
          </>
        );
      case 'jwt':
        return (
          <>
            {ring(58, 76, 31, 1 - fault)}
            {word(58, 82, 'exp', color)}
            {chip(
              161,
              75,
              92,
              bad ? '401' : recovery ? 'Fresh' : 'Valid',
              true,
            )}
            {dot(89 + 26 * beat, 75, 4)}
          </>
        );
      case 'dns':
        return (
          <>
            {flow('M81 76L164 ' + (53 + 46 * ease((t - 9.5) / 1.35)))}
            {chip(45, 76, 72, 'TTL', true)}
            {chip(191, 53, 64, bad ? 'A ×' : 'A', !recovery)}
            {chip(191, 99, 64, 'B', recovery)}
          </>
        );
      case 'tls':
        return (
          <>
            {repeat(3, (i) => (
              <g
                transform={`translate(${48 + i * 72} ${72 + (i === 2 ? 18 * fault : 0)})`}
              >
                {path(
                  'M-23 -27H12L23 -16V22H-23Z M12 -27V-16H23',
                  i === 2 ? color : line,
                )}
                {word(0, 6, i === 2 && bad ? '×' : '✓', color, 22)}
                {i < 2 && path('M24 0h24', line)}
              </g>
            ))}
          </>
        );
      case 'timeout':
        return (
          <>
            {ring(62, 76, 32, 0.55 + 0.45 * fault)}
            {path('M62 76V49', line)}
            <g transform={`rotate(${193 + 183 * fault} 62 76)`}>
              {path('M62 76V50', color, 4)}
            </g>
            {word(164, 69, bad ? 'Too late' : recovery ? 'Cancel' : 'Fetch')}
            {word(164, 96, bad ? '504' : '< limit', color)}
          </>
        );
      case 'probe':
        return (
          <>
            {repeat(3, (i) =>
              chip(
                44 + i * 76,
                61,
                68,
                ['Boot', 'Init', 'Live'][i],
                bad ? i === 0 : i === 2,
              ),
            )}
            {bad
              ? flow('M120 78V99Q120 112 106 112H58Q44 112 44 98V78')
              : flow('M44 80V99H196V80')}
            {bad && word(184, 107, 'reset', color)}
          </>
        );
      case 'disk':
        return (
          <>
            {ring(64, 76, 33, 0.42 + 0.58 * fault)}
            {word(64, 82, bad ? 'Full' : 'Logs', color)}
            {repeat(3, (i) => (
              <g
                transform={`translate(${recovery ? 35 * beat : 0} 0)`}
                opacity={recovery ? 1 - beat : 1}
              >
                {chip(
                  151 + i * 7,
                  61 + i * 12,
                  73,
                  i === 2 ? 'log' : '',
                  i === 2,
                )}
              </g>
            ))}
          </>
        );
      case 'image':
        return (
          <>
            {word(44, 59, '/app')}
            {path('M44 68V98H80', bad ? line : color)}
            <g transform={`translate(0 ${-41 * fault})`}>
              {chip(145, 98, 129, bad ? '/server.js' : 'server.js', true)}
            </g>
            {bad && word(145, 104, 'not in /app', color)}
          </>
        );
      case 'tokens':
        return (
          <>
            {path('M16 46V111H224V46', line)}
            {word(72, 58, 'Input')}
            {word(179, 58, 'Output')}
            {repeat(8, (i) =>
              dot(
                33 + i * 25,
                85,
                9,
                i < 4 + Math.round(fault * 4) ? color : line,
              ),
            )}
            {path('M121 66V106', ink)}
          </>
        );
      case 'vector':
        return (
          <>
            {word(55, 59, 'Query')}
            {word(183, 59, 'Index')}
            {chip(55, 92, 78, stage === 0 ? 384 : 768, true)}
            {word(120, 99, bad ? '≠' : '=', color, 24)}
            <g
              transform={`translate(0 ${recovery ? -6 * (1 - ease(t - 9.5)) : 0})`}
            >
              {chip(183, 92, 78, recovery ? 768 : 384, true)}
            </g>
          </>
        );
      case 'cite':
        return (
          <>
            {repeat(3, (i) =>
              chip(55 + i * 65, 53, 47, 'ABC'[i], !bad && i === 1),
            )}
            {flow('M120 69L' + (120 + 67 * fault) + ' 89')}
            {chip(120 + 67 * fault, 103, 54, bad ? 'D ×' : 'B ✓', true)}
          </>
        );
      case 'queue':
        return (
          <>
            {repeat(7, (i) => (
              <g opacity={i < 2 ? 1 : ease(fault * 7 - i + 1)}>
                {dot(161 - i * 23 + (bad ? 0 : 17 * beat), 74, 9)}
              </g>
            ))}
            {path('M184 50V100', bad ? color : line, 4)}
            {word(207, 81, bad ? '×' : '✓', color, 22)}
            {recovery && word(121, 109, 'commit')}
          </>
        );
      case 'cors':
        return (
          <>
            {word(60, 56, 'Origin')}
            {word(176, 56, 'Permit')}
            {chip(60, 91, 80, stage === 0 ? 'old' : 'new', true)}
            {chip(176, 91, 80, recovery ? 'new' : 'old')}
            <g transform={`rotate(${90 * fault} 118 91)`}>
              {path('M106 91H130', color, 4)}
            </g>
          </>
        );
      case 'tenant':
        return (
          <>
            {chip(46, 76, 74, bad ? '14' : 'A:14', true)}
            {flow('M83 76L148 ' + (52 + 46 * fault))}
            {chip(185, 52, 74, 'A:14', !bad)}
            {chip(185, 98, 74, 'B:14', bad)}
          </>
        );
      case 'dupe':
        return (
          <>
            {repeat(2, (i) => (
              <g>
                {flow(
                  'M60 ' +
                    (53 + 44 * i) +
                    'L164 ' +
                    (75 + (i ? 22 : -22) * fault),
                  i * 0.4,
                )}
                {chip(39, 53 + 44 * i, 42, 'A')}
              </g>
            ))}
            {chip(187, 75 - 22 * fault, 64, 'write', true)}
            <g opacity={fault}>
              {chip(187, 75 + 22 * fault, 64, 'write', true)}
            </g>
          </>
        );
      case 'threads':
        return (
          <>
            {repeat(3, (i) => (
              <g>
                {path('M35 ' + (50 + i * 25) + 'H165', line)}
                {dot(
                  35 + (bad ? 123 : 121 * ((beat + i / 3) % 1)),
                  50 + i * 25,
                  7,
                )}
                {repeat(4, (j) => (
                  <g opacity={fault}>{dot(132 - j * 24, 50 + i * 25, 6)}</g>
                ))}
              </g>
            ))}
            {chip(193, 75, 63, bad ? 'wait' : 'run', true)}
          </>
        );
      case 'outer-join':
        return (
          <>
            {chip(44, 76, 62, '80')}
            {flow('M75 76L159 53')}
            {chip(187, 53, 55, '57', true)}
            <g opacity={1 - 0.7 * fault}>
              {path('M75 76L159 99')}
              {chip(187, 99, 55, '23')}
            </g>
            <g opacity={fault}>{word(126, 103, '×', color, 25)}</g>
          </>
        );
      case 'fanout':
        return (
          <>
            {chip(43, 76, 64, '$40')}
            {repeat(2, (i) => (
              <g>
                {flow('M75 76L118 ' + (52 + 48 * i) + 'L171 76', i * 0.5)}
                {dot(118, 52 + 48 * i, 11, panel)}
                {word(118, 58 + 48 * i, i + 1)}
              </g>
            ))}
            {chip(198, 76, 64, '$' + Math.round(40 + 40 * fault), true)}
          </>
        );
      case 'null-list':
        return (
          <>
            {chip(120, 51, 116, bad ? 'NULL' : 'Bookings', true)}
            {repeat(3, (i) => (
              <g transform={`translate(${51 + i * 69},95)`}>
                {path('M-19 17V-19H19V17', line)}
                {word(0, 6, bad ? '?' : i + 1, color, 20)}
                <g opacity={fault}>{path('M-21 18L21 -20')}</g>
              </g>
            ))}
          </>
        );
      case 'page-order':
        return (
          <>
            {word(62, 56, 'Page A')}
            {word(178, 56, 'Page B')}
            {path('M120 40V112', line)}
            {repeat(4, (i) =>
              chip(
                34 + i * 54 + (i > 1 ? 10 : 0),
                90,
                44,
                i === 2 && bad ? 42 : 41 + i,
                i === 1 || i === 2,
              ),
            )}
            <g opacity={fault}>{path('M88 74Q120 47 152 74')}</g>
          </>
        );
      case 'ratio':
        return (
          <>
            {ring(61, 76, 32, 0.25 * (1 - fault))}
            {word(61, 82, '1/4')}
            {word(161, 83, Math.round(25 * (1 - fault)) + '%', color, 27)}
          </>
        );
      case 'empty-sum':
        return (
          <>
            {path('M23 109H217', line)}
            {path('M24 52L71 77M169 60L216 45')}
            <g opacity={1 - fault}>
              {path('M71 77L120 109L169 60')}
              {dot(120, 109)}
            </g>
            <g opacity={fault}>{word(120, 95, 'NULL', color)}</g>
          </>
        );
      case 'midnight':
        return (
          <>
            {word(56, 57, '23:59')}
            {word(181, 57, '00:01')}
            {path('M120 42V115', line)}
            {chip(174, 91, 80, '00:00', true)}
            <g opacity={fault} transform={`translate(${108 * (1 - fault)} 0)`}>
              {chip(66, 91, 80, '00:00', true)}
            </g>
          </>
        );
      case 'latest':
        return (
          <>
            {word(44, 61, 'First')}
            {word(44, 105, 'Last')}
            {chip(
              146 + 28 * Math.sin(fault * Math.PI),
              55 + 44 * fault,
              96,
              '12:04',
              !bad,
            )}
            {chip(
              146 - 28 * Math.sin(fault * Math.PI),
              99 - 44 * fault,
              96,
              'NULL',
              bad,
            )}
          </>
        );
      case 'union-all':
        return (
          <>
            {repeat(2, (i) => (
              <g>
                {word(46, 58 + i * 46, i ? 'West' : 'East')}
                {flow(
                  'M78 ' +
                    (52 + i * 46) +
                    'L147 ' +
                    (75 + (i ? 23 : -23) * (1 - fault)),
                )}
                {chip(181, 75 + (i ? 23 : -23) * (1 - fault), 66, 'sale', true)}
              </g>
            ))}
          </>
        );
      case 'running-total':
        return (
          <>
            {path('M22 111H215', line)}
            {path(`M22 111H72V${85 - 39 * fault}H166V46H214`, color, 3)}
            {dot(72, 85 - 39 * fault)}
            {word(47, 90 - 39 * fault, bad ? 12 : 5)}
            {word(190, 73, 12)}
          </>
        );
      case 'price-sort':
        return (
          <>
            {repeat(3, (i) => {
              const x = 46 + 74 * i;
              return chip(
                x + (1 - i) * 148 * fault,
                76 + (1 - i) * 27 * Math.sin(Math.PI * fault),
                60,
                [3, 20, 100][i],
                i !== 1,
              );
            })}
          </>
        );
      case 'zero-limit':
        return (
          <>
            {chip(42, 75, 46, 0)}
            {word(97, 81, recovery ? '??' : '||', color, 23)}
            {repeat(3, (i) => (
              <g opacity={ease(fault * 3 - i)}>
                {path(`M${133 + i * 33} 82a12 12 0 1 1 17 0l2 -9m-2 9l9 -1`)}
              </g>
            ))}
            {!bad && word(171, 81, '0 tries')}
          </>
        );
      case 'stale-search':
        return (
          <>
            {word(39, 58, 'Old')}
            {word(39, 104, 'New')}
            {path('M68 52H215M68 98H215', line)}
            {dot(68 + beat * (85 + 62 * fault), 52, 8)}
            {dot(68 + beat * (147 - 62 * fault), 98, 8)}
            {word(
              181,
              80,
              bad ? 'old wins' : recovery ? 'ignore old' : 'new wins',
              color,
              15,
            )}
          </>
        );
      case 'batch-await':
        return (
          <>
            {repeat(3, (i) => (
              <g>
                {path(`M${34 + i * 44} 62v-19l-9 9m9 -9l9 9`, line)}
                {dot(34 + i * 44, 102 - 40 * beat * (1 - i * 0.15), 7)}
              </g>
            ))}
            {chip(187, 91 - 36 * fault, 74, bad ? 'Early' : 'Done', true)}
          </>
        );
      case 'partial-feed':
        return (
          <>
            {repeat(3, (i) => (
              <g opacity={i === 1 ? 1 : 1 - 0.85 * fault}>
                <rect
                  x={18 + 70 * i}
                  y="46"
                  width="63"
                  height="60"
                  rx="8"
                  fill={panel}
                  stroke={line}
                  strokeWidth="2"
                />
                {i === 1
                  ? word(119, 85, stage === 0 ? '☀' : '×', color, 26)
                  : i === 0
                    ? path('M26 86L43 69L55 78L72 58')
                    : ring(189, 76, 17, 0.72)}
              </g>
            ))}
          </>
        );
      case 'utc-day':
        return (
          <>
            {word(55, 55, 'UTC')}
            {word(181, 55, 'Local')}
            {chip(55, 91, 80, 'Jan 10')}
            {path('M116 47V111', line)}
            {chip(
              181,
              91 - 12 * Math.sin(fault * Math.PI),
              80,
              bad ? 'Jan 9' : 'Jan 10',
              true,
            )}
          </>
        );
      case 'large-id':
        return (
          <>
            {repeat(2, (i) => (
              <g>
                {word(51, 58 + i * 45, '…099' + (2 + i))}
                {flow(
                  'M91 ' +
                    (52 + i * 45) +
                    'L157 ' +
                    (52 + 45 * i * (1 - fault)),
                )}
                {chip(
                  191,
                  52 + 45 * i * (1 - fault),
                  66,
                  bad ? '…92' : i ? '…93' : '…92',
                  true,
                )}
              </g>
            ))}
          </>
        );
      case 'object-set':
        return (
          <>
            {repeat(8, (i) => {
              const x = 35 + (i % 4) * 55,
                y = 54 + Math.floor(i / 4) * 45;
              return (
                <g
                  transform={`translate(${i < 6 ? x : 35 + (i - 6) * 55 + 110 * fault} ${i < 6 ? y : 54 + 45 * fault})`}
                >
                  {dot(0, -7, 7, i < 2 || i > 5 ? color : ink)}
                  {path('M-13 12Q0 -4 13 12', i < 2 || i > 5 ? color : ink, 4)}
                </g>
              );
            })}
          </>
        );
      case 'shared-grid':
        return (
          <>
            {repeat(48, (i) => (
              <rect
                x={42 + (i % 6) * 27}
                y={35 + Math.floor(i / 6) * 10}
                width="20"
                height="8"
                rx="3"
                fill={
                  i % 6 === 2 && Math.floor(i / 6) <= 7 * fault ? color : line
                }
              />
            ))}
          </>
        );
      case 'reverse-list':
        return (
          <>
            {word(46, 59, 'Live')}
            {word(46, 105, 'Copy')}
            {repeat(3, (i) => (
              <g>
                {chip(
                  99 + i * 54 + (1 - i) * 108 * fault,
                  53 + (i - 1) * 14 * Math.sin(Math.PI * fault),
                  44,
                  [94, 2, 1][i],
                  true,
                )}
                {chip(99 + i * 54, 99, 44, [1, 2, 94][i])}
              </g>
            ))}
          </>
        );
      case 'zip-short':
        return (
          <>
            {repeat(9, (i) => (
              <g>
                {dot(24 + 24 * i, 51, 7)}
                <g opacity={i === 8 && stage !== 0 ? 0 : 1}>
                  {path('M' + (24 + 24 * i) + ' 61v25', line)}
                  {dot(24 + 24 * i, 98, 7, ink)}
                </g>
              </g>
            ))}
            {stage !== 0 && word(216, 104, recovery ? '!' : '×', color, 24)}
          </>
        );
      case 'default-list':
        return (
          <>
            {chip(53, 52, 80, 'Job A')}
            {chip(53, 100, 80, 'Job B')}
            {path('M93 52H145 M93 100H145', line)}
            {chip(175, 52, 66, '[ ! ]', true)}
            {chip(175, 100, 66, bad ? '[ ! ]' : '[ ]', bad)}
            <g opacity={fault}>{flow('M207 52Q238 76 207 100')}</g>
          </>
        );
      case 'iterator':
        return (
          <>
            {word(55, 56, 'Count')}
            {word(183, 56, 'Write')}
            {chip(55, 92, 63, 32)}
            {flow('M87 92H150')}
            {chip(183, 92, 63, Math.round(32 * (1 - fault)), true)}
            <g opacity={fault}>
              {path('M108 81l22 22m0 -22l-22 22', color, 4)}
            </g>
          </>
        );
      case 'elapsed':
        return (
          <>
            <g
              opacity={1 - 0.8 * fault}
              transform={`translate(0 ${10 * fault})`}
            >
              {chip(52, 74, 73, '1 day', true)}
            </g>
            {word(106, 81, '+')}
            {chip(161, 74, 70, '1 hr')}
            <g opacity={fault}>{path('M20 99L83 69', color, 3)}</g>
          </>
        );
      case 'epoch-ms':
        return (
          <>
            {word(120, 58, '1700000000000')}
            {word(120, 79, bad ? '× 1' : '÷ 1000', color)}
            {chip(120, 107, 124, bad ? 'Out of range' : 'UTC date', true)}
          </>
        );
      case 'csv-fields':
        return (
          <>
            {word(120, 56, '“Main St, NY”')}
            {chip(87 - 10 * fault, 94, 92, 'Main St')}
            {chip(160 + 10 * fault, 94, 51, 'NY')}
            <g opacity={fault}>{path('M135 67V115', color, 3)}</g>
            <g opacity={1 - fault}>{chip(120, 94, 184, 'Main St, NY', true)}</g>
          </>
        );
      case 'money':
        return (
          <>
            {path('M36 76H204M36 68V84M120 69V83M204 68V84', line)}
            {word(120, 56, '2.675')}
            {dot(204 - 168 * fault, 76, 8)}
            {word(36, 109, '2.67', bad ? color : ink)}
            {word(204, 109, '2.68', bad ? ink : color)}
          </>
        );
      case 'suffix':
        return (
          <>
            {word(85, 57, 'report')}
            {word(142, 57, '.txt', color)}
            {path('M' + (116 - 9 * fault) + ' 39v31', color)}
            {chip(120, 96, 123, bad ? 'repor' : 'report', true)}
          </>
        );
      case 'grouping':
        return (
          <>
            {repeat(3, (i) => chip(57 + i * 63, 52, 48, 'ABA'[i], i !== 1))}
            {flow('M57 68L81 83')}
            {flow('M120 68L160 83')}
            {flow('M183 68L81 83', 0.5)}
            {chip(81, 99, 66, bad ? 'A: 1' : 'A: 2', true)}
            {chip(160, 99, 66, 'B: 1')}
          </>
        );
      case 'unicode':
        return (
          <>
            {word(52, 59, 'café', ink, 21)}
            {word(52, 103, 'cafe', ink, 21)}
            {word(77 + 15 * fault, 93, '´', color, 24)}
            {word(123, 83, bad ? '≠' : '=', color, 26)}
            {chip(183, 53, 56, 4)}
            {chip(183, 98, 56, bad ? 5 : 4, true)}
          </>
        );
      case 'distinct-visitors':
        return (
          <>
            {repeat(5, (i) => {
              const user = [0, 1, 1, 1, 2][i];
              const x =
                54 +
                66 * user +
                (i - 2) * (i === 0 || i === 4 ? 12 : 42) * fault;
              return (
                <g>
                  {dot(x, 61, 11, user === 1 ? color : ink)}
                  {path(
                    'M' + (x - 15) + ' 92q15 -24 30 0',
                    user === 1 ? color : ink,
                    5,
                  )}
                  {word(x, 115, 'ABC'[user])}
                </g>
              );
            })}
          </>
        );
      case 'login-clock':
        return (
          <>
            {ring(57, 76, 31, (1 - fault) * (1 - beat * 0.05))}
            {word(57, 82, Math.round(60 * (1 - fault)) + 's')}
            {word(164, 61, bad ? 'seconds' : 'ms', color)}
            {word(164, 95, 'clock: ms')}
          </>
        );
      case 'login-busy':
        return (
          <>
            {chip(120, 76, 164, bad ? 'Signing in' : 'Sign in', true)}
            <g transform={`rotate(${beat * 360} 193 76)`} opacity={fault}>
              {path('M193 68a8 8 0 1 1 -8 8', color, 3)}
            </g>
            {bad && word(120, 115, 'Offline')}
          </>
        );
      case 'empty-body':
        return (
          <>
            {chip(46, 75, 62, '204', true)}
            {flow('M77 75L150 ' + (53 + 44 * fault))}
            {chip(185, 53, 75, 'Done', !bad)}
            {chip(185, 97, 75, 'JSON', bad)}
            <g opacity={fault}>{word(130, 107, 'X', color)}</g>
          </>
        );
      case 'event-version':
        return (
          <>
            {path('M46 60H194', line)}
            {word(45, 51, 'v7')}
            {word(195, 51, 'v8')}
            {dot(194 - 148 * fault, 60, 7)}
            {chip(120, 99, 142, bad ? 'In transit' : 'Delivered', true)}
          </>
        );
      case 'env-flag':
        return (
          <>
            {word(120, 53, '"false"')}
            <rect
              x="65"
              y="67"
              width="110"
              height="47"
              rx="24"
              fill={panel}
              stroke={color}
              strokeWidth="2"
            />
            {dot(89 + 62 * fault, 90, 17)}
            {word(bad ? 106 : 135, 96, bad ? 'On' : 'Off')}
          </>
        );
      default:
        throw new Error('Missing Atlas diagram for ' + id);
    }
  }
  return (
    <g data-mechanism={id}>
      {draw()}
      {word(120, 140, detail, color, 16)}
    </g>
  );
}
