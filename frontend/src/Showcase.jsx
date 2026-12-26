import { useState, useEffect } from 'react';
import Dashboard from './Dashboard';
import { sampleState } from './demo';
import './console.css';

export default function Showcase() {
  const [data, update] = useState();
  useEffect(() => {
    sampleState().then(update);
  }, []);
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
