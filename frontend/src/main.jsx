import { WorkspaceSkeleton } from './WorkspaceSkeleton';
import '@fontsource/ibm-plex-mono/latin-400.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { Home } from './Home';
import { Missing, Access, Recovery } from './Public';
import './styles.css';
import './editorial.css';
import './polish.css';
import './motion-scenes.css';
const system = matchMedia('(prefers-color-scheme: light)');
function apply() {
  document.documentElement.dataset.theme =
    !localStorage.theme || localStorage.theme === 'system'
      ? system.matches
        ? 'light'
        : 'dark'
      : localStorage.theme;
}
apply();
system.addEventListener('change', apply);
const Console = lazy(() => import('./Console'));
if (localStorage.motion === 'reduce')
  document.documentElement.classList.add('reduce');
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Suspense fallback={<WorkspaceSkeleton />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Access />} />
        <Route path="/recover" element={<Recovery />} />
        <Route path="/register" element={<Access signup />} />
        <Route path="/demo/*" element={<Console key="demo" demo />} />
        <Route
          path="/app/*"
          element={
            import.meta.env.VITE_DEMO_ONLY === 'true' ? (
              <Access />
            ) : (
              <Console key="app" />
            )
          }
        />
        <Route path="*" element={<Missing />} />
      </Routes>
    </Suspense>
  </BrowserRouter>,
);
