// frontend/src/services/api.ts
import axios from 'axios';
import { StockData, SearchResult, MarketETF, Quote, CachedAnalysisSummary, ForecastResult, SignalStatsResult, MACDData, RSIData, BollingerBandData, StockDataPoint, Event, FundamentalData, AgentAnalysis, StockState, ChatHistoryItem } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000';

// The backend runs on Cloud Run with min-instances=0, so the first request after an idle
// period has to wait for a cold start (container boot + pandas/langchain imports).
const REQUEST_TIMEOUT_MS = 60000;
const RETRY_DELAY_MS = 2000;

// A cold start typically surfaces as a timeout, a network error, or a 502/503/504 from the proxy.
const isColdStartError = (err: unknown): boolean => {
  if (!axios.isAxiosError(err)) return false;
  if (!err.response) return true; // timeout or network error
  return [502, 503, 504].includes(err.response.status);
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// GET with timeout and a single retry for cold-start style failures.
const getWithRetry = async <T>(url: string, params?: any): Promise<T> => {
  const request = () => axios.get<T>(`${API_BASE_URL}${url}`, { params, timeout: REQUEST_TIMEOUT_MS });
  try {
    return (await request()).data;
  } catch (err) {
    if (!isColdStartError(err)) throw err;
    await sleep(RETRY_DELAY_MS);
    return (await request()).data;
  }
};

// Fire-and-forget request that wakes the backend up as soon as the app loads.
export const warmUpBackend = (): void => {
  axios.get(`${API_BASE_URL}/health`, { timeout: REQUEST_TIMEOUT_MS }).catch(() => {
    // Ignore: real requests have their own error handling.
  });
};

// Generic API call wrapper
const apiCall = async <T>(url: string, params?: any): Promise<T> => {
  try {
    return await getWithRetry<T>(url, params);
  } catch (err) {
    console.error(`Error fetching from ${url}:`, err);
    throw new Error(`Failed to fetch data from ${url}.`);
  }
};

// Helper for transforming stock data response
const transformStockDataResponse = (backendData: any): StockData => {
  const transformedValues: StockDataPoint[] = backendData.data.timestamps.map((timestamp: string, index: number) => ({
    datetime: timestamp,
    open: backendData.data.open[index].toString(),
    high: backendData.data.high[index].toString(),
    low: backendData.data.low[index].toString(),
    close: backendData.data.close[index].toString(),
    volume: backendData.data.volume[index].toString(),
  }));

  return {
    meta: {
      symbol: backendData.meta.symbol,
      interval: backendData.meta.interval,
      currency: backendData.meta.currency,
      exchange: backendData.meta.exchange,
      exchange_timezone: backendData.meta.exchange_timezone || 'UTC',
      type: backendData.meta.type || 'Common Stock',
    },
    values: transformedValues,
    status: backendData.status || 'ok',
  };
};

export const fetchMarketETFs = async (): Promise<MarketETF[]> => {
  const responseData = await apiCall<Record<string, MarketETF>>('/market_etfs');
  return Object.values(responseData).map((item) => ({
    ...item,
    // Older backend versions did not send display_name.
    display_name: item.display_name || item.name?.replace(/\s*ETF$/i, '') || item.symbol,
  }));
};

export const fetchQuote = async (symbol: string): Promise<Quote> => {
  return await apiCall<Quote>(`/stock/${symbol}/quote`);
};

/** Expected price range for the next trading days, from daily data. */
export const fetchForecast = async (symbol: string, horizon: number = 5): Promise<ForecastResult> => {
  return await apiCall<ForecastResult>(`/stock/${symbol}/forecast`, { horizon });
};

/** What the price did after past occurrences of each signal, next to the base rate. */
export const fetchSignalStats = async (symbol: string, horizon: number = 5): Promise<SignalStatsResult> => {
  return await apiCall<SignalStatsResult>(`/stock/${symbol}/signal_stats`, { horizon });
};

/** AI analyses that are still cached on the server. Never triggers a new (paid) model call. */
export const fetchCachedAnalyses = async (
  symbols: string[],
  timeframe: string = '1day'
): Promise<Record<string, CachedAnalysisSummary>> => {
  if (symbols.length === 0) return {};
  return await apiCall<Record<string, CachedAnalysisSummary>>('/agent/cached_analysis', {
    symbols: symbols.join(','),
    timeframe,
  });
};

export const fetchStockData = async (symbol: string, interval: string): Promise<StockData> => {
  const backendData = await apiCall<any>(`/stock/${symbol}/price`, { interval });
  return transformStockDataResponse(backendData);
};

export const searchStocks = async (keyword: string): Promise<SearchResult[]> => {
  const responseData = await apiCall<any>('/search_stock', { keyword });
  const uniqueResults: SearchResult[] = [];
  const seenSymbols = new Set<string>();

  (responseData.data || []).forEach((result: SearchResult) => {
    if (!seenSymbols.has(result.symbol)) {
      seenSymbols.add(result.symbol);
      uniqueResults.push(result);
    }
  });
  return uniqueResults;
};

export const fetchMACDData = async (symbol: string, interval: string): Promise<MACDData> => {
  return await apiCall<MACDData>(`/stock/${symbol}/macd`, { interval });
};

export const fetchRSIData = async (symbol: string, interval: string, period: number = 14): Promise<RSIData> => {
  // The backend now returns a flat structure that matches the RSIData type.
  return await apiCall<RSIData>(`/stock/${symbol}/rsi`, { interval, period });
};

export const fetchBollingerBandData = async (symbol: string, interval: string, period: number = 20, num_std: number = 2): Promise<BollingerBandData> => {
  const backendResponse = await apiCall<any>(`/stock/${symbol}/bollinger`, { interval, period, num_std });
  return {
    upper: backendResponse.bollinger.upper,
    middle: backendResponse.bollinger.middle,
    lower: backendResponse.bollinger.lower,
    timestamps: backendResponse.bollinger.timestamps,
    squeeze_markers: backendResponse.squeeze_markers,
    walking_the_bands_markers: backendResponse.walking_the_bands_markers,
    false_breakout_markers: backendResponse.false_breakout_markers,
    middle_band_support_resistance_markers: backendResponse.middle_band_support_resistance_markers,
    extreme_deviation_markers: backendResponse.extreme_deviation_markers,
    bandwidth_data: backendResponse.bandwidth_data,
    status: backendResponse.status,
    message: backendResponse.message,
  };
};

export const fetchStockNews = async (symbol: string, time_range_days: number = 7): Promise<Event[]> => {
  return await apiCall<Event[]>(`/stock/${symbol}/news`, { time_range_days });
};

export const fetchFundamentalData = async (symbol: string, period: string = "quarter", limit: number = 4): Promise<FundamentalData> => {
  const params = {
    period,
    limit,
    _: new Date().getTime(), // Cache-busting parameter
  };
  return await apiCall<FundamentalData>(`/stock/${symbol}/fundamental`, params);
};

export const fetchAgentAnalysis = async (symbol: string, timeframe: string = "1day"): Promise<AgentAnalysis> => {
  try {
    return await getWithRetry<AgentAnalysis>('/agent/analyze', { symbol, timeframe });
  } catch (err) {
    console.error(`Error fetching agent analysis for ${symbol}:`, err);
    if (axios.isAxiosError(err) && err.response?.status === 503) {
      throw new Error('The AI service is busy right now. Please try again in a few seconds.');
    }
    throw new Error(`Failed to get the AI analysis for ${symbol}. Please try again.`);
  }
};

export const fetchStockState = async (symbol: string, timeframe: string = "1day"): Promise<StockState> => {
  return await apiCall<StockState>(`/stock/${symbol}/state`, { timeframe });
};

// Chat requests can involve several tool calls plus a possible cold start, so allow more time.
const CHAT_TIMEOUT_MS = 120000;

export const sendChatMessage = async (
  userMessage: string,
  session_id: string,
  history: ChatHistoryItem[] = []
): Promise<string> => {
  try {
    // `history` lets the server restore the conversation if it lost its in-memory session
    // (e.g. after the Cloud Run instance scaled to zero).
    const response = await axios.post<{ response: string }>(
      `${API_BASE_URL}/chat/send_message`,
      { user_message: userMessage, session_id, history },
      { timeout: CHAT_TIMEOUT_MS }
    );
    return response.data.response;
  } catch (err) {
    console.error(`Error sending chat message:`, err);
    throw new Error(`Failed to send chat message.`);
  }
};