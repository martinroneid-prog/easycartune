// XDF File Parser for EasyCarTune
// Based on TunerPro XDF format specification

import {
  XDFFile,
  XDFHeader,
  XDFCategory,
  XDFTable,
  XDFConstant,
  XDFFlag,
  XDFAxis,
  XDFDefaults,
} from '@/types/xdf';

export class XDFParser {
  private xmlDoc: Document | null = null;

  async parseFile(file: File): Promise<XDFFile> {
    const text = await file.text();
    return this.parseString(text);
  }

  parseString(xmlString: string): XDFFile {
    const parser = new DOMParser();
    this.xmlDoc = parser.parseFromString(xmlString, 'text/xml');

    const parserError = this.xmlDoc.querySelector('parsererror');
    if (parserError) {
      throw new Error('Invalid XDF file: ' + parserError.textContent);
    }

    const header = this.parseHeader();
    const categories = this.parseCategories();
    const tables = this.parseTables();
    const constants = this.parseConstants();
    const flags = this.parseFlags();

    return {
      header,
      categories,
      tables,
      constants,
      flags,
    };
  }

  private parseHeader(): XDFHeader {
    const xdfFormat = this.xmlDoc?.querySelector('XDFFORMAT');
    const xdfHeader = this.xmlDoc?.querySelector('XDFHEADER');

    const defaults: XDFDefaults = {
      dataSizeInBits: this.getIntAttribute(xdfHeader, 'datalsbfirst') === 1 ? 8 : 16,
      sigDigits: 2,
      outputType: 'float',
      signed: false,
      lsbFirst: this.getIntAttribute(xdfHeader, 'datalsbfirst') === 1,
    };

    return {
      version: xdfFormat?.getAttribute('version') || '1.0',
      title: this.getTextContent(xdfHeader, 'title') || 'Untitled',
      description: this.getTextContent(xdfHeader, 'description') || '',
      author: this.getTextContent(xdfHeader, 'author') || '',
      baseOffset: this.parseHex(this.getTextContent(xdfHeader, 'BASEOFFSET') || '0'),
      defaults,
    };
  }

  private parseCategories(): XDFCategory[] {
    const categories: XDFCategory[] = [];
    const categoryNodes = this.xmlDoc?.querySelectorAll('CATEGORY');

    categoryNodes?.forEach((node, index) => {
      categories.push({
        id: node.getAttribute('index') || String(index),
        name: node.getAttribute('name') || `Category ${index}`,
        index,
      });
    });

    return categories;
  }

  private parseTables(): XDFTable[] {
    const tables: XDFTable[] = [];
    const tableNodes = this.xmlDoc?.querySelectorAll('XDFTABLE');

    tableNodes?.forEach((node) => {
      const table = this.parseTable(node);
      if (table) {
        tables.push(table);
      }
    });

    return tables;
  }

  private parseTable(node: Element): XDFTable | null {
    const id = node.getAttribute('uniqueid') || this.generateId();
    const title = this.getTextContent(node, 'title') || 'Untitled Table';
    const description = this.getTextContent(node, 'description') || '';

    // Get category
    const categoryMem = node.querySelector('CATEGORYMEM');
    const categoryId = categoryMem?.getAttribute('index') || '0';

    // Get axes
    const xAxis = node.querySelector('XDFAXIS[id="x"]');
    const yAxis = node.querySelector('XDFAXIS[id="y"]');
    const zAxis = node.querySelector('XDFAXIS[id="z"]');

    if (!zAxis) {
      return null;
    }

    // Parse dimensions
    const cols = xAxis ? this.getIntAttribute(xAxis, 'indexcount') || 1 : 1;
    const rows = yAxis ? this.getIntAttribute(yAxis, 'indexcount') || 1 : 1;

    // Get address
    const embeddedData = zAxis.querySelector('EMBEDDEDDATA');
    const address = this.parseHex(embeddedData?.getAttribute('mmedaddress') || '0');

    return {
      id,
      title,
      description,
      categoryId,
      address,
      rows,
      cols,
      rowAxis: yAxis ? this.parseAxis(yAxis) : undefined,
      colAxis: xAxis ? this.parseAxis(xAxis) : undefined,
      zAxis: this.parseAxis(zAxis),
    };
  }

  private parseAxis(node: Element): XDFAxis {
    const id = node.getAttribute('id') || 'z';
    const embeddedData = node.querySelector('EMBEDDEDDATA');

    return {
      id,
      title: this.getTextContent(node, 'title') || '',
      unit: this.getTextContent(node, 'units') || '',
      count: this.getIntAttribute(node, 'indexcount') || 1,
      dataSize: this.getIntAttribute(embeddedData, 'mmedelementsizebits') || 8,
      equation: this.getTextContent(node, 'math equation') || 'X',
      min: parseFloat(this.getTextContent(node, 'min') || '0'),
      max: parseFloat(this.getTextContent(node, 'max') || '255'),
      embeddedAddress: embeddedData
        ? this.parseHex(embeddedData.getAttribute('mmedaddress') || '0')
        : undefined,
    };
  }

  private parseConstants(): XDFConstant[] {
    const constants: XDFConstant[] = [];
    const constantNodes = this.xmlDoc?.querySelectorAll('XDFCONSTANT');

    constantNodes?.forEach((node) => {
      const id = node.getAttribute('uniqueid') || this.generateId();
      const embeddedData = node.querySelector('EMBEDDEDDATA');

      constants.push({
        id,
        title: this.getTextContent(node, 'title') || 'Untitled Constant',
        description: this.getTextContent(node, 'description') || '',
        categoryId: node.querySelector('CATEGORYMEM')?.getAttribute('index') || '0',
        address: this.parseHex(embeddedData?.getAttribute('mmedaddress') || '0'),
        dataSize: this.getIntAttribute(embeddedData, 'mmedelementsizebits') || 8,
        equation: this.getTextContent(node, 'math equation') || 'X',
        unit: this.getTextContent(node, 'units') || '',
        min: parseFloat(this.getTextContent(node, 'min') || '0'),
        max: parseFloat(this.getTextContent(node, 'max') || '255'),
      });
    });

    return constants;
  }

  private parseFlags(): XDFFlag[] {
    const flags: XDFFlag[] = [];
    const flagNodes = this.xmlDoc?.querySelectorAll('XDFFLAG');

    flagNodes?.forEach((node) => {
      const id = node.getAttribute('uniqueid') || this.generateId();
      const embeddedData = node.querySelector('EMBEDDEDDATA');

      flags.push({
        id,
        title: this.getTextContent(node, 'title') || 'Untitled Flag',
        description: this.getTextContent(node, 'description') || '',
        categoryId: node.querySelector('CATEGORYMEM')?.getAttribute('index') || '0',
        address: this.parseHex(embeddedData?.getAttribute('mmedaddress') || '0'),
        bit: this.getIntAttribute(embeddedData, 'mmedbitposition') || 0,
      });
    });

    return flags;
  }

  private getTextContent(parent: Element | null | undefined, selector: string): string {
    return parent?.querySelector(selector)?.textContent?.trim() || '';
  }

  private getIntAttribute(element: Element | null | undefined, attr: string): number {
    const value = element?.getAttribute(attr);
    return value ? parseInt(value, 10) : 0;
  }

  private parseHex(value: string): number {
    if (value.startsWith('0x') || value.startsWith('0X')) {
      return parseInt(value, 16);
    }
    // Check if it looks like hex
    if (/^[0-9A-Fa-f]+$/.test(value) && value.length > 4) {
      return parseInt(value, 16);
    }
    return parseInt(value, 10);
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 11);
  }
}

// Singleton instance
export const xdfParser = new XDFParser();
