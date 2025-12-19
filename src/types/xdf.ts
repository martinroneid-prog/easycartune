// XDF File Types for EasyCarTune

export interface XDFFile {
  header: XDFHeader;
  categories: XDFCategory[];
  tables: XDFTable[];
  constants: XDFConstant[];
  flags: XDFFlag[];
}

export interface XDFHeader {
  version: string;
  title: string;
  description: string;
  author: string;
  baseOffset: number;
  defaults: XDFDefaults;
}

export interface XDFDefaults {
  dataSizeInBits: number;
  sigDigits: number;
  outputType: 'float' | 'integer';
  signed: boolean;
  lsbFirst: boolean;
}

export interface XDFCategory {
  id: string;
  name: string;
  index: number;
}

export interface XDFTable {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  address: number;
  rows: number;
  cols: number;
  rowAxis?: XDFAxis;
  colAxis?: XDFAxis;
  zAxis: XDFAxis;
  data?: number[][];
}

export interface XDFConstant {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  address: number;
  dataSize: number;
  equation: string;
  unit: string;
  min: number;
  max: number;
  value?: number;
}

export interface XDFFlag {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  address: number;
  bit: number;
  value?: boolean;
}

export interface XDFAxis {
  id: string;
  title: string;
  unit: string;
  count: number;
  dataSize: number;
  equation: string;
  min: number;
  max: number;
  labels?: string[];
  values?: number[];
  embeddedAddress?: number;
}

export interface BinFile {
  name: string;
  size: number;
  data: Uint8Array;
  modified: boolean;
}

export interface TuningProfile {
  id: string;
  name: string;
  description: string;
  vehicleInfo: VehicleInfo;
  xdfFile: string;
  binFile: string;
  createdAt: number;
  updatedAt: number;
  changes: TuningChange[];
}

export interface VehicleInfo {
  make: string;
  model: string;
  year: number;
  engine: string;
  ecuType: string;
}

export interface TuningChange {
  tableId: string;
  tableName: string;
  originalValue: number | number[];
  newValue: number | number[];
  timestamp: number;
}
