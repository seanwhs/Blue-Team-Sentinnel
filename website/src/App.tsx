import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { SiteHeader, SiteFooter } from './components/SiteChrome';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Home } from './pages/Home';
import { Reader } from './pages/Reader';
import { DocPage } from './pages/DocPage';
import { Downloads } from './pages/Downloads';
import { Uploads } from './pages/Uploads';
import { Mastery } from './pages/Mastery';
import { NotFound } from './pages/NotFound';
import { Spinner } from './components/Spinner';

// 3D-heavy routes are lazy: they only load when visited (per-route code splitting).
const LiveDemo = lazy(() => import('./pages/LiveDemo'));
const Game = lazy(() => import('./pages/Game'));

function ScrollToTop() {

  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/reader" element={<Reader />} />
              <Route path="/reader/:docId" element={<DocPage />} />
              <Route path="/downloads" element={<Downloads />} />
              <Route path="/uploads" element={<Uploads />} />
              <Route path="/mastery" element={<Mastery />} />
              <Route
                path="/live-demo"
                element={
                  <Suspense fallback={<Spinner label="Loading live demo…" />}>
                    <LiveDemo />
                  </Suspense>
                }
              />
              <Route
                path="/game"
                element={
                  <Suspense fallback={<Spinner label="Loading 3D scene…" />}>
                    <Game />
                  </Suspense>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </ErrorBoundary>
        </main>
        <SiteFooter />
      </div>
    </BrowserRouter>
  );
}
