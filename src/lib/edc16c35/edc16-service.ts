// EDC16C35 Binary Analysis and Patch Service

import {
  EDC16ECUInfo,
  EDC16Patch,
  EDC16ChangeLogEntry,
  EDC16_PATCHES,
  ECU_DATABASE
} from '@/types/edc16c35';

class EDC16Service {
  private static instance: EDC16Service;

  private constructor() {}

  static getInstance(): EDC16Service {
    if (!EDC16Service.instance) {
      EDC16Service.instance = new EDC16Service();
    }
    return EDC16Service.instance;
  }

  /**
   * Detect ECU type from binary
   */
  detectECU(binary: Uint8Array): EDC16ECUInfo {
    const info: EDC16ECUInfo = {
      type: 'Unknown',
      software: 'Unknown',
      hardware: 'Unknown',
      fileSize: binary.length,
      processor: 'Unknown',
      readType: 'Unknown'
    };

    // Determine read type based on file size
    if (binary.length === 2097152) {
      info.readType = 'Full BDM Flash';
    } else if (binary.length === 1048576) {
      info.readType = 'OBD/K-Line Read';
    } else if (binary.length === 524288) {
      info.readType = 'Partial Read';
    } else {
      info.readType = `Custom (${(binary.length / 1024).toFixed(0)} KB)`;
    }

    // Try common locations for software version
    const versionLocations = [0x010150, 0x1E000, 0x20000, 0x10000, 0x8000];

    for (const loc of versionLocations) {
      if (loc + 20 < binary.length) {
        let versionStr = '';
        for (let i = 0; i < 20; i++) {
          const byte = binary[loc + i];
          if (byte >= 0x30 && byte <= 0x39) {
            versionStr += String.fromCharCode(byte);
          }
        }

        if (/^\d{10}$/.test(versionStr)) {
          info.software = versionStr;

          if (ECU_DATABASE[versionStr]) {
            const dbInfo = ECU_DATABASE[versionStr];
            info.type = dbInfo.type;
            info.hardware = dbInfo.hwNumber;
            info.processor = dbInfo.processor;
          }
          break;
        }
      }
    }

    // Search for "103738" pattern if not found
    if (info.software === 'Unknown') {
      const pattern = [0x31, 0x30, 0x33, 0x37, 0x33, 0x38];
      for (let i = 0; i < Math.min(binary.length, 0x100000); i++) {
        let match = true;
        for (let j = 0; j < pattern.length; j++) {
          if (binary[i + j] !== pattern[j]) {
            match = false;
            break;
          }
        }
        if (match) {
          let versionStr = '';
          for (let k = 0; k < 10; k++) {
            versionStr += String.fromCharCode(binary[i + k]);
          }
          info.software = versionStr;

          if (ECU_DATABASE[versionStr]) {
            const dbInfo = ECU_DATABASE[versionStr];
            info.type = dbInfo.type;
            info.hardware = dbInfo.hwNumber;
            info.processor = dbInfo.processor;
          }
          break;
        }
      }
    }

    // Default to EDC16C35 if 2MB file
    if (info.type === 'Unknown' && binary.length === 2097152) {
      info.type = 'EDC16C35 (Detected by size)';
      info.processor = 'MPC562';
    }

    return info;
  }

  /**
   * Find pattern in binary
   */
  findPattern(binary: Uint8Array, pattern: number[], startAddr = 0, endAddr: number | null = null): number {
    if (endAddr === null) endAddr = binary.length;

    for (let i = startAddr; i < endAddr - pattern.length; i++) {
      let match = true;
      for (let j = 0; j < pattern.length; j++) {
        if (binary[i + j] !== pattern[j]) {
          match = false;
          break;
        }
      }
      if (match) return i;
    }
    return -1;
  }

  /**
   * Detect patch states
   */
  detectPatches(binary: Uint8Array, ecuInfo: EDC16ECUInfo): EDC16Patch[] {
    const patches: EDC16Patch[] = [];
    const softwareVersion = ecuInfo.software;

    for (const [, patchDef] of Object.entries(EDC16_PATCHES)) {
      const patch: EDC16Patch = {
        ...patchDef,
        isPatched: false,
        currentValue: null,
        address: null
      };

      // Try to find the patch address
      if (patchDef.knownAddresses && patchDef.knownAddresses[softwareVersion]) {
        patch.address = patchDef.knownAddresses[softwareVersion];
      } else if (patchDef.pattern) {
        const patternAddr = this.findPattern(binary, patchDef.pattern);
        if (patternAddr !== -1) {
          patch.address = patternAddr + (patchDef.patternOffset || 0);
        }
      }

      // Check current state
      if (patch.address !== null && patch.address < binary.length) {
        if (patchDef.type === 'checkbox') {
          patch.currentValue = binary[patch.address];
          patch.isPatched = (patch.currentValue === patchDef.patchedValue);
        } else if (patchDef.type === 'dropdown' && patchDef.values) {
          const byte1 = binary[patch.address];
          const byte2 = binary[patch.address + 1];

          for (const [option, bytes] of Object.entries(patchDef.values)) {
            if (bytes[0] === byte1 && bytes[1] === byte2) {
              patch.currentValue = option;
              break;
            }
          }
          if (patch.currentValue === null) {
            patch.currentValue = `Custom (0x${byte1.toString(16).toUpperCase()}${byte2.toString(16).toUpperCase()})`;
          }
        }
      }

      patches.push(patch);
    }

    return patches;
  }

  /**
   * Calculate CRC16 (MODBUS style)
   */
  calculateCRC16(binary: Uint8Array, start: number, end: number): number {
    let crc = 0xFFFF;

    for (let i = start; i < end && i < binary.length; i++) {
      crc ^= binary[i];
      for (let bit = 0; bit < 8; bit++) {
        if (crc & 0x0001) {
          crc = (crc >> 1) ^ 0xA001;
        } else {
          crc = crc >> 1;
        }
      }
    }

    return crc;
  }

  /**
   * Apply patches to binary
   */
  applyPatches(
    binary: Uint8Array,
    patches: EDC16Patch[],
    selectedPatches: Set<string>,
    dropdownSelections: Record<string, string>
  ): { modifiedBinary: Uint8Array; changeLog: EDC16ChangeLogEntry[] } {
    const modifiedBinary = new Uint8Array(binary);
    const changeLog: EDC16ChangeLogEntry[] = [];

    // Apply checkbox patches
    patches.forEach(patch => {
      if (patch.type === 'dropdown') return;
      if (patch.address === null) return;

      const isSelected = selectedPatches.has(patch.id);
      const shouldBePatched = isSelected;

      if (shouldBePatched && !patch.isPatched && patch.patchedValue !== undefined) {
        const oldValue = modifiedBinary[patch.address];
        modifiedBinary[patch.address] = patch.patchedValue;
        changeLog.push({
          patch: patch.name,
          address: patch.address,
          oldValue: oldValue,
          newValue: patch.patchedValue
        });
      } else if (!shouldBePatched && patch.isPatched && patch.originalValue !== undefined) {
        const oldValue = modifiedBinary[patch.address];
        modifiedBinary[patch.address] = patch.originalValue;
        changeLog.push({
          patch: patch.name + ' (Reverted)',
          address: patch.address,
          oldValue: oldValue,
          newValue: patch.originalValue
        });
      }
    });

    // Apply dropdown patches
    Object.entries(dropdownSelections).forEach(([patchId, value]) => {
      const patch = patches.find(p => p.id === patchId);
      if (!patch || patch.address === null || !patch.values) return;

      const bytes = patch.values[value];
      if (!bytes) return;

      const oldByte1 = modifiedBinary[patch.address];
      const oldByte2 = modifiedBinary[patch.address + 1];

      modifiedBinary[patch.address] = bytes[0];
      modifiedBinary[patch.address + 1] = bytes[1];

      changeLog.push({
        patch: patch.name,
        address: patch.address,
        oldValue: `${oldByte1.toString(16).padStart(2, '0')}${oldByte2.toString(16).padStart(2, '0')}`,
        newValue: `${bytes[0].toString(16).padStart(2, '0')}${bytes[1].toString(16).padStart(2, '0')}`
      });
    });

    return { modifiedBinary, changeLog };
  }

  /**
   * Get checksum info for display
   */
  getChecksumInfo(binary: Uint8Array): { name: string; start: number; end: number; crc: number }[] {
    const regions = [
      { name: 'Boot Area', start: 0x000000, end: 0x010000 },
      { name: 'Program', start: 0x010000, end: 0x0C0000 },
      { name: 'Calibration', start: 0x0C0000, end: 0x100000 },
      { name: 'Maps Area', start: 0x0D0000, end: 0x0F0000 }
    ];

    return regions
      .filter(r => r.end <= binary.length)
      .map(r => ({
        ...r,
        crc: this.calculateCRC16(binary, r.start, r.end)
      }));
  }
}

export const edc16Service = EDC16Service.getInstance();
