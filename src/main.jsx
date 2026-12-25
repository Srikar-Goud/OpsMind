import React, { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource/dm-mono/400.css';
import './styles.css';
import Landing from './Landing';
const Workspace = lazy(() => import('./Workspace'));
const Account = lazy(() => import('./Account'));
function App() {
  const [route, set] = useState(location.hash);
  useEffect(() => {
    function change() {
      set(location.hash);
      scrollTo(0, 0);
    }
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  return (
    <Suspense
      fallback={
        <div className="skeleton" role="status">
          Opening workspace…
        </div>
      }
    >
      {route === '#demo' ? (
        <Workspace key="demo" demo />
      ) : route.startsWith('#auth') || route === '#app' ? (
        <Account />
      ) : (
        <Landing />
      )}
    </Suspense>
  );
}
createRoot(document.querySelector('#root')).render(<App />);
