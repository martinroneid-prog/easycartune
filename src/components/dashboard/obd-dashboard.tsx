'use client';

import { useEffect, useCallback, useState } from 'react';
import { Gauge } from '@/components/ui/gauge';
import { useStore } from '@/lib/store';
import { obdService } from '@/lib/obd/serial-service';
import { OBDData } from '@/types/obd';
import {
  Activity,
  Gauge as GaugeIcon,
  Thermometer,
  Wind,
  Fuel,
  Zap,
  Wifi,
  WifiOff,
  Play,
  Square,
} from 'lucide-react';

export function OBDDashboard() {
  const {
    obdConnected,
    obdData,
    connectionStatus,
    isLogging,
    setObdConnected,
    setObdData,
    setConnectionStatus,
    setIsLogging,
    addLogEntry,
  } = useStore();

  const [isSupported, setIsSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsSupported(obdService.isSupported());
  }, []);

  const handleConnect = useCallback(async () => {
    try {
      setError(null);
      const status = await obdService.connect();
      setConnectionStatus(status);
      setObdConnected(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed');
      setObdConnected(false);
    }
  }, [setConnectionStatus, setObdConnected]);

  const handleDisconnect = useCallback(async () => {
    await obdService.disconnect();
    setObdConnected(false);
    setConnectionStatus({
      connected: false,
      protocol: null,
      voltage: null,
      elmVersion: null,
    });
    setIsLogging(false);
  }, [setObdConnected, setConnectionStatus, setIsLogging]);

  const handleStartLogging = useCallback(() => {
    setIsLogging(true);
  }, [setIsLogging]);

  const handleStopLogging = useCallback(() => {
    setIsLogging(false);
  }, [setIsLogging]);

  // Polling loop for OBD data
  useEffect(() => {
    if (!obdConnected || !isLogging) return;

    let cancelled = false;

    const poll = async () => {
      while (!cancelled && obdConnected && isLogging) {
        try {
          const data = (await obdService.readFastData()) as OBDData;
          setObdData(data);
          addLogEntry({ timestamp: Date.now(), data });
        } catch (err) {
          console.error('Polling error:', err);
        }
        await new Promise((resolve) => setTimeout(resolve, 100)); // 10Hz
      }
    };

    poll();

    return () => {
      cancelled = true;
    };
  }, [obdConnected, isLogging, setObdData, addLogEntry]);

  // Demo data for display when not connected
  const displayData: OBDData = obdData || {
    rpm: 0,
    speed: 0,
    coolantTemp: 0,
    intakeTemp: 0,
    throttlePosition: 0,
    engineLoad: 0,
    fuelPressure: 0,
    timingAdvance: 0,
    maf: 0,
    o2Voltage: 0,
    shortTermFuelTrim: 0,
    longTermFuelTrim: 0,
    timestamp: Date.now(),
  };

  if (!isSupported) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
        <WifiOff className="w-12 h-12 text-yellow-500 mb-4" />
        <h3 className="text-lg font-semibold text-yellow-700 dark:text-yellow-400">
          Web Serial API ikke støttet
        </h3>
        <p className="text-sm text-yellow-600 dark:text-yellow-500 mt-2 text-center">
          Din nettleser støtter ikke Web Serial API. Bruk Chrome eller Edge.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Connection Status Bar */}
      <div className="flex items-center justify-between p-4 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
        <div className="flex items-center gap-4">
          {obdConnected ? (
            <Wifi className="w-6 h-6 text-green-500" />
          ) : (
            <WifiOff className="w-6 h-6 text-zinc-400" />
          )}
          <div>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">
              {obdConnected ? 'Tilkoblet' : 'Ikke tilkoblet'}
            </p>
            {connectionStatus.protocol && (
              <p className="text-sm text-zinc-500">
                {connectionStatus.protocol} | {connectionStatus.voltage}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {!obdConnected ? (
            <button
              onClick={handleConnect}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Koble til ELM327
            </button>
          ) : (
            <>
              {!isLogging ? (
                <button
                  onClick={handleStartLogging}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Play className="w-4 h-4" />
                  Start
                </button>
              ) : (
                <button
                  onClick={handleStopLogging}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Square className="w-4 h-4" />
                  Stopp
                </button>
              )}
              <button
                onClick={handleDisconnect}
                className="px-4 py-2 bg-zinc-600 text-white rounded-lg hover:bg-zinc-700 transition-colors"
              >
                Koble fra
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-700 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Main Gauges */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="flex flex-col items-center p-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <Activity className="w-6 h-6 text-blue-500 mb-2" />
          <Gauge
            value={displayData.rpm}
            min={0}
            max={8000}
            label="Turtall"
            unit="RPM"
            size="lg"
            colorStops={[
              { value: 0, color: '#22c55e' },
              { value: 0.7, color: '#eab308' },
              { value: 0.85, color: '#ef4444' },
            ]}
          />
        </div>

        <div className="flex flex-col items-center p-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <GaugeIcon className="w-6 h-6 text-green-500 mb-2" />
          <Gauge
            value={displayData.speed}
            min={0}
            max={260}
            label="Hastighet"
            unit="km/h"
            size="lg"
          />
        </div>

        <div className="flex flex-col items-center p-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <Thermometer className="w-6 h-6 text-orange-500 mb-2" />
          <Gauge
            value={displayData.coolantTemp}
            min={-40}
            max={120}
            label="Kjølevæske"
            unit="°C"
            size="lg"
            colorStops={[
              { value: 0, color: '#3b82f6' },
              { value: 0.5, color: '#22c55e' },
              { value: 0.8, color: '#ef4444' },
            ]}
          />
        </div>

        <div className="flex flex-col items-center p-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <Zap className="w-6 h-6 text-yellow-500 mb-2" />
          <Gauge
            value={displayData.throttlePosition}
            min={0}
            max={100}
            label="Gass"
            unit="%"
            size="lg"
          />
        </div>
      </div>

      {/* Secondary Gauges */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <div className="flex flex-col items-center p-3 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <Wind className="w-5 h-5 text-cyan-500 mb-1" />
          <Gauge
            value={displayData.intakeTemp}
            min={-40}
            max={80}
            label="Innsug"
            unit="°C"
            size="sm"
          />
        </div>

        <div className="flex flex-col items-center p-3 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <Activity className="w-5 h-5 text-purple-500 mb-1" />
          <Gauge
            value={displayData.engineLoad}
            min={0}
            max={100}
            label="Motor last"
            unit="%"
            size="sm"
          />
        </div>

        <div className="flex flex-col items-center p-3 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <Fuel className="w-5 h-5 text-amber-500 mb-1" />
          <Gauge
            value={displayData.fuelPressure}
            min={0}
            max={765}
            label="Drivstoff"
            unit="kPa"
            size="sm"
          />
        </div>

        <div className="flex flex-col items-center p-3 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <Zap className="w-5 h-5 text-red-500 mb-1" />
          <Gauge
            value={displayData.timingAdvance}
            min={-64}
            max={64}
            label="Tenning"
            unit="°"
            size="sm"
          />
        </div>

        <div className="flex flex-col items-center p-3 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <Wind className="w-5 h-5 text-teal-500 mb-1" />
          <Gauge
            value={displayData.maf}
            min={0}
            max={300}
            label="MAF"
            unit="g/s"
            size="sm"
          />
        </div>

        <div className="flex flex-col items-center p-3 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <Activity className="w-5 h-5 text-indigo-500 mb-1" />
          <Gauge
            value={displayData.o2Voltage}
            min={0}
            max={1.3}
            label="O2 Sensor"
            unit="V"
            size="sm"
          />
        </div>
      </div>

      {/* Fuel Trim Display */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-2">
            Kort-sikt drivstofftrim
          </h3>
          <div className="flex items-center gap-4">
            <div className="flex-1 h-4 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all duration-300"
                style={{
                  width: `${((displayData.shortTermFuelTrim + 100) / 200) * 100}%`,
                }}
              />
            </div>
            <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 w-16 text-right">
              {displayData.shortTermFuelTrim.toFixed(1)}%
            </span>
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
          <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-2">
            Lang-sikt drivstofftrim
          </h3>
          <div className="flex items-center gap-4">
            <div className="flex-1 h-4 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 transition-all duration-300"
                style={{
                  width: `${((displayData.longTermFuelTrim + 100) / 200) * 100}%`,
                }}
              />
            </div>
            <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 w-16 text-right">
              {displayData.longTermFuelTrim.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
