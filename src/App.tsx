import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Layout from './components/Layout';
import HomePage from './pages/HomePage';

// Lazy-loaded Pages
const StockChartPage = lazy(() => import('./pages/StockChartPage'));
const MyListPage = lazy(() => import('./pages/MyListPage'));
const StockNewsPage = lazy(() => import('./pages/StockNewsPage'));
const StockFundamentalPage = lazy(() => import('./pages/StockFundamentalPage'));
const StockAnalysisPage = lazy(() => import('./pages/StockAnalysisPage'));
const AIChatPage = lazy(() => import('./pages/AIChatPage'));

function App() {
  return (
    <BrowserRouter basename="/MSignalAI-frontend">
      <Suspense fallback={<div>Loading...</div>}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="stock/:symbol" element={<StockChartPage />} />
            <Route path="stock/:symbol/news" element={<StockNewsPage />} />
            <Route path="stock/:symbol/fundamental" element={<StockFundamentalPage />} />
            <Route path="stock/:symbol/analysis" element={<StockAnalysisPage />} />
            <Route path="mylist" element={<MyListPage />} />
            <Route path="ai-chat" element={<AIChatPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
