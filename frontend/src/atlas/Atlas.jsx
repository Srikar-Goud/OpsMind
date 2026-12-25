import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  Download,
  Search,
} from 'lucide-react';
import { library, rank } from '../../../shared/library.js';
import { Player, Preview, reduced } from './Scene';
import { api } from '../common';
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
export function Assistant({ c, item, run }) {
  const [q, set] = useState('');
  const cause = run?.suggestions.find((s) => s.kind === 'cause');
  const action = run?.suggestions.find((s) => s.kind === 'action');

  const questions = c
    ? {
        'Why did this happen?': c.cause,
        'Explain the log': c.log + ' — ' + c.cause,
        'What should I check first?': c.check,
        'What is a safer fix?': c.fix + ' ' + c.risk,
        'How do I verify it?': c.verify,
        'What should I monitor?': c.prevent,
        'Explain the code': c.language + ' · ' + c.fix + ' ' + c.risk,
      }
    : {
        'Observed facts': item.description,
        'Historical evidence':
          run?.records
            .map(
              (r) =>
                r.incidentId +
                ' · ' +
                r.historicalResolution +
                ' · ' +
                r.matched.join(', '),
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
            .map(
              (e) =>
                e.incidentId +
                ' · ' +
                e.relevance +
                ' Matched ' +
                (e.matched.join(', ') || 'service'),
            )
            .join(' / ') || 'No historical citation for this hypothesis.',
        'Verify next':
          run?.suggestions[0]?.verification ||
          'Compare logs with a healthy release.',
        'Verified outcome':
          item.status === 'resolved'
            ? item.outcome
            : 'Pending human verification.',
      };
  return (
    <section className="guide">
      <small>
        {c ? 'LOCAL · EDUCATIONAL' : run?.mode || 'WORKSPACE · LOCAL'}
      </small>
      <h2>Ask about this incident</h2>
      {Object.keys(questions).map((x) => (
        <button key={x} aria-pressed={x === q} onClick={() => set(x)}>
          {x}
        </button>
      ))}
      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault();
          const query = e.currentTarget.question.value.trim().toLowerCase();
          const options = c
            ? [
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
          set(hit ? Object.keys(questions)[hit[1]] : 'unknown');
        }}
      >
        <input
          aria-label="Ask about the incident"
          name="question"
          placeholder="What should I check?"
          required
          maxLength={180}
        />
        <button>Ask</button>
      </form>
      <p role="status">
        {q === 'unknown'
          ? 'No supported answer in this report. Choose a question above.'
          : questions[q]}
      </p>
      <small>
        {c
          ? 'From this walkthrough · No AI request'
          : 'From this report and saved investigation · Advisory only'}
      </small>
    </section>
  );
}
function Learning({ c, p, save, link }) {
  useEffect(() => {
    save(c.id, { view: true });
  }, [c.id]);
  const related = library.filter((x) => x !== c && x.category === c.category);
  return (
    <div className="lesson">
      <div className="line">
        <Link to={link()}>← Incident Atlas</Link>
        <Save {...{ c, p, save }} />
        <CopyText
          label="Copy link"
          text={location.origin + '/demo/lesson/' + c.id}
        />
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
                c.code,
                c.verify,
                c.prevent,
                c.risk,
                c.ref,
              ].join('\n\n'),
            )
          }
        >
          <Download /> Summary
        </a>
      </div>
      <small>
        EDUCATIONAL / {c.category} / {c.tech}
      </small>
      <h1 className="headline">{c.title}</h1>
      <div className="spread">
        <Player c={c} />
        <Assistant c={c} />
      </div>
      <div className="spread">
        <div>
          {[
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
                defaultValue={p?.note}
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
            {p?.completed ? 'Walkthrough completed' : 'Complete walkthrough'}
          </button>
          <h3>Related incidents</h3>
          {related.map((x) => (
            <Link key={x.id} to={link('lesson', x.id)}>
              {x.title} ↗
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
function Save({ c, p, save }) {
  return (
    <button
      className="save"
      aria-label={'Bookmark ' + c.title}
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
export function Tile({ c, p, save, to, feature, q = '' }) {
  return (
    <article className={'tile ' + (feature ? 'feature' : '')}>
      <Link
        to={to}
        onClick={(e) => {
          if (!reduced())
            e.currentTarget.querySelector('.poster').style.viewTransitionName =
              'walkthrough';
        }}
        viewTransition={!reduced()}
      >
        <Preview c={c} compact={!feature} />
        <div className="blurb">
          <small>
            {feature ? 'FEATURED  /  ' : ''}EDUCATIONAL · {c.number}
          </small>
          <h2>{highlight(c.title, q)}</h2>
          <p>{highlight(c.symptom, q)}</p>
          <small>
            {c.category} / {c.tech} / {c.difficulty}
          </small>
          <b>
            Open walkthrough <ArrowUpRight />
          </b>
        </div>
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
  const cards = rank(q).filter(
    (c) =>
      (!category || category === c.category) &&
      (!technology || technology === c.tech) &&
      (mode === 'Explore' ||
        (mode === 'Saved' && progress[c.id]?.saved) ||
        (mode === 'Recently viewed' && progress[c.id]?.viewed) ||
        (mode === 'Completed' && progress[c.id]?.completed) ||
        (mode === 'Recommended' &&
          (!last || last.category === c.category) &&
          last !== c)),
  );
  if (mode === 'Recently viewed')
    cards.sort((a, b) => progress[b.id].viewed - progress[a.id].viewed);
  const featured = !q && !category && !technology && mode === 'Explore';
  const tile = (c, feature = false) => (
    <Tile
      key={c.id}
      {...{ c, feature, p: progress[c.id], save, to: link('lesson', c.id), q }}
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
          e.target.tagName === 'SELECT'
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
      <div className="find">
        <Search />
        <input
          aria-label="Search incidents"
          type="search"
          value={query}
          maxLength={160}
          placeholder="Why is my MongoDB query slow?"
          onChange={(e) => type(e.target.value)}
        />
      </div>
      {recent.length > 0 && !query && (
        <div className="line">
          Recent{' '}
          {recent.map((x) => (
            <button key={x} onClick={() => type(x)}>
              {x}
            </button>
          ))}
        </div>
      )}
      <div className="line filters">
        {[
          'Explore',
          'Saved',
          'Recently viewed',
          'Recommended',
          'Completed',
        ].map((x) => (
          <button key={x} aria-pressed={mode === x} onClick={() => show(x)}>
            {x}
          </button>
        ))}
        {[
          ['category', category, cat],
          ['tech', technology, tech],
        ].map(([field, value, change]) => (
          <select
            key={field}
            aria-label={field}
            value={value}
            onChange={(e) => change(e.target.value)}
          >
            <option value="">
              All {field === 'tech' ? 'technologies' : 'categories'}
            </option>
            {[...new Set(library.map((x) => x[field]))].sort().map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ))}
      </div>
      {featured && tile(cards.shift(), true)}
      {(q || featured) && (
        <div className="history">
          {group('Workspace history', history)}
          {group(
            'Recently resolved',
            history
              .filter((i) => i.status === 'resolved')
              .sort((a, b) => b.resolvedAt - a.resolvedAt),
          )}
        </div>
      )}
      <h2>
        {featured ? 'Explore the collection' : mode}{' '}
        <small>{cards.length} walkthroughs</small>
      </h2>
      <div className="shelf">{cards.map((c) => tile(c))}</div>
      {!cards.length && (
        <p>
          No educational matches. Try another technology or save a walkthrough
          from Explore.
        </p>
      )}
    </div>
  );
}
