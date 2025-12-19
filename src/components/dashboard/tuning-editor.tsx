'use client';

import { useCallback, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { xdfParser } from '@/lib/xdf/parser';
import { binHandler } from '@/lib/xdf/bin-handler';
import { XDFTable } from '@/types/xdf';
import {
  Upload,
  Download,
  FileCode,
  Table2,
  ChevronRight,
  RotateCcw,
  Save,
} from 'lucide-react';

export function TuningEditor() {
  const {
    xdfFile,
    binFile,
    selectedTableId,
    selectedCategoryId,
    setXdfFile,
    setBinFile,
    setSelectedTableId,
    setSelectedCategoryId,
  } = useStore();

  const [tableData, setTableData] = useState<number[][] | null>(null);
  const [loading, setLoading] = useState(false);
  const xdfInputRef = useRef<HTMLInputElement>(null);
  const binInputRef = useRef<HTMLInputElement>(null);

  const handleXdfUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setLoading(true);
      try {
        const parsed = await xdfParser.parseFile(file);
        setXdfFile(parsed);
        setSelectedCategoryId(parsed.categories[0]?.id || null);
      } catch (error) {
        console.error('XDF parse error:', error);
        alert('Kunne ikke lese XDF-fil: ' + (error as Error).message);
      }
      setLoading(false);
    },
    [setXdfFile, setSelectedCategoryId]
  );

  const handleBinUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setLoading(true);
      try {
        const loaded = await binHandler.loadFile(file);
        setBinFile(loaded);
      } catch (error) {
        console.error('Bin load error:', error);
        alert('Kunne ikke lese bin-fil: ' + (error as Error).message);
      }
      setLoading(false);
    },
    [setBinFile]
  );

  const handleTableSelect = useCallback(
    (table: XDFTable) => {
      setSelectedTableId(table.id);
      if (binFile) {
        const data = binHandler.readTableData(table);
        setTableData(data);
      }
    },
    [binFile, setSelectedTableId]
  );

  const handleCellChange = useCallback(
    (row: number, col: number, value: string) => {
      if (!tableData) return;

      const newValue = parseFloat(value);
      if (isNaN(newValue)) return;

      const newData = tableData.map((r, ri) =>
        ri === row ? r.map((c, ci) => (ci === col ? newValue : c)) : r
      );
      setTableData(newData);
    },
    [tableData]
  );

  const handleSaveTable = useCallback(() => {
    if (!xdfFile || !selectedTableId || !tableData) return;

    const table = xdfFile.tables.find((t) => t.id === selectedTableId);
    if (!table) return;

    binHandler.writeTableData(table, tableData);
    setBinFile({
      ...binFile!,
      modified: true,
    });
  }, [xdfFile, selectedTableId, tableData, binFile, setBinFile]);

  const handleExport = useCallback(() => {
    const blob = binHandler.exportBin();
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = binFile?.name.replace('.bin', '_modified.bin') || 'modified.bin';
    a.click();
    URL.revokeObjectURL(url);
  }, [binFile]);

  const handleReset = useCallback(() => {
    binHandler.reset();
    if (selectedTableId && xdfFile) {
      const table = xdfFile.tables.find((t) => t.id === selectedTableId);
      if (table) {
        const data = binHandler.readTableData(table);
        setTableData(data);
      }
    }
    setBinFile({
      ...binFile!,
      modified: false,
    });
  }, [selectedTableId, xdfFile, binFile, setBinFile]);

  const selectedTable = xdfFile?.tables.find((t) => t.id === selectedTableId);
  const filteredTables = xdfFile?.tables.filter(
    (t) => !selectedCategoryId || t.categoryId === selectedCategoryId
  );

  return (
    <div className="flex h-full gap-4">
      {/* File Upload Panel */}
      {(!xdfFile || !binFile) && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border-2 border-dashed border-zinc-300 dark:border-zinc-700">
          <div className="text-center">
            <FileCode className="w-16 h-16 mx-auto text-zinc-400 mb-4" />
            <h3 className="text-lg font-semibold text-zinc-700 dark:text-zinc-300">
              Last opp filer for å starte
            </h3>
            <p className="text-sm text-zinc-500 mt-2">
              Du trenger både en XDF-definisjonsfil og en BIN-fil
            </p>
          </div>

          <div className="flex gap-4">
            <div>
              <input
                ref={xdfInputRef}
                type="file"
                accept=".xdf"
                onChange={handleXdfUpload}
                className="hidden"
              />
              <button
                onClick={() => xdfInputRef.current?.click()}
                disabled={loading}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg transition-colors
                  ${xdfFile
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                  }
                `}
              >
                <Upload className="w-4 h-4" />
                {xdfFile ? 'XDF lastet' : 'Last opp XDF'}
              </button>
            </div>

            <div>
              <input
                ref={binInputRef}
                type="file"
                accept=".bin,.ori,.mod"
                onChange={handleBinUpload}
                className="hidden"
              />
              <button
                onClick={() => binInputRef.current?.click()}
                disabled={loading || !xdfFile}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg transition-colors
                  ${binFile
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : xdfFile
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-zinc-300 text-zinc-500 cursor-not-allowed'
                  }
                `}
              >
                <Upload className="w-4 h-4" />
                {binFile ? 'BIN lastet' : 'Last opp BIN'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table List */}
      {xdfFile && binFile && (
        <>
          <div className="w-64 flex flex-col bg-white dark:bg-zinc-800 rounded-lg shadow overflow-hidden">
            {/* Categories */}
            <div className="p-3 border-b border-zinc-200 dark:border-zinc-700">
              <select
                value={selectedCategoryId || ''}
                onChange={(e) => setSelectedCategoryId(e.target.value || null)}
                className="w-full px-3 py-2 bg-zinc-100 dark:bg-zinc-700 rounded-lg text-sm"
              >
                <option value="">Alle kategorier</option>
                {xdfFile.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Table List */}
            <div className="flex-1 overflow-y-auto">
              {filteredTables?.map((table) => (
                <button
                  key={table.id}
                  onClick={() => handleTableSelect(table)}
                  className={`
                    w-full flex items-center gap-2 px-3 py-2 text-left text-sm transition-colors
                    ${selectedTableId === table.id
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-700/50'
                    }
                  `}
                >
                  <Table2 className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{table.title}</span>
                  <ChevronRight className="w-4 h-4 ml-auto flex-shrink-0 opacity-50" />
                </button>
              ))}
            </div>

            {/* Actions */}
            <div className="p-3 border-t border-zinc-200 dark:border-zinc-700 space-y-2">
              <button
                onClick={handleExport}
                disabled={!binFile?.modified}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-zinc-300 disabled:text-zinc-500 transition-colors"
              >
                <Download className="w-4 h-4" />
                Eksporter BIN
              </button>
              <button
                onClick={handleReset}
                disabled={!binFile?.modified}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300 rounded-lg hover:bg-zinc-300 dark:hover:bg-zinc-600 disabled:opacity-50 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Tilbakestill
              </button>
            </div>
          </div>

          {/* Table Editor */}
          <div className="flex-1 flex flex-col bg-white dark:bg-zinc-800 rounded-lg shadow overflow-hidden">
            {selectedTable && tableData ? (
              <>
                {/* Table Header */}
                <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-700">
                  <div>
                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {selectedTable.title}
                    </h3>
                    <p className="text-sm text-zinc-500">
                      {selectedTable.rows}x{selectedTable.cols} | Adresse: 0x
                      {selectedTable.address.toString(16).toUpperCase()}
                    </p>
                  </div>
                  <button
                    onClick={handleSaveTable}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    Lagre endringer
                  </button>
                </div>

                {/* Table Grid */}
                <div className="flex-1 overflow-auto p-4">
                  <div className="inline-block min-w-full">
                    <table className="border-collapse">
                      <thead>
                        <tr>
                          <th className="p-1 text-xs text-zinc-500">#</th>
                          {selectedTable.colAxis?.values?.map((v, i) => (
                            <th
                              key={i}
                              className="p-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-700"
                            >
                              {v}
                            </th>
                          )) ||
                            Array.from({ length: selectedTable.cols }).map((_, i) => (
                              <th
                                key={i}
                                className="p-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-700"
                              >
                                {i}
                              </th>
                            ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tableData.map((row, ri) => (
                          <tr key={ri}>
                            <td className="p-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-700">
                              {selectedTable.rowAxis?.values?.[ri] || ri}
                            </td>
                            {row.map((cell, ci) => (
                              <td key={ci} className="p-0">
                                <input
                                  type="number"
                                  value={cell.toFixed(2)}
                                  onChange={(e) =>
                                    handleCellChange(ri, ci, e.target.value)
                                  }
                                  className="w-16 px-1 py-0.5 text-xs text-center border border-zinc-200 dark:border-zinc-600 bg-white dark:bg-zinc-800 focus:border-blue-500 focus:outline-none"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-zinc-400">
                <div className="text-center">
                  <Table2 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Velg en tabell fra listen</p>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
