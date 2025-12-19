'use client';

import { useMemo } from 'react';

interface GaugeProps {
  value: number;
  min: number;
  max: number;
  label: string;
  unit: string;
  size?: 'sm' | 'md' | 'lg';
  colorStops?: { value: number; color: string }[];
}

export function Gauge({
  value,
  min,
  max,
  label,
  unit,
  size = 'md',
  colorStops = [
    { value: 0, color: '#22c55e' },
    { value: 0.6, color: '#eab308' },
    { value: 0.85, color: '#ef4444' },
  ],
}: GaugeProps) {
  const dimensions = {
    sm: { width: 120, height: 80, strokeWidth: 8, fontSize: 14 },
    md: { width: 160, height: 100, strokeWidth: 10, fontSize: 18 },
    lg: { width: 200, height: 120, strokeWidth: 12, fontSize: 24 },
  };

  const { width, height, strokeWidth, fontSize } = dimensions[size];
  const radius = width / 2 - strokeWidth;
  const circumference = Math.PI * radius;

  const percentage = useMemo(() => {
    const clamped = Math.max(min, Math.min(max, value));
    return (clamped - min) / (max - min);
  }, [value, min, max]);

  const strokeDashoffset = circumference * (1 - percentage);

  const currentColor = useMemo(() => {
    for (let i = colorStops.length - 1; i >= 0; i--) {
      if (percentage >= colorStops[i].value) {
        return colorStops[i].color;
      }
    }
    return colorStops[0].color;
  }, [percentage, colorStops]);

  return (
    <div className="flex flex-col items-center">
      <svg width={width} height={height} className="overflow-visible">
        {/* Background arc */}
        <path
          d={`M ${strokeWidth} ${height} A ${radius} ${radius} 0 0 1 ${width - strokeWidth} ${height}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-zinc-200 dark:text-zinc-700"
        />
        {/* Value arc */}
        <path
          d={`M ${strokeWidth} ${height} A ${radius} ${radius} 0 0 1 ${width - strokeWidth} ${height}`}
          fill="none"
          stroke={currentColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-300"
        />
        {/* Value text */}
        <text
          x={width / 2}
          y={height - 10}
          textAnchor="middle"
          className="fill-zinc-900 dark:fill-zinc-100 font-bold"
          style={{ fontSize: fontSize }}
        >
          {value.toFixed(0)}
        </text>
        {/* Unit text */}
        <text
          x={width / 2}
          y={height + 12}
          textAnchor="middle"
          className="fill-zinc-500 dark:fill-zinc-400"
          style={{ fontSize: fontSize * 0.6 }}
        >
          {unit}
        </text>
      </svg>
      <span className="mt-1 text-sm font-medium text-zinc-600 dark:text-zinc-400">
        {label}
      </span>
    </div>
  );
}
