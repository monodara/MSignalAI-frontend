// frontend/src/hooks/useForecastOverlay.ts
import { useEffect, useRef } from 'react';
import { IChartApi, ISeriesApi, LineStyle, Time } from 'lightweight-charts';
import { ForecastResult } from '../types';

interface UseForecastOverlayProps {
  chart: IChartApi | null;
  forecast: ForecastResult | null;
  /** Date of the last candle; the cone starts at its close. */
  lastBarDate: string | null;
}

const toTime = (date: string): Time => (new Date(date).getTime() / 1000) as Time;

const CONE_COLOR = '#6366F1';

/**
 * Draws the expected range for the next trading days as a cone starting at the last close:
 * 80% range dashed, 50% range solid. Lightweight Charts v4 has no band fill, so the ranges are
 * outlined rather than shaded.
 */
export const useForecastOverlay = ({ chart, forecast, lastBarDate }: UseForecastOverlayProps) => {
  const seriesRef = useRef<ISeriesApi<'Line'>[]>([]);

  useEffect(() => {
    const removeSeries = () => {
      if (chart) {
        seriesRef.current.forEach((series) => {
          try {
            chart.removeSeries(series);
          } catch {
            // The chart may already have been removed together with its series.
          }
        });
      }
      seriesRef.current = [];
    };

    removeSeries();
    if (!chart || !lastBarDate || forecast?.status !== 'success' || !forecast.bands || forecast.last_close === undefined) {
      return removeSeries;
    }

    const start = { time: toTime(lastBarDate), value: forecast.last_close };
    const lines: { key: 'p10' | 'p25' | 'p75' | 'p90'; style: LineStyle; title: string }[] = [
      { key: 'p90', style: LineStyle.Dashed, title: '80%' },
      { key: 'p75', style: LineStyle.Solid, title: '50%' },
      { key: 'p25', style: LineStyle.Solid, title: '' },
      { key: 'p10', style: LineStyle.Dashed, title: '' },
    ];

    seriesRef.current = lines.map(({ key, style, title }) => {
      const series = chart.addLineSeries({
        color: CONE_COLOR,
        lineWidth: 2,
        lineStyle: style,
        title,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });
      series.setData([start, ...forecast.bands!.map((band) => ({ time: toTime(band.date), value: band[key] }))]);
      return series;
    });

    // Scroll so the newest point, now the end of the cone, is at the right edge.
    chart.timeScale().scrollToRealTime();

    return removeSeries;
  }, [chart, forecast, lastBarDate]);
};
