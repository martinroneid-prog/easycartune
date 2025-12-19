'use client';

import { useMemo, useCallback } from 'react';
import { useStore } from '@/lib/store';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Download, Trash2 } from 'lucide-react';

export function LoggingView() {
  const { logData, clearLog } = useStore();

  const chartData = useMemo(() => {
    // Get last 200 data points for chart
    return logData.slice(-200).map((entry) => ({
      time: new Date(entry.timestamp).toLocaleTimeString(),
      rpm: entry.data.rpm || 0,
      speed: entry.data.speed || 0,
      coolantTemp: entry.data.coolantTemp || 0,
      throttle: entry.data.throttlePosition || 0,
      load: entry.data.engineLoad || 0,
    }));
  }, [logData]);

  const handleExportCSV = useCallback(() => {
    if (logData.length === 0) return;

    const headers = [
      'Timestamp',
      'RPM',
      'Speed',
      'Coolant Temp',
      'Intake Temp',
      'Throttle',
      'Engine Load',
      'Fuel Pressure',
      'Timing Advance',
      'MAF',
      'O2 Voltage',
      'Short Term Fuel Trim',
      'Long Term Fuel Trim',
    ];

    const rows = logData.map((entry) => [
      new Date(entry.timestamp).toISOString(),
      entry.data.rpm || '',
      entry.data.speed || '',
      entry.data.coolantTemp || '',
      entry.data.intakeTemp || '',
      entry.data.throttlePosition || '',
      entry.data.engineLoad || '',
      entry.data.fuelPressure || '',
      entry.data.timingAdvance || '',
      entry.data.maf || '',
      entry.data.o2Voltage || '',
      entry.data.shortTermFuelTrim || '',
      entry.data.longTermFuelTrim || '',
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `easycartune_log_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [logData]);

  return (
    <div className="space-y-6">
      {/* Stats Bar */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
        <div className="flex gap-6">
          <div>
            <p className="text-sm text-zinc-500">Datapunkter</p>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {logData.length.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-sm text-zinc-500">Varighet</p>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {logData.length > 1
                ? `${((logData[logData.length - 1].timestamp - logData[0].timestamp) / 1000).toFixed(0)}s`
                : '0s'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportCSV}
            disabled={logData.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-zinc-300 disabled:text-zinc-500 transition-colors"
          >
            <Download className="w-4 h-4" />
            Eksporter CSV
          </button>
          <button
            onClick={clearLog}
            disabled={logData.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-zinc-300 disabled:text-zinc-500 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Slett log
          </button>
        </div>
      </div>

      {/* RPM & Speed Chart */}
      <div className="p-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
          Turtall & Hastighet
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="time" stroke="#9ca3af" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="rpm" stroke="#3b82f6" />
              <YAxis yAxisId="speed" orientation="right" stroke="#22c55e" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: 'none',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              <Line
                yAxisId="rpm"
                type="monotone"
                dataKey="rpm"
                stroke="#3b82f6"
                name="RPM"
                dot={false}
                strokeWidth={2}
              />
              <Line
                yAxisId="speed"
                type="monotone"
                dataKey="speed"
                stroke="#22c55e"
                name="Hastighet (km/h)"
                dot={false}
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Temperature & Load Chart */}
      <div className="p-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
          Temperatur & Belastning
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="time" stroke="#9ca3af" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="temp" stroke="#f97316" />
              <YAxis yAxisId="percent" orientation="right" stroke="#8b5cf6" domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: 'none',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="coolantTemp"
                stroke="#f97316"
                name="Kjølevæske (°C)"
                dot={false}
                strokeWidth={2}
              />
              <Line
                yAxisId="percent"
                type="monotone"
                dataKey="throttle"
                stroke="#8b5cf6"
                name="Gass (%)"
                dot={false}
                strokeWidth={2}
              />
              <Line
                yAxisId="percent"
                type="monotone"
                dataKey="load"
                stroke="#ec4899"
                name="Motorlast (%)"
                dot={false}
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Data Table */}
      <div className="p-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
          Siste målinger
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-700">
                <th className="px-3 py-2 text-left text-zinc-500">Tid</th>
                <th className="px-3 py-2 text-right text-zinc-500">RPM</th>
                <th className="px-3 py-2 text-right text-zinc-500">km/h</th>
                <th className="px-3 py-2 text-right text-zinc-500">Kjølevæske</th>
                <th className="px-3 py-2 text-right text-zinc-500">Gass</th>
                <th className="px-3 py-2 text-right text-zinc-500">Last</th>
              </tr>
            </thead>
            <tbody>
              {logData
                .slice(-20)
                .reverse()
                .map((entry, i) => (
                  <tr
                    key={i}
                    className="border-b border-zinc-100 dark:border-zinc-700/50"
                  >
                    <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {entry.data.rpm?.toFixed(0) || '-'}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {entry.data.speed?.toFixed(0) || '-'}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {entry.data.coolantTemp?.toFixed(0) || '-'}°C
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {entry.data.throttlePosition?.toFixed(1) || '-'}%
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {entry.data.engineLoad?.toFixed(1) || '-'}%
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
