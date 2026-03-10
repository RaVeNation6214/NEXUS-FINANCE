'use client';

import { useEffect, useRef } from 'react';
import { createChart, ColorType } from 'lightweight-charts';
import { Candle } from '@/types';

interface Props {
  candles: Candle[];
  symbol: string;
  height?: number;
}

export default function CandlestickChart({ candles, symbol, height = 400 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!containerRef.current || candles.length === 0) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#94a3b8',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#1e2d4540' },
        horzLines: { color: '#1e2d4540' },
      },
      crosshair: {
        mode: 1,
        vertLine: { color: '#00d4ff44', width: 1, style: 0 },
        horzLine: { color: '#00d4ff44', width: 1, style: 0 },
      },
      rightPriceScale: {
        borderColor: '#1e2d45',
        scaleMargins: { top: 0.1, bottom: 0.2 },
      },
      timeScale: {
        borderColor: '#1e2d45',
        timeVisible: true,
        secondsVisible: false,
      },
      width: containerRef.current.clientWidth,
      height,
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#00ff88',
      downColor: '#ff3366',
      borderUpColor: '#00ff88',
      borderDownColor: '#ff3366',
      wickUpColor: '#00ff8880',
      wickDownColor: '#ff336680',
    });

    const volumeSeries = chart.addHistogramSeries({
      color: '#00d4ff30',
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    });

    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });

    const candleData = candles.map(c => ({
      time: Math.floor(c.ts / 1000) as any,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

    const volumeData = candles.map(c => ({
      time: Math.floor(c.ts / 1000) as any,
      value: c.volume,
      color: c.close >= c.open ? '#00ff8830' : '#ff336630',
    }));

    candleSeries.setData(candleData);
    volumeSeries.setData(volumeData);
    chart.timeScale().fitContent();

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    if (containerRef.current) resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, [candles, height]);

  return <div ref={containerRef} className="w-full" style={{ height }} />;
}
