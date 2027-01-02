import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  LayoutGrid,
  Database,
  KeyRound,
  Server,
  Monitor,
  Radio,
  Network,
  Cloud,
  Brain,
  Shield,
  Bookmark,
  Check,
  Copy,
  Download,
  Search,
} from 'lucide-react';
import { library, rank } from '../../../shared/library.js';
import { Player, Preview, reduced } from './Scene';
import { Lab, Investigate } from './Practice';
import { labs } from './labs';
import './learning.css';
import { api } from '../common';
const paths = {
  'Database reliability': [
    'scan',
    'pool',
    'locks',
    'split-snapshot',
    'upsert-batch',
  ],
  'Reliable delivery': [
    'quota',
    'queue',
    'consumer-hoard',
    'dupe',
    'socket',
    'trim-gap',
  ],
  'Identity and access': [
    'cookie-path',
    'oauth',
    'pkce-tab',
    'wrong-audience',
    'missing-scope',
    'tenant',
  ],
  'React state': [
    'batched-count',
    'row-identity',
    'orphan-listener',
    'stale-search',
    'union-state',
  ],
  'Retrieval quality': [
    'tokens',
    'vector',
    'vector-metric',
    'filtered-ann',
    'cite',
    'missing-field',
  ],
  'Container operations': [
    'image',
    'publish-port',
    'service-selector',
    'probe',
    'oom-limit',
    'config-refresh',
  ],
};
function relatedTo(c) {
  const tracks = Object.values(paths).filter((ids) => ids.includes(c.id));
  const score = (x) =>
    Number(x.tech === c.tech) * 5 +
    Number(c.category === x.category) * 4 +
    Number(tracks.some((ids) => ids.includes(x.id))) * 6 +
    x.keywords.filter((k) => c.keywords.includes(k)).length * 2 +
    x.nodes.filter((n) => c.nodes.includes(n)).length;
  return library
    .filter((x) => x !== c && score(x) > 0)
    .sort((a, b) => score(b) - score(a));
}
const topics = {
  Database,
  Authentication: KeyRound,
  Backend: Server,
  Frontend: Monitor,
  'Real-time': Radio,
  Networking: Network,
  Cloud,
  'AI systems': Brain,
  Security: Shield,
};
const categories = [...new Set(library.map((c) => c.category))].sort(
  (a, b) => Object.keys(topics).indexOf(a) - Object.keys(topics).indexOf(b),
);

function CategoryFilters({ items, category, select }) {
  const start = useRef(null);
  const controls = useRef(null);
  useEffect(() => {
    const group = controls.current;
    const observer = new ResizeObserver(() => {
      group.parentElement?.style.setProperty(
        '--category-height',
        group.offsetHeight + 'px',
      );
    });
    observer.observe(group);
    return () => observer.disconnect();
  }, []);

  function choose(name) {
    if (category === name) return;
    // Keep the sticky filters in place while bringing the new first result into view.
    if (start.current.getBoundingClientRect().top < 0) {
      start.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    select(name);
  }

  const counts = new Map();
  for (const { category: name } of items)
    counts.set(name, (counts.get(name) ?? 0) + 1);
  return (
    <>
      <div ref={start} aria-hidden="true" />
      <div
        ref={controls}
        className="atlasIndex"
        role="group"
        aria-label="Filter walkthroughs by category"
      >
        {['', ...categories].map((name) => {
          const Icon = name ? (topics[name] ?? Server) : LayoutGrid;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={category === name}
              aria-controls="atlas-results"
              onClick={() => choose(name)}
            >
              <Icon aria-hidden="true" size={18} />
              <span>{name || 'All'}</span>
              <b>{name ? (counts.get(name) ?? 0) : items.length}</b>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Directory({ cards, tile }) {
  return categories.map((name) => {
    const Icon = topics[name] ?? Server;
    const items = cards.filter((c) => c.category === name);
    return (
      <section key={name} className="atlasTopic" aria-label={name}>
        <div className="topicHeading">
          <h2>
            <Icon aria-hidden="true" size={21} />
            {name} <span>{items.length}</span>
          </h2>
        </div>
        <div className="shelf">
          {items.map((c) => tile(c, c === library[0]))}
        </div>
      </section>
    );
  });
}

const Code = lazy(() => import('./Code'));
export function CopyText({ text, label = 'Copy' }) {
  const [msg, set] = useState('');
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set('Copied');
        } catch {
          set('Select text to copy');
        }
      }}
    >
      <Copy />
      {msg || label}
    </button>
  );
}
export function Assistant({ c, item, run, investigationState }) {
  const [submitted, submit] = useState('');
  const [q, set] = useState('');
  const cause = run?.suggestions?.find((s) => s.kind === 'cause');
  const action = run?.suggestions?.find((s) => s.kind === 'action');

  const questions = c
    ? {
        'Why did this happen?': c.cause,
        'Explain the log': c.log + ' — ' + c.cause,
        'What should I check first?': c.check,
        'What is a safer fix?': c.fix + ' ' + c.risk,
        'How do I verify it?': c.verify,
        'What should I monitor?': c.prevent,
        'Explain the code': c.file + ' · ' + c.fix + ' ' + c.risk,
        'What is normal?': c.normal,
        ...(c.rollback && { 'How do I roll back?': c.rollback }),
      }
    : {
        'Observed facts': item.description,
        'Historical evidence':
          run?.records
            ?.map(
              (r) =>
                r.incidentId +
                ' · ' +
                r.historicalResolution +
                ' · ' +
                (r.matched || []).join(', '),
            )
            .join(' / ') || 'No saved matches.',
        Hypothesis:
          (cause ? cause.title + ' — ' + cause.reasoning : run?.summary) ||
          'Run an investigation to evaluate possible causes.',
        'Potential remediation': action
          ? action.title + ' — ' + action.reasoning + ' Verify first.'
          : 'No recommendation saved. Investigate before making a change.',
        'Why does this history apply?':
          cause?.evidence
            ?.map(
              (e) =>
                e.incidentId +
                ' · ' +
                e.relevance +
                ' Matched ' +
                ((e.matched || []).join(', ') || 'service'),
            )
            .join(' / ') || 'No historical citation for this hypothesis.',
        'Verify next':
          run?.suggestions?.[0]?.verification ||
          'Compare logs with a healthy release.',
        'Verified outcome':
          item.status === 'resolved'
            ? item.outcome
            : 'Pending human verification.',
      };
  const ask = (
    <form
      className="ask"
      onSubmit={(e) => {
        e.preventDefault();
        const text = e.currentTarget.question.value.trim();
        submit(text);
        const query = text.toLowerCase();
        const options = c
          ? [
              [/normal|healthy|baseline/, 7],
              [/rollback|roll back|revert/, 8],
              [/why|cause|happen/, 0],
              [/log|error|message/, 1],
              [/first|check|debug/, 2],
              [/fix|safe|alternat|remedi/, 3],
              [/verif|test/, 4],
              [/monitor|prevent/, 5],
              [/code|snippet/, 6],
            ]
          : [
              [/fact|observ|symptom/, 0],
              [/evidence|previous/, 1],
              [/cause|happen/, 2],
              [/fix|remedi/, 3],
              [/history|match|appl/, 4],
              [/verif|check|next/, 5],
              [/outcome|resolved/, 6],
            ];
        const hit = options.find(([regex]) => regex.test(query));
        set((hit && Object.keys(questions)[hit[1]]) || 'unknown');
      }}
    >
      <input
        aria-label="Ask about the incident"
        name="question"
        placeholder="What should I check?"
        required
        maxLength={180}
      />
      <button className={item ? 'primary' : undefined}>Ask</button>
    </form>
  );
  const prompts = Object.keys(questions).map((x) => (
    <button
      key={x}
      aria-pressed={x === q}
      onClick={() => {
        submit('');
        set(x);
      }}
    >
      {x}
    </button>
  ));
  const unsupported = q === 'unknown';
  const answer = unsupported
    ? 'No supported answer in this report. Choose a question above.'
    : questions[q];
  if (item) {
    return (
      <section className="box incidentGuide" aria-labelledby="askTitle">
        <header>
          <h2 id="askTitle">Ask about this incident</h2>
          <small>{run?.mode || 'WORKSPACE · LOCAL'}</small>
        </header>
        <div
          role="group"
          aria-label="Quick questions"
          className="quickQuestions"
        >
          {prompts}
        </div>
        {ask}
        <div
          role="status"
          aria-atomic="true"
          className="reportAnswer"
          data-error={unsupported || investigationState === 'error'}
        >
          <strong>
            {submitted ||
              (unsupported ? 'Enter a question' : q || 'Report answers')}
          </strong>
          {submitted && !unsupported && submitted !== q && <small>{q}</small>}
          {investigationState === 'error' && (
            <strong>
              Investigation could not refresh. Answers use the last available
              report. Try Investigate incident again.
            </strong>
          )}
          <p>
            {investigationState === 'loading'
              ? 'Updating the investigation…'
              : !q
                ? 'Select a prompt or ask a question about this report.'
                : answer || 'No answer recorded for this question.'}
          </p>
        </div>
        <small>
          From this report{run ? ' and saved investigation' : ''} · Advisory
          only
        </small>
      </section>
    );
  }
  return (
    <section className="guide">
      <small>LOCAL · EDUCATIONAL</small>
      <h2>Ask about this incident</h2>
      {prompts}
      {ask}
      <p role="status">{answer}</p>
      <small>From this walkthrough · No AI request</small>
    </section>
  );
}
function Learning({ c, p, save, link }) {
  useEffect(() => {
    save(c.id, { view: true });
  }, [c.id]);
  const related = relatedTo(c);
  const [mode, change] = useState('Observe');
  const [draft, setDraft] = useState();
  const investigate = mode === 'Investigate';
  const modes = useRef();
  const resolve = () => {
    change('Resolve');
    modes.current.focus();
  };
  return (
    <div className="lesson">
      <div className="line">
        <Link to={link()}>← Incident Atlas</Link>
        <Save {...{ c, p, save }} concealTitle={investigate} />
        <CopyText
          label="Copy link"
          text={location.origin + '/demo/lesson/' + c.id}
        />
        {!investigate && (
          <a
            className="btn"
            download={c.id + '.txt'}
            href={
              'data:text/plain;charset=utf-8,' +
              encodeURIComponent(
                [
                  'Educational example',
                  c.title,
                  c.symptom,
                  c.log,
                  c.cause,
                  c.check,
                  c.fix,
                  c.requires,
                  c.code,
                  c.verify,
                  c.prevent,
                  c.risk,
                  c.rollback,
                  c.ref,
                ]
                  .filter(Boolean)
                  .join('\n\n'),
              )
            }
          >
            <Download /> Summary
          </a>
        )}
      </div>
      <small>
        EDUCATIONAL / {c.category} {c.number} / {c.tech} / {c.difficulty}
      </small>
      <h1 className="headline">
        {investigate ? 'Investigate the failure' : c.title}
      </h1>
      <div className="studyModes" role="group" aria-label="Learning mode">
        {['Observe', 'Investigate', 'Resolve'].map((m) => (
          <button
            key={m}
            ref={m === 'Resolve' ? modes : null}
            aria-pressed={m === mode}
            onClick={() => change(m)}
          >
            {m}
          </button>
        ))}
        <small>{labs[c.id] ? 'Interactive lab' : 'Guided resolution'}</small>
      </div>
      {investigate ? (
        <Investigate c={c} alternatives={related} resolve={resolve} />
      ) : (
        <>
          {mode === 'Observe' ? (
            <div className="spread">
              <Player c={c} />
              <Assistant c={c} />
            </div>
          ) : labs[c.id] ? (
            <Lab c={c} />
          ) : (
            <section className="caseStudy">
              <div>
                <small>Guided resolution</small>
                <h2>Confirm the cause</h2>
                <p>{c.check}</p>
                <pre>{c.log}</pre>
              </div>
              <div>
                <h2>Apply and verify</h2>
                <p>{c.fix}</p>
                <p>{c.verify}</p>
              </div>
            </section>
          )}
          <div className="spread">
            <div>
              {mode === 'Observe' &&
                [
                  ['Symptoms', c.symptom],
                  ['Root cause', c.cause],
                  ['Investigation', c.check],
                  ['Evidence · sample log', c.log],
                  ['Resolution', c.fix],
                ].map(([key, v]) => (
                  <div key={key} className="entry">
                    <h3>{key}</h3>
                    {key.startsWith('Evidence') ? <pre>{v}</pre> : <p>{v}</p>}
                  </div>
                ))}
              {mode === 'Resolve' && labs[c.id] && (
                <div className="entry">
                  <h3>Reference resolution</h3>
                  <p>{c.fix}</p>
                </div>
              )}
              <Suspense fallback={<div className="bones" />}>
                <Code c={c} />
              </Suspense>
              <div className="line">
                <a href={c.ref} target="_blank" rel="noreferrer">
                  Read documentation ↗
                </a>
                <CopyText text={c.ref} label="Copy reference" />
              </div>
            </div>
            <section className="notes">
              <h2>Study notes</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save(c.id, { note: e.target.note.value });
                }}
              >
                <label>
                  Personal notes
                  <textarea
                    key={p?.lesson}
                    name="note"
                    value={draft ?? p?.note ?? ''}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength="3000"
                    rows="5"
                    placeholder="What would you check first?"
                  />
                </label>
                <button>Save note</button>
              </form>
              <button
                className="primary"
                aria-pressed={!!p?.completed}
                onClick={() => save(c.id, { completed: !p?.completed })}
              >
                <Check />
                {p?.completed
                  ? 'Walkthrough completed'
                  : 'Complete walkthrough'}
              </button>
              <h3>Related incidents</h3>
              {related.slice(0, 4).map((x) => (
                <Link key={x.id} to={link('lesson', x.id)}>
                  {x.title} ↗
                </Link>
              ))}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
function Save({ c, p, save, concealTitle }) {
  return (
    <button
      className="save"
      aria-label={
        concealTitle ? 'Bookmark this walkthrough' : 'Bookmark ' + c.title
      }
      aria-pressed={!!p?.saved}
      onClick={() => save(c.id, { saved: !p?.saved })}
    >
      <Bookmark fill={p?.saved ? 'currentColor' : 'none'} />
    </button>
  );
}
function highlight(value, q) {
  const a = q.match(/[a-z0-9]+/gi);
  if (!a) return value;
  return value
    .split(new RegExp('(' + a.join('|') + ')', 'ig'))
    .map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}
function NearPreview({ c }) {
  const ref = useRef();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: '320px 0px' },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="tilePreview" ref={ref} aria-hidden="true">
      {visible && <Preview c={c} compact />}
    </div>
  );
}

export function Tile({ c, p, save, to, feature, grouped, q = '' }) {
  const Heading = grouped ? 'h3' : 'h2';
  return (
    <article className={'tile ' + (feature ? 'feature' : '')}>
      <Link
        to={to}
        onClick={(e) => {
          if (!reduced())
            e.currentTarget.querySelector(
              '.tilePreview',
            ).style.viewTransitionName = 'walkthrough';
        }}
        viewTransition={!reduced()}
      >
        <NearPreview c={c} />
        <div className="blurb">
          <small className="lessonMeta">
            <span>
              {feature ? 'Featured · ' : ''}
              {c.number}
            </span>
            <span className="topicMeta">
              {c.category} / {c.tech} / {c.difficulty}
            </span>{' '}
            {labs[c.id] && <span>Lab</span>}
          </small>
          <Heading>{highlight(c.title, q)}</Heading>
          <p>{highlight(c.symptom, q)}</p>
        </div>
        <b>
          Open walkthrough <ArrowUpRight />
        </b>
      </Link>
      {save && <Save {...{ c, p, save }} />}
    </article>
  );
}
export default function Atlas({ ctx }) {
  const { data, demo, link, id, base, say } = ctx;
  const [progress, update] = useState(() =>
    demo ? JSON.parse(sessionStorage.learning || '{}') : {},
  );
  const [query, type] = useState(''),
    [q, search] = useState(''),
    [category, cat] = useState(''),
    [technology, tech] = useState(''),
    [difficulty, level] = useState(''),
    [path, track] = useState(''),
    [mode, show] = useState('Explore'),
    [hits, results] = useState([]),
    [recent, setRecent] = useState([]);
  const list = useRef();
  useEffect(() => {
    if (demo) return;
    const abort = new AbortController();
    api('/learning', null, abort.signal)
      .then((rows) =>
        update((prev) => ({
          ...Object.fromEntries(rows.map((r) => [r.lesson, r])),
          ...prev,
        })),
      )
      .catch((e) => {
        if (!abort.signal.aborted) say(e.message);
      });
    return () => abort.abort();
  }, [demo, say]);
  async function save(lesson, patch) {
    const row = {
      ...progress[lesson],
      lesson,
      ...patch,
      ...(patch.view ? { viewed: Date.now() } : {}),
    };
    const commit = (value) =>
      update((prev) => {
        const all = { ...prev, [lesson]: value };
        if (demo) sessionStorage.learning = JSON.stringify(all);
        return all;
      });
    try {
      if (demo) commit(row);
      else commit(await api('/learning', { lesson, ...patch }));
      if (patch.note !== undefined) say('Note saved');
    } catch (e) {
      say(e.message);
    }
  }
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      const term = query.trim();
      search(term);
      results([]);
      if (term)
        setRecent((old) =>
          [term, ...old.filter((s) => s !== term)].slice(0, 4),
        );
      if (!demo && term)
        api(
          base + '/incidents?limit=6&term=' + encodeURIComponent(term),
          null,
          ctrl.signal,
        )
          .then((r) => results(r.items))
          .catch((e) => {
            if (!ctrl.signal.aborted) say(e.message);
          });
    }, 200);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [query, base, demo, say]);
  if (id) {
    const c = library.find((x) => x.id === id);
    return c ? (
      <Learning key={id} {...{ c, p: progress[id], save, link }} />
    ) : (
      <Link to={link()}>Unknown lesson. Browse Atlas</Link>
    );
  }
  const lesson = Object.values(progress)
    .sort((a, b) => b.viewed - a.viewed)
    .find((x) => x.viewed);
  const last = library.find((x) => x.id === lesson?.lesson);
  const source = mode === 'Recommended' && last ? relatedTo(last) : library;
  const matches = rank(q, source).filter(
    (c) =>
      (!technology || technology === c.tech) &&
      (!difficulty || difficulty === c.difficulty) &&
      (!path || paths[path].includes(c.id)) &&
      ((mode === 'Labs' && labs[c.id]) ||
        mode === 'Explore' ||
        (mode === 'Saved' && progress[c.id]?.saved) ||
        (mode === 'Recently viewed' && progress[c.id]?.viewed) ||
        (mode === 'Completed' && progress[c.id]?.completed) ||
        mode === 'Recommended'),
  );
  const cards = category
    ? matches.filter((c) => c.category === category)
    : matches;
  if (mode === 'Recently viewed')
    cards.sort((a, b) => progress[b.id].viewed - progress[a.id].viewed);
  else if (path && !q)
    cards.sort((a, b) => paths[path].indexOf(a.id) - paths[path].indexOf(b.id));
  const filtered = !!(q || category || technology || difficulty || path);
  const featured = !filtered && mode === 'Explore';
  const emptyText = {
    Saved: 'Bookmark a walkthrough in Explore to keep it here.',
    Completed:
      'Open a walkthrough and select Complete walkthrough to record your progress.',
    'Recently viewed': 'Open a walkthrough in Explore to start your history.',
    Recommended: 'Explore another category to find related walkthroughs.',
  };
  function clearFilters() {
    type('');
    search('');
    cat('');
    tech('');
    level('');
    track('');
    results([]);
    list.current.querySelector('input[type="search"]').focus();
  }
  const tile = (c, feature = false) => (
    <Tile
      key={c.id}
      {...{
        c,
        feature,
        grouped: featured,
        p: progress[c.id],
        save,
        to: link('lesson', c.id),
        q,
      }}
    />
  );
  const history = q
    ? demo
      ? data.incident.filter((i) =>
          [i.description, i.service, i.logs, i.rootCause, i.resolution, i.tags]
            .join(' ')
            .toLowerCase()
            .includes(q.toLowerCase()),
        )
      : hits
    : data.incident;
  const group = (title, rows) => (
    <div>
      <h3>{title}</h3>
      {rows.length ? (
        rows.slice(0, 4).map((i) => (
          <Link className="historyItem" key={i.id} to={link('incidents', i.id)}>
            <small>
              {demo ? 'SIMULATED' : 'WORKSPACE'} / {i.id}
            </small>
            <span>{i.title || i.description}</span>
          </Link>
        ))
      ) : (
        <p>No matching reports in this workspace.</p>
      )}
    </div>
  );
  return (
    <div
      className="atlas"
      ref={list}
      onKeyDown={(e) => {
        if (
          !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key) ||
          !e.target.matches('input[type=search], .tile a, .historyItem')
        )
          return;
        const links = [
          ...list.current.querySelectorAll('.tile a,.historyItem'),
        ];
        if (e.key === 'Enter') {
          if (e.target.type === 'search') links[0]?.click();
          return;
        }
        e.preventDefault();
        links[
          Math.max(
            0,
            links.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1),
          )
        ]?.focus();
      }}
    >
      <p className="atlasScope" id="atlas-scope">
        Search walkthroughs and workspace history. Try{' '}
        <strong>auth countdown</strong> or <strong>backend redis</strong>.
        Filters apply only to walkthroughs.
      </p>
      <div className="atlasQuery">
        <div className="find">
          <Search />
          <input
            aria-label="Search walkthroughs and workspace history"
            aria-describedby="atlas-scope"
            type="search"
            value={query}
            maxLength={160}
            placeholder="Search walkthroughs"
            onChange={(e) => type(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter walkthroughs by technology"
          value={technology}
          onChange={(e) => tech(e.target.value)}
        >
          <option value="">All technologies</option>
          {[...new Set(library.map((c) => c.tech))].sort().map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label="Filter walkthroughs by difficulty"
          value={difficulty}
          onChange={(e) => level(e.target.value)}
        >
          <option value="">All levels</option>
          <option>Core</option>
          <option>Advanced</option>
        </select>
        <select
          aria-label="Suggested learning path"
          value={path}
          onChange={(e) => track(e.target.value)}
        >
          <option value="">Learning paths</option>
          {Object.keys(paths).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      {recent.length > 0 && !query && (
        <div className="line recentQueries">
          Recent{' '}
          {recent.map((x) => (
            <button key={x} onClick={() => type(x)}>
              {x}
            </button>
          ))}
        </div>
      )}
      <div className="line filters" role="group" aria-label="Walkthrough views">
        {[
          'Explore',
          'Labs',
          'Saved',
          'Recently viewed',
          'Recommended',
          'Completed',
        ].map((x) => (
          <button key={x} aria-pressed={mode === x} onClick={() => show(x)}>
            {x}
          </button>
        ))}
      </div>
      <CategoryFilters items={matches} category={category} select={cat} />
      <div className="atlasSummary">
        <strong role="status" aria-atomic="true">
          {cards.length} {cards.length === 1 ? 'walkthrough' : 'walkthroughs'}
          {category && ' in ' + category}
          {featured ? ' including 1 featured' : ''}
        </strong>
        {filtered && cards.length > 0 && (
          <button onClick={clearFilters}>Clear filters</button>
        )}
        {(q || featured) && <a href="#atlas-history">Workspace history</a>}
      </div>
      <div id="atlas-results" key={category}>
        {featured ? (
          <Directory cards={cards} tile={tile} />
        ) : cards.length ? (
          <div className="shelf">{cards.map((c) => tile(c))}</div>
        ) : (
          <section className="atlasEmpty">
            {mode === 'Saved' && !filtered ? <Bookmark /> : <Search />}
            <h2>
              {filtered
                ? 'No matching walkthroughs'
                : mode === 'Saved'
                  ? 'No saved walkthroughs'
                  : mode === 'Completed'
                    ? 'No completed walkthroughs'
                    : mode === 'Recently viewed'
                      ? 'No recent walkthroughs'
                      : 'No recommendations yet'}
            </h2>
            <p>
              {filtered
                ? 'Try a different search or clear the filters in this view.'
                : emptyText[mode]}
            </p>
            <button
              className="primary"
              onClick={() => {
                if (!filtered) show('Explore');
                clearFilters();
              }}
            >
              {filtered ? 'Clear filters' : 'Explore walkthroughs'}
            </button>
          </section>
        )}
      </div>
      {(q || featured) && (
        <div className="history" id="atlas-history" tabIndex={-1}>
          {group('Workspace history', history)}
          {group(
            'Recently resolved',
            history
              .filter((i) => i.status === 'resolved')
              .sort((a, b) => b.resolvedAt - a.resolvedAt),
          )}
        </div>
      )}
    </div>
  );
}
