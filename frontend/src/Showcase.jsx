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
  return data ? (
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
  ) : (
    <div className="bones" />
  );
}
