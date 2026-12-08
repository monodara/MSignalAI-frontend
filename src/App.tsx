import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Import Context
import { useMarketETFsContext } from './context/MarketETFsContext';

// Import Components
import Layout from './components/Layout'; // Import Layout
import MarketETFs from './components/MarketETFs';
import ErrorDisplay from './components/ErrorDisplay';
// Removed AIDialog import

// Lazy-loaded Pages
const StockChartPage = lazy(() => import('./pages/StockChartPage'));
const MyListPage = lazy(() => import('./pages/MyListPage'));
const StockNewsPage = lazy(() => import('./pages/StockNewsPage'));
const StockFundamentalPage = lazy(() => import('./pages/StockFundamentalPage'));
const StockAnalysisPage = lazy(() => import('./pages/StockAnalysisPage'));
const AIChatPage = lazy(() => import('./pages/AIChatPage')); // Import AIChatPage

function HomePage() {
  const { marketETFs, loading: etfsLoading, error: etfsError } = useMarketETFsContext();
  const [slowLoading, setSlowLoading] = useState(false);

  // The backend scales to zero, so the first load after idle time can take several seconds.
  useEffect(() => {
    if (!etfsLoading) {
      setSlowLoading(false);
      return;
    }
    const timer = setTimeout(() => setSlowLoading(true), 3000);
    return () => clearTimeout(timer);
  }, [etfsLoading]);

  return (
    <>
      {etfsError && <ErrorDisplay message={etfsError} />}
      {etfsLoading && slowLoading && (
        <p role="status">The server is waking up after being idle. This can take up to a minute on the first visit...</p>
      )}

      <MarketETFs marketETFs={marketETFs} loading={etfsLoading} />
    </>
  );
}

function App() {
  // Removed showAIDialog state

  return (
    <BrowserRouter basename="/MSignalAI-frontend">
      <Suspense fallback={<div>Loading...</div>}>
        <Routes>
          {/* Removed setShowAIDialog from Layout */}
          <Route path="/" element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="stock/:symbol" element={<StockChartPage />} />
            <Route path="stock/:symbol/news" element={<StockNewsPage />} />
            <Route path="stock/:symbol/fundamental" element={<StockFundamentalPage />} />
            <Route path="stock/:symbol/analysis" element={<StockAnalysisPage />} />
            <Route path="mylist" element={<MyListPage />} />
            <Route path="ai-chat" element={<AIChatPage />} /> {/* New route for AI Chat Page */}
          </Route>
        </Routes>
      </Suspense>
      {/* Removed AIDialog component */}
    </BrowserRouter>
  );
}

export default App;