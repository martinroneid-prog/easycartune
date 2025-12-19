// OBD-II Types for EasyCarTune

export interface OBDData {
  rpm: number;
  speed: number;
  coolantTemp: number;
  intakeTemp: number;
  throttlePosition: number;
  engineLoad: number;
  fuelPressure: number;
  timingAdvance: number;
  maf: number; // Mass Air Flow
  o2Voltage: number;
  shortTermFuelTrim: number;
  longTermFuelTrim: number;
  timestamp: number;
}

export interface OBDPid {
  pid: string;
  name: string;
  description: string;
  unit: string;
  min: number;
  max: number;
  formula: (bytes: number[]) => number;
}

export interface ConnectionStatus {
  connected: boolean;
  protocol: string | null;
  voltage: string | null;
  elmVersion: string | null;
}

export interface LogEntry {
  timestamp: number;
  data: OBDData;
}

// Standard OBD-II PIDs
export const OBD_PIDS: Record<string, OBDPid> = {
  '010C': {
    pid: '010C',
    name: 'rpm',
    description: 'Engine RPM',
    unit: 'rpm',
    min: 0,
    max: 16383.75,
    formula: (bytes) => ((bytes[0] * 256) + bytes[1]) / 4,
  },
  '010D': {
    pid: '010D',
    name: 'speed',
    description: 'Vehicle Speed',
    unit: 'km/h',
    min: 0,
    max: 255,
    formula: (bytes) => bytes[0],
  },
  '0105': {
    pid: '0105',
    name: 'coolantTemp',
    description: 'Engine Coolant Temperature',
    unit: '°C',
    min: -40,
    max: 215,
    formula: (bytes) => bytes[0] - 40,
  },
  '010F': {
    pid: '010F',
    name: 'intakeTemp',
    description: 'Intake Air Temperature',
    unit: '°C',
    min: -40,
    max: 215,
    formula: (bytes) => bytes[0] - 40,
  },
  '0111': {
    pid: '0111',
    name: 'throttlePosition',
    description: 'Throttle Position',
    unit: '%',
    min: 0,
    max: 100,
    formula: (bytes) => (bytes[0] * 100) / 255,
  },
  '0104': {
    pid: '0104',
    name: 'engineLoad',
    description: 'Calculated Engine Load',
    unit: '%',
    min: 0,
    max: 100,
    formula: (bytes) => (bytes[0] * 100) / 255,
  },
  '010A': {
    pid: '010A',
    name: 'fuelPressure',
    description: 'Fuel Pressure',
    unit: 'kPa',
    min: 0,
    max: 765,
    formula: (bytes) => bytes[0] * 3,
  },
  '010E': {
    pid: '010E',
    name: 'timingAdvance',
    description: 'Timing Advance',
    unit: '°',
    min: -64,
    max: 63.5,
    formula: (bytes) => (bytes[0] / 2) - 64,
  },
  '0110': {
    pid: '0110',
    name: 'maf',
    description: 'Mass Air Flow Rate',
    unit: 'g/s',
    min: 0,
    max: 655.35,
    formula: (bytes) => ((bytes[0] * 256) + bytes[1]) / 100,
  },
  '0114': {
    pid: '0114',
    name: 'o2Voltage',
    description: 'O2 Sensor Voltage (Bank 1, Sensor 1)',
    unit: 'V',
    min: 0,
    max: 1.275,
    formula: (bytes) => bytes[0] / 200,
  },
  '0106': {
    pid: '0106',
    name: 'shortTermFuelTrim',
    description: 'Short Term Fuel Trim',
    unit: '%',
    min: -100,
    max: 99.2,
    formula: (bytes) => ((bytes[0] - 128) * 100) / 128,
  },
  '0107': {
    pid: '0107',
    name: 'longTermFuelTrim',
    description: 'Long Term Fuel Trim',
    unit: '%',
    min: -100,
    max: 99.2,
    formula: (bytes) => ((bytes[0] - 128) * 100) / 128,
  },
};
