import '@fontsource-variable/manrope/index.css';
import '@fontsource/dm-mono/latin-400.css';
import { useRef, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Database,
  FileSearch,
  Lightbulb,
  LoaderCircle,
  Plus,
  ServerCrash,
  Sparkles,
  TriangleAlert,
  X
} from 'lucide-react';

import './styles.css';

const api = async (path, options = {}) => {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json'
    },
    ...options
  });

  const body = await response.json();

  if (!response.ok) {
    throw new Error(
      body.error || 'Request failed'
    );
  }

  return body;
};

const blank = {
  id: 'INC-042',
  service: 'payments-api',
  severity: 'P1',
  deployment: 'v3.5.0',
  description:
    'Payment requests are again returning 502 errors after today’s deployment.',
  logs:
    'connection acquisition timeout; active=20 max=20'
};

const stateLabel = {
  open: 'Open',
  investigating: 'Investigating',
  resolved: 'Resolved'
};

function Pill({
  children,
  tone = 'neutral'
}) {
  return (
    <span className={`pill ${tone}`}>
      {children}
    </span>
  );
}

function Metric({
  label,
  value,
  icon: Icon,
  accent
}) {
  return (
    <article className="metric">
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>

      <span
        className={`metric-icon ${accent}`}
      >
        <Icon size={20} />
      </span>
    </article>
  );
}

function Empty({
  title,
  body
}) {
  return (
    <div className="empty">
      <BrainCircuit size={30} />
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  );
}

const emptyForm = { id: '', service: '', severity: 'P1', deployment: '', description: '', logs: '' };
const emptyResolution = { rootCause: '', investigation: '', failedAttempts: '', resolution: '', outcome: '', lesson: '' };

function readRoute() {
  const [, section, id] = location.pathname.split('/');
  return {
    page: ['incidents', 'memory', 'learnings'].includes(section) ? section : 'dashboard',
    selectedId: section === 'incidents' ? id : null
  };
}

function App() {
  const [incidents, setIncidents] = useState([]);
  const [{ page, selectedId }, setRoute] = useState(readRoute);
  const navigate = (section, id) => {
    const path = section === 'dashboard' ? '/' : '/' + section + (id ? '/' + encodeURIComponent(id) : '');
    history.pushState(null, '', path);
    setRoute(readRoute());
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const back = () => setRoute(readRoute());
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  const [
    health,
    setHealth
  ] = useState(null);

  const [
    result,
    setResult
  ] = useState(null);

  const [
    busy,
    setBusy
  ] = useState('');

  const [
    notice,
    setNotice
  ] = useState('');

  const [
    showCreate,
    setShowCreate
  ] = useState(false);

  const [
    form,
    setForm
  ] = useState(emptyForm);
  const [resolve, setResolve] = useState(emptyResolution);
  useEffect(() => setResolve(emptyResolution), [selectedId]);
  const openCreate = (example = false) => {
    setNotice('');
    setForm(example ? { ...blank, id: incidents.some(row => row.id === blank.id) ? '' : blank.id } : emptyForm);
    setShowCreate(true);
  };

  const refresh = async () => {
    const [
      list,
      status
    ] = await Promise.all([
      api('/api/incidents'),
      api('/api/health')
    ]);

    setIncidents(list);
    setHealth(status);

  };

  useEffect(() => {
    refresh().catch(error =>
      setNotice(error.message)
    );
  }, []);

  const selected =
    incidents.find(
      item =>
        item.id === selectedId
    );

  const stats = useMemo(
    () => ({
      total: incidents.length,

      resolved:
        incidents.filter(
          item =>
            item.status ===
            'resolved'
        ).length,

      assisted:
        incidents.filter(
          item =>
            item.memoryUsed
        ).length,

      patterns:
        new Set(
          incidents
            .filter(
              item =>
                item.status ===
                'resolved'
            )
            .map(
              item =>
                item.rootCause
            )
        ).size
    }),
    [incidents]
  );

  const choose = id => {
    setResult(null);
    navigate('incidents', id);
  };

  const investigate = async () => {
    if (!selected) return;

    setBusy('investigate');
    setNotice('');

    try {
      const response =
        await api(
          `/api/incidents/${selected.id}/investigate`,
          {
            method: 'POST'
          }
        );

      setResult(response);

      await refresh();
    } catch (error) {
      setNotice(
        error.message
      );
    } finally {
      setBusy('');
    }
  };

  const create = async event => {
    event.preventDefault();

    setBusy('create');
    setNotice('');

    try {
      const incident =
        await api(
          '/api/incidents',
          {
            method: 'POST',
            body: JSON.stringify(form)
          }
        );

      await refresh();

      setShowCreate(false);
      choose(incident.id);
    } catch (error) {
      setNotice(
        error.message
      );
    } finally {
      setBusy('');
    }
  };

  const resolveIncident =
    async event => {
      event.preventDefault();

      if (!selected) return;

      setBusy('resolve');
      setNotice('');

      try {
        const response =
          await api(
            `/api/incidents/${selected.id}/resolve`,
            {
              method: 'POST',
              body: JSON.stringify(
                resolve
              )
            }
          );

        setNotice(
          response.retained
            .mode === 'hindsight'
            ? 'OpsMind learned from this incident in Hindsight Cloud.'
            : 'Incident resolved locally. Cloud retention was not confirmed.'
        );

        await refresh();
      } catch (error) {
        setNotice(
          error.message
        );
      } finally {
        setBusy('');
      }
    };

  const sync = async () => {
    setBusy('sync');

    try {
      const response =
        await api(
          '/api/memory/sync',
          {
            method: 'POST'
          }
        );

      setNotice(
        `${response.count} resolved experiences queued for Hindsight Cloud.`
      );
    } catch (error) {
      setNotice(
        error.message
      );
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="shell">
      <aside aria-label="Workspace">
        <div className="brand">
          <span>
            <BrainCircuit size={21} />
          </span>

          <div>
            OpsMind
            <small>
              INCIDENT INTELLIGENCE
            </small>
          </div>
        </div>

        <nav>
          {[
            [
              'dashboard',
              Activity,
              'Dashboard'
            ],
            [
              'incidents',
              TriangleAlert,
              'Incidents'
            ],
            [
              'memory',
              BrainCircuit,
              'Memory'
            ],
            [
              'learnings',
              Lightbulb,
              'Learnings'
            ]
          ].map(
            ([
              key,
              Icon,
              label
            ]) => (
              <button
                key={key}
                className={
                  page === key
                    ? 'active'
                    : ''
                }
                onClick={() =>
                  navigate(key)
                }
              >
                <Icon size={18} />
                {label}
              </button>
            )
          )}
        </nav>

        <div className="sidebar-bottom">
          <div
            className={`connection ${
              health?.memory ===
              'hindsight'
                ? 'live'
                : ''
            }`}
          >
            <i></i>

            {health?.memory ===
            'hindsight'
              ? 'Hindsight configured'
              : 'Local memory'}
          </div>

          <p>
            Every resolution becomes reusable operational experience.
          </p>
        </div>
      </aside>

      <main>
        <header>
          <div>
            <p className="eyebrow">
              {health ? health.demo ? 'LOCAL DEMO · SAMPLE DATA' : 'PRIVATE SANDBOX' : 'OPERATIONS CONSOLE'}
            </p>

            <h1>
              {page ===
              'dashboard'
                ? 'Team incident intelligence'
                : page === 'memory'
                ? 'Organizational memory'
                : page ===
                  'learnings'
                ? 'What OpsMind has learned'
                : 'Incident response'}
            </h1>
          </div>

          <div className="header-actions">
            <button
              className="secondary"
              hidden={health?.memory !== "hindsight"}
              onClick={sync}
              disabled={
                busy === 'sync'
              }
            >
              <Database size={16} />

              {busy === 'sync'
                ? 'Syncing'
                : 'Sync Hindsight'}
            </button>

            <button
              className="primary"
              onClick={() =>
                openCreate()
              }
            >
              <Plus size={17} />
              New incident
            </button>
          </div>
        </header>

        {notice && (
          <div className="notice" role="status">
            <CheckCircle2 size={17} />

            <span>
              {notice}
            </span>

            <button
              aria-label="Dismiss notice"
              onClick={() =>
                setNotice('')
              }
            >
              <X size={16} />
            </button>
          </div>
        )}

        {page ===
          'dashboard' && (
          <Dashboard
            incidents={incidents}
            stats={stats}
            choose={choose}
            openCreate={openCreate} demo={health?.demo}
          />
        )}

        {page ===
          'incidents' && !selectedId && (
          <section className="panel"><h2>All incidents</h2>
            <IncidentTable items={incidents} choose={choose} />
          </section>
        )}

        {page === 'incidents' && selectedId && (
          <IncidentPage
            choose={choose}
            incident={selected}
            result={result?.incident?.id === selected?.id ? result : null}
            busy={busy}
            investigate={
              investigate
            }
            resolve={resolve}
            setResolve={
              setResolve
            }
            resolveIncident={
              resolveIncident
            }
          />
        )}

        {page ===
          'memory' && (
          <MemoryPage
            incidents={incidents}
            health={health}
            choose={choose}
          />
        )}

        {page ===
          'learnings' && (
          <Learnings
            incidents={incidents}
          />
        )}
      </main>

      {showCreate && (
        <CreateModal
          notice={notice}
          form={form}
          setForm={setForm}
          close={() =>
            setShowCreate(false)
          }
          create={create}
          busy={busy}
        />
      )}
    </div>
  );
}

function Dashboard({
  incidents,
  stats,
  choose,
  openCreate, demo
}) {
  const recent =
    incidents.slice(0, 6);

  return (
    <>
      <section className="metrics">
        <Metric
          label="Total incidents"
          value={stats.total}
          icon={ServerCrash}
          accent="blue"
        />

        <Metric
          label="Resolved"
          value={stats.resolved}
          icon={CheckCircle2}
          accent="green"
        />

        <Metric
          label="Memory assisted"
          value={stats.assisted}
          icon={BrainCircuit}
          accent="violet"
        />

        <Metric
          label="Learned patterns"
          value={stats.patterns}
          icon={Sparkles}
          accent="orange"
        />
      </section>

      <section className="hero">
        <div>
          <Pill tone="violet">
            <BrainCircuit size={13} />
            Persistent incident memory
          </Pill>

          <h2>
            What worked last time?
          </h2>

          <p>
            Compare the latest symptoms with resolved incidents. Check the evidence behind each suggestion before you act.
          </p>

          <button
            className="primary"
            onClick={() =>
              openCreate(demo)
            }
          >
            {demo ? 'Run the learning demo' : 'Start an incident'}
            <ArrowRight size={16} />
          </button>
        </div>

        <div className="loop">
          <span>Observe</span>
          <ChevronRight />
          <span>Recall</span>
          <ChevronRight />
          <span>Reflect</span>
          <ChevronRight />
          <span>Reason</span>
          <ChevronRight />
          <span>Learn</span>
        </div>
      </section>

      <section className="panel">
        <div className="panel-title">
          <div>
            <p className="eyebrow">
              RECENT ACTIVITY
            </p>

            <h2>
              Incidents
            </h2>
          </div>

          <button
            className="text-button"
            onClick={() =>
              choose()
            }
          >
            View all
            <ArrowRight size={15} />
          </button>
        </div>

        <IncidentTable
          items={recent}
          choose={choose}
        />
      </section>
    </>
  );
}

function IncidentPage({
  choose,
  incident,
  result,
  busy,
  investigate,
  resolve,
  setResolve,
  resolveIncident
}) {
  if (!incident) {
    return (
      <Empty
        title="Incident unavailable"
        body="Select an incident from the Incidents list."
      />
    );
  }

  const analysis =
    result?.investigation ||
    incident.investigationResult;

  const memory =
    analysis?.recall || result?.memory;

  const reflection =
    analysis?.reflection || result?.reflection;

  return (
    <div className="incident-layout">
      <section>
        <div className="incident-head">
          <div>
            <div className="row">
              <Pill
                tone={
                  incident.severity ===
                  'P1'
                    ? 'red'
                    : 'amber'
                }
              >
                {incident.severity}
              </Pill>

              <Pill
                tone={
                  incident.status ===
                  'resolved'
                    ? 'green'
                    : 'blue'
                }
              >
                {
                  stateLabel[
                    incident.status
                  ]
                }
              </Pill>
            </div>

            <h2>
              {incident.id}
            </h2>

            <p>
              {incident.service} ·{' '}
              {incident.deployment ||
                'No deployment noted'}
            </p>
          </div>

          <button
            className="primary"
            onClick={investigate}
            disabled={
              busy ===
              'investigate'
            }
          >
            {busy ===
            'investigate' ? (
              <LoaderCircle
                className="spin"
                size={16}
              />
            ) : (
              <FileSearch
                size={16}
              />
            )}

            Investigate incident
          </button>
        </div>

        <article className="panel details">
          <p className="eyebrow">
            INCIDENT DETAILS
          </p>

          <h3>
            {incident.description}
          </h3>

          <div className="log">
            <span>
              LOG SIGNAL
            </span>

            {incident.logs ||
              'No logs supplied.'}
          </div>
        </article>

        {incident.status === 'resolved' && (
          <article className="panel">
            <h3>Resolution record</h3>
            <p><b>Root cause</b> {incident.rootCause}</p>
            <p><b>Resolution</b> {incident.resolution}</p>
            <p><b>Outcome</b> {incident.outcome}</p>
            <p><b>Lesson</b> {incident.lesson}</p>
          </article>
        )}

        {analysis?.schemaVersion === 2 ? (
          <EvidenceInvestigation analysis={analysis} choose={choose} />
        ) : analysis ? (
          <Investigation
            analysis={analysis}
            memory={memory}
            reflection={
              reflection
            }
            aiMode={
              result?.aiMode
            }
            warning={
              result?.warning
            }
          />
        ) : (
          <div className="ready">
            <Sparkles size={21} />

            <div>
              <strong>
                Ready to investigate
              </strong>

              <p>
                OpsMind will recall and reflect over organizational memory before producing a structured investigation.
              </p>
            </div>
          </div>
        )}

        {incident.status !==
          'resolved' && (
          <form
            className="panel resolution"
            onSubmit={
              resolveIncident
            }
          >
            <div className="panel-title">
              <div>
                <p className="eyebrow">
                  CLOSE THE LOOP
                </p>

                <h2>
                  Resolve & learn
                </h2>
              </div>

              <BrainCircuit size={22} />
            </div>

            <p>
              Record durable operational knowledge for the next incident.
            </p>

            <div className="form-grid">
              <Field
                label="Actual root cause"
                value={
                  resolve.rootCause
                }
                onChange={value =>
                  setResolve({
                    ...resolve,
                    rootCause:
                      value
                  })
                }
              />

              <Field
                label="Successful resolution"
                value={
                  resolve.resolution
                }
                onChange={value =>
                  setResolve({
                    ...resolve,
                    resolution:
                      value
                  })
                }
              />

              <Field
                label="Investigation performed"
                value={
                  resolve.investigation
                }
                onChange={value =>
                  setResolve({
                    ...resolve,
                    investigation:
                      value
                  })
                }
              />

              <Field
                label="Failed attempts"
                value={
                  resolve.failedAttempts
                }
                onChange={value =>
                  setResolve({
                    ...resolve,
                    failedAttempts:
                      value
                  })
                }
              />

              <Field
                label="Outcome"
                value={
                  resolve.outcome
                }
                onChange={value =>
                  setResolve({
                    ...resolve,
                    outcome:
                      value
                  })
                }
              />

              <Field
                label="Lesson learned"
                value={
                  resolve.lesson
                }
                onChange={value =>
                  setResolve({
                    ...resolve,
                    lesson:
                      value
                  })
                }
              />
            </div>

            <button
              className="primary"
              disabled={
                busy === 'resolve'
              }
            >
              {busy ===
              'resolve' ? (
                <LoaderCircle
                  className="spin"
                  size={16}
                />
              ) : (
                <BrainCircuit
                  size={16}
                />
              )}

              Resolve & learn
            </button>
          </form>
        )}
      </section>

      <aside className="context" aria-label="Incident timeline">
        <p className="eyebrow">
          INCIDENT TIMELINE
        </p>

        <div className="timeline">
          <div>
            <i className="done"></i>

            <strong>
              Incident created
            </strong>

            <span>
              {new Date(
                incident.createdAt
              ).toLocaleString()}
            </span>
          </div>

          <div>
            <i
              className={
                memory && memory.mode !== 'unavailable'
                  ? 'done'
                  : ''
              }
            ></i>

            <strong>
              History lookup
            </strong>

            <span>
              {memory
                ? memory.mode === 'unavailable' ? 'Unavailable' : 'Completed · ' + memory.mode
                : 'Waiting to investigate'}
            </span>
          </div>

          <div>
            <i
              className={
                reflection?.mode === 'hindsight' && reflection.text
                  ? 'done'
                  : ''
              }
            ></i>

            <strong>
              Hindsight reflection
            </strong>

            <span>
              {reflection?.mode === 'hindsight' && reflection.text
                ? 'Reflection completed'
                : reflection ? 'Unavailable' : 'Waiting for investigation'}
            </span>
          </div>

          <div>
            <i
              className={
                incident.status ===
                'resolved'
                  ? 'done'
                  : ''
              }
            ></i>

            <strong>
              Resolution saved
            </strong>

            <span>
              {incident.status ===
              'resolved'
                ? 'Saved locally'
                : 'Waiting for outcome'}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}

function EvidenceInvestigation({ analysis, choose }) {
  const { recall, suggestions, reflection } = analysis;
  const cited = new Set(suggestions.flatMap(item => item.evidence.map(row => row.evidenceId)));
  const titles = { cause: 'Probable causes', step: 'Investigation steps', action: 'Recommended actions' };
  return (
    <section className="panel investigation">
      <h2>Incident investigation</h2>
      <p>{analysis.summary}</p>
      <small>Advisory only · Verify claims against the source records. Reasoning mode · {analysis.aiMode}</small>
      {analysis.warning && <p className="warning">{analysis.warning}</p>}
      {Object.entries(titles).map(([kind, title]) => (
        <section key={kind}>
          <h3>{title}</h3>
          {suggestions.filter(item => item.kind === kind).map(item => (
            <article className="reflection-card" key={item.id}>
              <strong>{item.title}</strong>
              <p>{item.reasoning}</p>
              <p>Hypothesis confidence · {item.confidence} — {item.confidenceBasis}</p>
              <p><b>Verify</b> {item.verification}</p>
              {item.evidence.length ? <details>
                <summary>Evidence ({item.evidence.length})</summary>
                {item.evidence.map(row => <div key={row.evidenceId}>
                  {row.linked ? <button className="text-button" onClick={() => choose(row.incidentId)}>{row.incidentId}</button>
                    : <strong>{row.incidentId || 'Unidentified source'}</strong>}
                  <small> · {[row.source, row.factId, row.service, row.severity, row.deployment].filter(Boolean).join(' · ')}</small>
                  <blockquote>{row.excerpt}</blockquote>
                  {row.historicalResolution && <p><b>Historical resolution</b> {row.historicalResolution}</p>}
                  <p><b>Why it applies here</b> {row.relevance}</p>
                </div>)}
              </details> : <small>No historical citation for this suggestion.</small>}
            </article>
          ))}
        </section>
      ))}
      <details>
        <summary>Retrieved history ({recall.records.length} retrieved, {cited.size} cited)</summary>
        <p>{recall.mode} {recall.warning}</p>
        {recall.records.map(row => <p key={row.evidenceId}><b>{row.incidentId || 'Unidentified source'}</b> {row.excerpt}</p>)}
      </details>
      {reflection.warning && <p>{reflection.warning}</p>}
      {reflection.mode === 'hindsight' && reflection.text && <details>
        <summary>Historical reflection</summary><p>{reflection.text}</p>
        <small>{reflection.sourceCount} reported sources</small>
        {recall.records.filter(row => reflection.evidenceIds?.includes(row.evidenceId)).map(row =>
          <p key={row.evidenceId}>{row.incidentId} · {row.excerpt}</p>)}
      </details>}
    </section>
  );
}

function Investigation({
  analysis,
  memory,
  reflection,
  aiMode,
  warning
}) {
  return (
    <>
      <section className="panel investigation">
        <div className="panel-title">
          <div>
            <p className="eyebrow">
              AI INVESTIGATION
            </p>

            <h2>
              Evidence-led recommendation
            </h2>
          </div>

          <Pill
            tone={
              aiMode ===
              'local-demo'
                ? 'amber'
                : 'green'
            }
          >
            {aiMode ===
            'local-demo'
              ? 'Demo reasoning'
              : aiMode ===
                'fallback'
              ? 'Fallback response'
              : 'AI assisted'}
          </Pill>
        </div>

        {warning && (
          <div className="warning">
            <AlertTriangle
              size={16}
            />

            {warning}
          </div>
        )}

        <p className="summary">
          {analysis.summary}
        </p>

        <div className="cause-grid">
          {analysis.probableCauses.map(
            (
              cause,
              index
            ) => (
              <article
                key={index}
              >
                <Pill
                  tone={
                    cause.confidence ===
                    'high'
                      ? 'red'
                      : cause.confidence ===
                        'medium'
                      ? 'amber'
                      : 'neutral'
                  }
                >
                  {
                    cause.confidence
                  }{' '}
                  confidence
                </Pill>

                <h3>
                  {cause.cause}
                </h3>

                <p>
                  {cause.reason}
                </p>
              </article>
            )
          )}
        </div>

        <div className="steps">
          <h3>
            Investigation steps
          </h3>

          {analysis.investigationSteps.map(
            (
              step,
              index
            ) => (
              <div
                key={step}
              >
                <span>
                  {index + 1}
                </span>

                {step}
              </div>
            )
          )}

          <div className="action">
            <Sparkles size={17} />

            <div>
              <strong>
                Recommended action
              </strong>

              <p>
                {
                  analysis.recommendedAction
                }
              </p>
            </div>
          </div>
        </div>
      </section>

      <DecisionTrace
        analysis={analysis}
        memory={memory}
        reflection={reflection}
      />

      <section className="memory-evidence">
        <div className="memory-head">
          <div>
            <Pill tone="violet">
              <BrainCircuit
                size={13}
              />
              MEMORY USED
            </Pill>

            <h2>
              {memory
                ? `${memory.count} relevant historical experience${
                    memory.count ===
                    1
                      ? ''
                      : 's'
                  } found`
                : 'Evidence was not saved for this investigation'}
            </h2>

            <p>
              {memory?.mode ===
              'hindsight'
                ? 'Hindsight recall completed. These are returned memory records.'
                : memory?.warning ||
                  'Run an investigation to search organizational memory.'}
            </p>
          </div>

          <div className="memory-badge">
            Hindsight
            <br />

            <strong>
              {memory?.mode ===
              'hindsight'
                ? memory.mode === 'unavailable' ? 'Unavailable' : 'Completed · ' + memory.mode
                : 'Demo adapter'}
            </strong>
          </div>
        </div>

        {reflection?.text && (
          <div className="reflection-card">
            <div className="reflection-label">
              HINDSIGHT REFLECTION
            </div>

            <p>
              {reflection.text}
            </p>

            {reflection.basedOn?.length >
              0 && (
              <small>
                Reasoned from{' '}
                {
                  reflection
                    .basedOn
                    .length
                }{' '}
                Hindsight source
                {reflection
                  .basedOn
                  .length ===
                1
                  ? ''
                  : 's'}
                .
              </small>
            )}
          </div>
        )}

        {memory?.memories
          ?.length ? (
          <div className="memory-list">
            {memory.memories.map(
              (
                item,
                index
              ) => (
                <article
                  key={index}
                >
                  <div className="memory-number">
                    {String(
                      index + 1
                    ).padStart(
                      2,
                      '0'
                    )}
                  </div>

                  <div>
                    <div className="row">
                      <strong>
                        {
                          item
                            .incident
                            .id
                        }
                      </strong>

                      <Pill tone="violet">
                        Relevant experience
                      </Pill>
                    </div>

                    <h3>
                      {
                        item
                          .incident
                          .description
                      }
                    </h3>

                    <p>
                      <b>
                        Root cause:
                      </b>{' '}
                      {
                        item
                          .incident
                          .rootCause
                      }
                    </p>

                    <p>
                      <b>
                        Resolution:
                      </b>{' '}
                      {
                        item
                          .incident
                          .resolution
                      }
                    </p>
                  </div>
                </article>
              )
            )}
          </div>
        ) : (
          <Empty
            title="No relevant historical experience"
            body="Resolve an incident to create durable operational memory."
          />
        )}

        <div className="influence">
          <BrainCircuit size={19} />

          <span>
            <b>
              How memory influenced this:
            </b>{' '}
            {
              analysis.memoryInfluence
            }
          </span>
        </div>
      </section>
    </>
  );
}

function DecisionTrace({
  analysis,
  memory,
  reflection
}) {
  const memoryCount = memory?.count || 0;
  const hasReflection = Boolean(reflection?.text);
  const hasDecision = Boolean(analysis?.recommendedAction);

  return (
    <section className="decision-trace panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">MEMORY → DECISION TRACE</p>
          <h2>How previous experience changed this investigation</h2>
        </div>
        <Pill tone="violet">Traceable reasoning</Pill>
      </div>

      <div className="trace-grid">
        <article className="trace-step">
          <span className="trace-index">01</span>
          <div>
            <small>HINDSIGHT RECALL</small>
            <strong>{memoryCount} historical {memoryCount === 1 ? 'experience' : 'experiences'} returned</strong>
            <p>Relevant resolved incidents become evidence for the current investigation.</p>
          </div>
        </article>

        <article className={hasReflection ? 'trace-step complete' : 'trace-step'}>
          <span className="trace-index">02</span>
          <div>
            <small>HINDSIGHT REFLECTION</small>
            <strong>{hasReflection ? 'Historical patterns synthesized' : 'Waiting for reflection'}</strong>
            <p>{hasReflection ? 'Hindsight connected the recalled experience to the current incident.' : 'Run an investigation with live Hindsight memory enabled.'}</p>
          </div>
        </article>

        <article className={hasDecision ? 'trace-step complete' : 'trace-step'}>
          <span className="trace-index">03</span>
          <div>
            <small>AI INVESTIGATION</small>
            <strong>{hasDecision ? 'Recommendation shaped by evidence' : 'Waiting for investigation'}</strong>
            <p>{hasDecision ? analysis.recommendedAction : 'The model will use current signals plus historical evidence, not memory alone.'}</p>
          </div>
        </article>
      </div>

      <div className="trace-rule">
        <BrainCircuit size={16} />
        <span>Memory is evidence, not automatic remediation. The current incident still has to be verified.</span>
      </div>
    </section>
  );
}

function MemoryPage({
  incidents,
  health,
  choose
}) {
  const learned =
    incidents
      .filter(
        item =>
          item.status ===
          'resolved'
      )
      .sort((a, b) => Date.parse(b.resolvedAt) - Date.parse(a.resolvedAt));

  return (
    <>
      <section className="memory-overview">
        <div>
          <Pill tone="violet">
            <BrainCircuit
              size={13}
            />
            {health?.memory === 'hindsight' ? 'HINDSIGHT MEMORY BANK' : 'LOCAL HISTORY'}
          </Pill>

          <h2>
            Experience is visible, traceable, and reusable.
          </h2>

          <p>
            {health?.memory ===
            'hindsight'
              ? 'Live Hindsight Cloud retain, recall, and reflection are configured for this memory bank.'
              : 'Showing resolved incidents from this local workspace.'}
          </p>
        </div>

        <div className="bank-stat">
          <span>
            REUSABLE EXPERIENCES
          </span>

          <strong>
            {learned.length}
          </strong>
        </div>
      </section>

      <section className="panel">
        <div className="panel-title">
          <div>
            <p className="eyebrow">
              MEMORY TIMELINE
            </p>

            <h2>
              Recent learned experiences
            </h2>
          </div>
        </div>

        <div className="memory-timeline">
          {learned.map(
            item => (
              <button
                key={item.id}
                onClick={() =>
                  choose(
                    item.id
                  )
                }
              >
                <i></i>

                <span>
                  {new Date(
                    item.resolvedAt ||
                      item.createdAt
                  ).toLocaleDateString()}
                </span>

                <strong>
                  {item.id} ·{' '}
                  {item.service}
                </strong>

                <p>
                  Learned:{' '}
                  {
                    item.rootCause
                  }
                </p>

                <ChevronRight
                  size={16}
                />
              </button>
            )
          )}
        </div>
      </section>
    </>
  );
}

function Learnings({
  incidents
}) {
  const groups =
    Object.values(
      incidents
        .filter(
          item =>
            item.status ===
            'resolved'
        )
        .reduce(
          (
            all,
            item
          ) => {
            const key =
              item.rootCause ||
              'Unclassified';

            (all[key] ||=
              []).push(
              item
            );

            return all;
          },
          Object.create(null)
        )
    ).filter(
      group =>
        group.length ||
        group[0]
    );

  return (
    <section className="learning-grid">
      <div className="panel intro">
        <Pill tone="violet">
          <Lightbulb
            size={13}
          />
          SUPPORTED BY STORED INCIDENTS
        </Pill>

        <h2>
          Operational patterns that now survive the incident.
        </h2>

        <p>
          Incidents are grouped by the exact root cause recorded locally.
        </p>
      </div>

      {groups.map(
        group => (
          <article
            className="learning-card"
            key={
              group[0]
                .rootCause
            }
          >
            <span className="dot"></span>

            <p>
              {group.length >
              1
                ? `${group.length} related experiences`
                : group[0]
                    .service}
            </p>

            <h3>
              {
                group[0]
                  .rootCause
              }
            </h3>

            <div>
              {
                group[0]
                  .lesson
              }
            </div>

            <small>
              Evidence:{' '}
              {group
                .map(
                  item =>
                    item.id
                )
                .join(', ')}
            </small>
          </article>
        )
      )}
    </section>
  );
}

function IncidentTable({
  items,
  choose
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>
              Incident
            </th>

            <th>
              Service
            </th>

            <th>
              Severity
            </th>

            <th>
              Status
            </th>

            <th>
              Memory
            </th>

            <th aria-label="Details">Open</th>
          </tr>
        </thead>

        <tbody>
          {items.map(
            item => (
              <tr
                key={item.id}
                onClick={() =>
                  choose(
                    item.id
                  )
                }
              >
                <td>
                  <button className="incident-link" onClick={event => {
                    event.stopPropagation();
                    choose(item.id);
                  }}>{item.id}</button>

                  <span>
                    {
                      item.description
                    }
                  </span>
                </td>

                <td>
                  {item.service}
                </td>

                <td>
                  <Pill
                    tone={
                      item.severity ===
                      'P1'
                        ? 'red'
                        : 'amber'
                    }
                  >
                    {
                      item.severity
                    }
                  </Pill>
                </td>

                <td>
                  <Pill
                    tone={
                      item.status ===
                      'resolved'
                        ? 'green'
                        : 'blue'
                    }
                  >
                    {
                      stateLabel[
                        item.status
                      ]
                    }
                  </Pill>
                </td>

                <td>
                  {item.memoryUsed ? (
                    <span className="memory-used">
                      <BrainCircuit
                        size={14}
                      />
                      Used
                    </span>
                  ) : (
                    <span className="muted">
                      —
                    </span>
                  )}
                </td>

                <td>
                  <ChevronRight
                    size={17}
                  />
                </td>
              </tr>
            )
          )}
        </tbody>
      </table>
    </div>
  );
}

function Field({
  label,
  value,
  onChange
}) {
  return (
    <label>
      {label}

      <textarea
        value={value}
        onChange={event =>
          onChange(
            event.target.value
          )
        }
        required={[
          'Actual root cause',
          'Successful resolution',
          'Outcome',
          'Lesson learned'
        ].includes(label)}
        rows="2"
      />
    </label>
  );
}

function CreateModal({
  notice,
  form,
  setForm,
  close,
  create,
  busy
}) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  const update = (
    key,
    value
  ) =>
    setForm({
      ...form,
      [key]: value
    });

  return (
    <dialog ref={dialog} onCancel={close} aria-label="New incident">
      <form
        className="modal"
        onSubmit={create}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow">
              NEW INCIDENT
            </p>

            <h2>
              Start an investigation
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close dialog" onClick={close}
          >
            <X size={18} />
          </button>
        </div>

        <div className="form-grid">
          <label>
            Incident ID

            <input
              value={form.id}
              onChange={e =>
                update(
                  'id',
                  e.target.value
                )
              }
              required
            />
          </label>

          <label>
            Service

            <input
              value={form.service}
              onChange={e =>
                update(
                  'service',
                  e.target.value
                )
              }
              required
            />
          </label>

          <label>
            Severity

            <select
              value={
                form.severity
              }
              onChange={e =>
                update(
                  'severity',
                  e.target.value
                )
              }
            >
              <option>
                P1
              </option>

              <option>
                P2
              </option>

              <option>
                P3
              </option>
            </select>
          </label>

          <label>
            Deployment/version

            <input
              value={
                form.deployment
              }
              onChange={e =>
                update(
                  'deployment',
                  e.target.value
                )
              }
            />
          </label>

          <label className="full">
            Description

            <textarea
              rows="3"
              value={
                form.description
              }
              onChange={e =>
                update(
                  'description',
                  e.target.value
                )
              }
              required
            />
          </label>

          <label className="full">
            Logs or error message

            <textarea
              rows="3"
              value={form.logs}
              onChange={e =>
                update(
                  'logs',
                  e.target.value
                )
              }
            />
          </label>
        </div>

        {notice && <p role="alert">{notice}</p>}
        <div className="modal-actions">
          <button
            type="button"
            className="secondary"
            onClick={close}
          >
            Cancel
          </button>

          <button
            className="primary"
            disabled={
              busy === 'create'
            }
          >
            {busy ===
            'create' ? (
              <LoaderCircle
                className="spin"
                size={16}
              />
            ) : (
              <Plus size={16} />
            )}

            Create incident
          </button>
        </div>
      </form>
    </dialog>
  );
}

createRoot(
  document.getElementById('root')
).render(<App />);