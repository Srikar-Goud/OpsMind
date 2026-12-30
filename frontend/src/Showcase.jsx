import { useState, useEffect } from 'react';
import Dashboard from './Dashboard';
import { sampleState } from './demo';
import './console.css';

export default function Showcase({ onReady }) {
  const [data, update] = useState();
  useEffect(() => {
    sampleState().then(update);
  }, []);
  useEffect(() => {
    if (data) onReady(true);
  }, [data, onReady]);
  if (!data) return <div className="bones" />;
  const run = data.run[0],
    report = data.incident.find((i) => i.id === run.incidentId),
    match = run.records[0];
  return (
    <>
      <section className="traceShow">
        <div>
          <small>Synthetic investigation · {report.service}</small>
          <h3>Connect the signal to a past fix.</h3>
          <p>
            Match the log to a previous resolution, then check database capacity
            before changing the pool.
          </p>
        </div>
        <div className="signalStack">
          <div>
            <small>Observed · {report.id}</small>
            <strong>{report.description}</strong>
          </div>
          <div>
            <small>Log evidence</small>
            <code>{report.logs}</code>
          </div>
          {match && (
            <div>
              <small>Historical resolution · {match.incidentId}</small>
              <strong>{match.historicalResolution}</strong>
            </div>
          )}
        </div>
      </section>
      <div className="consoleSample">
        <div className="sampleBody">
          <strong>OpsMind / Overview</strong>
          <p>Synthetic workspace · independent sample</p>
          <Dashboard
            ctx={{
              demo: true,
              page: 'overview',
              sample: true,
              data,
              link: (p, id) => '/demo/' + p + (id ? '/' + id : ''),
            }}
          />
        </div>
      </div>
    </>
  );
}
