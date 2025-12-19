// Binary file handler for ECU bin files
import { XDFTable, XDFConstant, XDFFlag, BinFile } from '@/types/xdf';

export class BinHandler {
  private data: Uint8Array | null = null;
  private originalData: Uint8Array | null = null;
  private fileName: string = '';

  async loadFile(file: File): Promise<BinFile> {
    const arrayBuffer = await file.arrayBuffer();
    this.data = new Uint8Array(arrayBuffer);
    this.originalData = new Uint8Array(arrayBuffer);
    this.fileName = file.name;

    return {
      name: file.name,
      size: this.data.length,
      data: this.data,
      modified: false,
    };
  }

  loadFromArrayBuffer(buffer: ArrayBuffer, name: string): BinFile {
    this.data = new Uint8Array(buffer);
    this.originalData = new Uint8Array(buffer);
    this.fileName = name;

    return {
      name,
      size: this.data.length,
      data: this.data,
      modified: false,
    };
  }

  getData(): Uint8Array | null {
    return this.data;
  }

  getOriginalData(): Uint8Array | null {
    return this.originalData;
  }

  isModified(): boolean {
    if (!this.data || !this.originalData) return false;

    for (let i = 0; i < this.data.length; i++) {
      if (this.data[i] !== this.originalData[i]) {
        return true;
      }
    }
    return false;
  }

  // Read value at address
  readValue(address: number, sizeInBits: number, signed: boolean = false, lsbFirst: boolean = false): number {
    if (!this.data) throw new Error('No bin file loaded');

    const sizeInBytes = Math.ceil(sizeInBits / 8);

    if (address + sizeInBytes > this.data.length) {
      throw new Error(`Address ${address} out of bounds`);
    }

    let value = 0;

    if (lsbFirst) {
      // Little endian
      for (let i = 0; i < sizeInBytes; i++) {
        value |= this.data[address + i] << (i * 8);
      }
    } else {
      // Big endian
      for (let i = 0; i < sizeInBytes; i++) {
        value = (value << 8) | this.data[address + i];
      }
    }

    // Handle signed values
    if (signed) {
      const maxPositive = Math.pow(2, sizeInBits - 1);
      if (value >= maxPositive) {
        value -= Math.pow(2, sizeInBits);
      }
    }

    return value;
  }

  // Write value at address
  writeValue(address: number, value: number, sizeInBits: number, lsbFirst: boolean = false): void {
    if (!this.data) throw new Error('No bin file loaded');

    const sizeInBytes = Math.ceil(sizeInBits / 8);

    if (address + sizeInBytes > this.data.length) {
      throw new Error(`Address ${address} out of bounds`);
    }

    // Ensure value is within bounds
    const maxValue = Math.pow(2, sizeInBits) - 1;
    value = Math.max(0, Math.min(maxValue, Math.round(value)));

    if (lsbFirst) {
      // Little endian
      for (let i = 0; i < sizeInBytes; i++) {
        this.data[address + i] = (value >> (i * 8)) & 0xFF;
      }
    } else {
      // Big endian
      for (let i = sizeInBytes - 1; i >= 0; i--) {
        this.data[address + i] = value & 0xFF;
        value >>= 8;
      }
    }
  }

  // Read table data
  readTableData(table: XDFTable, lsbFirst: boolean = false): number[][] {
    if (!this.data) throw new Error('No bin file loaded');

    const sizeInBits = table.zAxis.dataSize;
    const sizeInBytes = Math.ceil(sizeInBits / 8);
    const result: number[][] = [];

    let address = table.address;

    for (let row = 0; row < table.rows; row++) {
      const rowData: number[] = [];
      for (let col = 0; col < table.cols; col++) {
        const rawValue = this.readValue(address, sizeInBits, false, lsbFirst);
        const scaledValue = this.applyEquation(rawValue, table.zAxis.equation);
        rowData.push(scaledValue);
        address += sizeInBytes;
      }
      result.push(rowData);
    }

    return result;
  }

  // Write table data
  writeTableData(table: XDFTable, data: number[][], lsbFirst: boolean = false): void {
    if (!this.data) throw new Error('No bin file loaded');

    const sizeInBits = table.zAxis.dataSize;
    const sizeInBytes = Math.ceil(sizeInBits / 8);

    let address = table.address;

    for (let row = 0; row < table.rows; row++) {
      for (let col = 0; col < table.cols; col++) {
        const scaledValue = data[row][col];
        const rawValue = this.reverseEquation(scaledValue, table.zAxis.equation);
        this.writeValue(address, rawValue, sizeInBits, lsbFirst);
        address += sizeInBytes;
      }
    }
  }

  // Read constant value
  readConstant(constant: XDFConstant, lsbFirst: boolean = false): number {
    const rawValue = this.readValue(constant.address, constant.dataSize, false, lsbFirst);
    return this.applyEquation(rawValue, constant.equation);
  }

  // Write constant value
  writeConstant(constant: XDFConstant, value: number, lsbFirst: boolean = false): void {
    const rawValue = this.reverseEquation(value, constant.equation);
    this.writeValue(constant.address, rawValue, constant.dataSize, lsbFirst);
  }

  // Read flag
  readFlag(flag: XDFFlag): boolean {
    if (!this.data) throw new Error('No bin file loaded');

    const byte = this.data[flag.address];
    return (byte & (1 << flag.bit)) !== 0;
  }

  // Write flag
  writeFlag(flag: XDFFlag, value: boolean): void {
    if (!this.data) throw new Error('No bin file loaded');

    if (value) {
      this.data[flag.address] |= (1 << flag.bit);
    } else {
      this.data[flag.address] &= ~(1 << flag.bit);
    }
  }

  // Apply equation (e.g., "X*0.351563" or "X/10+40")
  private applyEquation(value: number, equation: string): number {
    try {
      // Simple equation parser
      const expr = equation.replace(/X/gi, String(value));
      // eslint-disable-next-line no-eval
      return eval(expr);
    } catch {
      return value;
    }
  }

  // Reverse equation to get raw value
  private reverseEquation(scaledValue: number, equation: string): number {
    try {
      // Parse simple linear equations: X*a+b or X/a+b
      const match = equation.match(/X\s*([*/])\s*([\d.]+)\s*([+-])?\s*([\d.]+)?/i);

      if (match) {
        const [, op1, val1, op2, val2] = match;
        let result = scaledValue;

        // Reverse the constant addition/subtraction first
        if (op2 && val2) {
          result = op2 === '+' ? result - parseFloat(val2) : result + parseFloat(val2);
        }

        // Reverse the multiplication/division
        if (op1 === '*') {
          result = result / parseFloat(val1);
        } else if (op1 === '/') {
          result = result * parseFloat(val1);
        }

        return result;
      }

      // If no match, assume X*1 (identity)
      return scaledValue;
    } catch {
      return scaledValue;
    }
  }

  // Export modified bin
  exportBin(): Blob | null {
    if (!this.data) return null;
    return new Blob([this.data.buffer as BlobPart], { type: 'application/octet-stream' });
  }

  // Get diff between original and modified
  getDiff(): { address: number; original: number; modified: number }[] {
    if (!this.data || !this.originalData) return [];

    const diff: { address: number; original: number; modified: number }[] = [];

    for (let i = 0; i < this.data.length; i++) {
      if (this.data[i] !== this.originalData[i]) {
        diff.push({
          address: i,
          original: this.originalData[i],
          modified: this.data[i],
        });
      }
    }

    return diff;
  }

  // Reset to original
  reset(): void {
    if (this.originalData) {
      this.data = new Uint8Array(this.originalData);
    }
  }
}

// Singleton instance
export const binHandler = new BinHandler();
