import '@fontsource-variable/manrope/index.css';
import '@fontsource/dm-mono/latin-400.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { Home, Access } from './Public';
import './styles.css';
const Console = lazy(() => import('./Console'));
if (localStorage.motion === 'reduce')
  document.documentElement.classList.add('reduce');
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Suspense fallback={<div className="skeleton">Loading OpsMind…</div>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Access />} />
        <Route path="/register" element={<Access signup />} />
        <Route path="/demo/*" element={<Console key="demo" demo />} />
        <Route path="/app/*" element={<Console key="app" />} />
        <Route path="*" element={<a href="/">Return to OpsMind</a>} />
      </Routes>
    </Suspense>
  </BrowserRouter>,
);
