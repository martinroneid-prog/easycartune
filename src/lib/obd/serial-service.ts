// Web Serial API service for ELM327 communication
import { OBDData, OBD_PIDS, ConnectionStatus } from '@/types/obd';

export class OBDSerialService {
  private port: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private textDecoder = new TextDecoder();
  private textEncoder = new TextEncoder();
  private buffer = '';
  private connectionStatus: ConnectionStatus = {
    connected: false,
    protocol: null,
    voltage: null,
    elmVersion: null,
  };

  async connect(): Promise<ConnectionStatus> {
    try {
      // Request serial port access
      this.port = await navigator.serial.requestPort({
        filters: [
          { usbVendorId: 0x0403 }, // FTDI
          { usbVendorId: 0x067B }, // Prolific
          { usbVendorId: 0x10C4 }, // Silicon Labs
          { usbVendorId: 0x1A86 }, // CH340
        ],
      });

      // Open the port
      await this.port.open({
        baudRate: 38400,
        dataBits: 8,
        stopBits: 1,
        parity: 'none',
      });

      // Get reader and writer
      if (this.port.readable && this.port.writable) {
        this.reader = this.port.readable.getReader();
        this.writer = this.port.writable.getWriter();
      }

      // Initialize ELM327
      await this.initializeELM327();

      this.connectionStatus.connected = true;
      return this.connectionStatus;
    } catch (error) {
      console.error('Connection failed:', error);
      throw error;
    }
  }

  private async initializeELM327(): Promise<void> {
    // Reset ELM327
    const resetResponse = await this.sendCommand('ATZ');
    this.connectionStatus.elmVersion = resetResponse.trim();

    // Echo off
    await this.sendCommand('ATE0');

    // Line feeds off
    await this.sendCommand('ATL0');

    // Headers off
    await this.sendCommand('ATH0');

    // Spaces off
    await this.sendCommand('ATS0');

    // Auto protocol
    await this.sendCommand('ATSP0');

    // Get voltage
    const voltageResponse = await this.sendCommand('ATRV');
    this.connectionStatus.voltage = voltageResponse.trim();

    // Get protocol
    const protocolResponse = await this.sendCommand('ATDP');
    this.connectionStatus.protocol = protocolResponse.trim();
  }

  async disconnect(): Promise<void> {
    try {
      if (this.reader) {
        await this.reader.cancel();
        this.reader.releaseLock();
        this.reader = null;
      }
      if (this.writer) {
        await this.writer.close();
        this.writer = null;
      }
      if (this.port) {
        await this.port.close();
        this.port = null;
      }
      this.connectionStatus = {
        connected: false,
        protocol: null,
        voltage: null,
        elmVersion: null,
      };
    } catch (error) {
      console.error('Disconnect error:', error);
    }
  }

  private async sendCommand(command: string): Promise<string> {
    if (!this.writer || !this.reader) {
      throw new Error('Not connected');
    }

    // Send command
    await this.writer.write(this.textEncoder.encode(command + '\r'));

    // Read response
    return await this.readResponse();
  }

  private async readResponse(): Promise<string> {
    if (!this.reader) {
      throw new Error('Not connected');
    }

    this.buffer = '';
    const timeout = 2000;
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const { value, done } = await this.reader.read();

      if (done) break;

      if (value) {
        this.buffer += this.textDecoder.decode(value);

        // Check for prompt character
        if (this.buffer.includes('>')) {
          break;
        }
      }
    }

    // Clean up response
    return this.buffer.replace(/>/g, '').trim();
  }

  async readPid(pid: string): Promise<number | null> {
    if (!this.connectionStatus.connected) {
      throw new Error('Not connected');
    }

    try {
      const response = await this.sendCommand(pid);

      // Parse response
      const pidInfo = OBD_PIDS[pid];
      if (!pidInfo) {
        console.warn(`Unknown PID: ${pid}`);
        return null;
      }

      // Remove spaces and parse hex bytes
      const cleanResponse = response.replace(/\s/g, '');

      // Extract data bytes (skip first 2 bytes which are the response PID)
      const dataHex = cleanResponse.slice(4);
      const bytes: number[] = [];

      for (let i = 0; i < dataHex.length; i += 2) {
        bytes.push(parseInt(dataHex.slice(i, i + 2), 16));
      }

      return pidInfo.formula(bytes);
    } catch (error) {
      console.error(`Error reading PID ${pid}:`, error);
      return null;
    }
  }

  async readAllData(): Promise<Partial<OBDData>> {
    const data: Partial<OBDData> = {
      timestamp: Date.now(),
    };

    const pids = Object.keys(OBD_PIDS);

    for (const pid of pids) {
      const pidInfo = OBD_PIDS[pid];
      const value = await this.readPid(pid);

      if (value !== null) {
        (data as Record<string, number>)[pidInfo.name] = value;
      }
    }

    return data;
  }

  async readFastData(): Promise<Partial<OBDData>> {
    // Read only essential PIDs for fast refresh
    const fastPids = ['010C', '010D', '0105', '0111', '0104'];
    const data: Partial<OBDData> = {
      timestamp: Date.now(),
    };

    for (const pid of fastPids) {
      const pidInfo = OBD_PIDS[pid];
      const value = await this.readPid(pid);

      if (value !== null) {
        (data as Record<string, number>)[pidInfo.name] = value;
      }
    }

    return data;
  }

  getConnectionStatus(): ConnectionStatus {
    return this.connectionStatus;
  }

  isSupported(): boolean {
    return 'serial' in navigator;
  }
}

// Singleton instance
export const obdService = new OBDSerialService();
