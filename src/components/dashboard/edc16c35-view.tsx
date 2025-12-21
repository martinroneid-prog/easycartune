'use client';

import { useState, useCallback } from 'react';
import {
  Upload,
  Download,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  HardDrive,
  FileCode,
  Gauge,
  Wind,
  Flame,
  Zap,
  Activity,
  Thermometer,
  Timer,
  Volume2,
  Car,
  Settings,
  AlertOctagon,
  Droplets,
  Rocket
} from 'lucide-react';
import { edc16Service } from '@/lib/edc16c35/edc16-service';
import { EDC16ECUInfo, EDC16Patch, EDC16ChangeLogEntry } from '@/types/edc16c35';

// Stage Presets for Diesel Tuning
const STAGE_PRESETS = {
  stage1: {
    name: 'Stage 1 - Eco Power',
    description: 'Safe daily driver tune. DPF/EGR delete, mild power increase.',
    power: '+15-25 HP',
    torque: '+40-60 Nm',
    color: 'from-green-500 to-emerald-600',
    checkboxPatches: ['dpf_switch', 'egr_switch', 'dtc_p2002', 'dtc_p0401', 'dtc_p0402', 'dtc_p244a'],
    dropdownPatches: {
      'speed_limiter': 'Unlimited',
      'torque_limiter': '+10%',
      'smoke_limiter': '+15%'
    }
  },
  stage2: {
    name: 'Stage 2 - Sport',
    description: 'Increased performance with boost and timing mods. Upgraded intercooler recommended.',
    power: '+35-50 HP',
    torque: '+80-100 Nm',
    color: 'from-yellow-500 to-orange-600',
    checkboxPatches: ['dpf_switch', 'egr_switch', 'dtc_p2002', 'dtc_p0401', 'dtc_p0402', 'dtc_p244a', 'egr_cooler_bypass'],
    dropdownPatches: {
      'speed_limiter': 'Unlimited',
      'torque_limiter': '+20%',
      'smoke_limiter': '+30%',
      'boost_pressure': '+0.2 bar',
      'injection_timing': '+2 deg',
      'rpm_limiter': '5000 RPM'
    }
  },
  stage3: {
    name: 'Stage 3 - Race',
    description: 'Maximum power. Requires hybrid turbo, upgraded injectors, and supporting mods.',
    power: '+60-80 HP',
    torque: '+120-150 Nm',
    color: 'from-red-500 to-pink-600',
    checkboxPatches: ['dpf_switch', 'egr_switch', 'dtc_p2002', 'dtc_p0401', 'dtc_p0402', 'dtc_p244a', 'egr_cooler_bypass', 'swirl_flap_delete', 'intake_flap_delete'],
    dropdownPatches: {
      'speed_limiter': 'Unlimited',
      'torque_limiter': '+30%',
      'smoke_limiter': '+50%',
      'boost_pressure': '+0.4 bar',
      'injection_timing': '+4 deg',
      'rail_pressure': '1800 bar',
      'rpm_limiter': '5200 RPM',
      'launch_control': '3000 RPM'
    }
  }
};

export function EDC16C35View() {
  const [binary, setBinary] = useState<Uint8Array | null>(null);
  const [modifiedBinary, setModifiedBinary] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [ecuInfo, setEcuInfo] = useState<EDC16ECUInfo | null>(null);
  const [patches, setPatches] = useState<EDC16Patch[]>([]);
  const [selectedPatches, setSelectedPatches] = useState<Set<string>>(new Set());
  const [dropdownSelections, setDropdownSelections] = useState<Record<string, string>>({});
  const [changeLog, setChangeLog] = useState<EDC16ChangeLogEntry[]>([]);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'info' | 'success' | 'error' | 'warning' } | null>(null);
  const [activeStage, setActiveStage] = useState<string | null>(null);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setStatusMessage({ text: `Loading ${file.name}...`, type: 'info' });

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        setBinary(data);
        setModifiedBinary(null);
        setChangeLog([]);

        // Analyze binary
        const info = edc16Service.detectECU(data);
        setEcuInfo(info);

        // Detect patches
        const detectedPatches = edc16Service.detectPatches(data, info);
        setPatches(detectedPatches);

        // Pre-select already patched items
        const preSelected = new Set<string>();
        detectedPatches.forEach(p => {
          if (p.type !== 'dropdown' && p.isPatched) {
            preSelected.add(p.id);
          }
        });
        setSelectedPatches(preSelected);

        // Initialize dropdown selections
        const dropdowns: Record<string, string> = {};
        detectedPatches.forEach(p => {
          if (p.type === 'dropdown' && p.currentValue && typeof p.currentValue === 'string') {
            dropdowns[p.id] = p.currentValue;
          }
        });
        setDropdownSelections(dropdowns);

        setStatusMessage({ text: `Loaded! Found ${detectedPatches.length} patches.`, type: 'success' });
      } catch (error) {
        setStatusMessage({ text: `Error: ${error}`, type: 'error' });
      }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const handleTogglePatch = useCallback((patchId: string, checked: boolean) => {
    setSelectedPatches(prev => {
      const next = new Set(prev);
      if (checked) {
        next.add(patchId);
      } else {
        next.delete(patchId);
      }
      return next;
    });
  }, []);

  const handleDropdownChange = useCallback((patchId: string, value: string) => {
    setDropdownSelections(prev => ({ ...prev, [patchId]: value }));
  }, []);

  const applyStagePreset = useCallback((stageKey: string) => {
    const preset = STAGE_PRESETS[stageKey as keyof typeof STAGE_PRESETS];
    if (!preset) return;

    // Clear current selections
    const newSelected = new Set<string>();
    const newDropdowns: Record<string, string> = {};

    // Apply checkbox patches
    preset.checkboxPatches.forEach(patchId => {
      newSelected.add(patchId);
    });

    // Apply dropdown patches
    Object.entries(preset.dropdownPatches).forEach(([patchId, value]) => {
      newDropdowns[patchId] = value;
    });

    setSelectedPatches(newSelected);
    setDropdownSelections(newDropdowns);
    setActiveStage(stageKey);
    setStatusMessage({
      text: `${preset.name} preset applied! ${preset.checkboxPatches.length} patches + ${Object.keys(preset.dropdownPatches).length} adjustments selected.`,
      type: 'success'
    });
  }, []);

  const clearAllSelections = useCallback(() => {
    setSelectedPatches(new Set());
    setDropdownSelections({});
    setActiveStage(null);
    setStatusMessage({ text: 'All selections cleared.', type: 'info' });
  }, []);

  const handleApplyPatches = useCallback(() => {
    if (!binary) {
      setStatusMessage({ text: 'No binary loaded!', type: 'error' });
      return;
    }

    if (selectedPatches.size === 0 && Object.keys(dropdownSelections).length === 0) {
      setStatusMessage({ text: 'No patches selected!', type: 'error' });
      return;
    }

    setStatusMessage({ text: 'Applying patches...', type: 'info' });

    try {
      const result = edc16Service.applyPatches(binary, patches, selectedPatches, dropdownSelections);
      setModifiedBinary(result.modifiedBinary);
      setChangeLog(result.changeLog);
      setStatusMessage({ text: `Applied ${result.changeLog.length} changes. Ready to export.`, type: 'success' });
    } catch (error) {
      setStatusMessage({ text: `Error: ${error}`, type: 'error' });
    }
  }, [binary, patches, selectedPatches, dropdownSelections]);

  const handleExport = useCallback(() => {
    if (!binary) {
      setStatusMessage({ text: 'No binary loaded!', type: 'error' });
      return;
    }

    const dataToExport = modifiedBinary || binary;
    const blob = new Blob([new Uint8Array(dataToExport)], { type: 'application/octet-stream' });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const baseName = fileName.replace('.bin', '');
    const exportName = `${baseName}_MODIFIED_${timestamp}.bin`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setStatusMessage({ text: `Exported: ${exportName}`, type: 'success' });
  }, [binary, modifiedBinary, fileName]);

  const handleReset = useCallback(() => {
    setBinary(null);
    setModifiedBinary(null);
    setFileName('');
    setEcuInfo(null);
    setPatches([]);
    setSelectedPatches(new Set());
    setDropdownSelections({});
    setChangeLog([]);
    setStatusMessage({ text: 'Tool reset.', type: 'info' });
  }, []);

  const checksumInfo = binary ? edc16Service.getChecksumInfo(modifiedBinary || binary) : [];

  return (
    <div className="space-y-6">
      {/* Status Message */}
      {statusMessage && (
        <div className={`p-4 rounded-lg border-l-4 ${
          statusMessage.type === 'success' ? 'bg-green-500/10 border-green-500 text-green-400' :
          statusMessage.type === 'error' ? 'bg-red-500/10 border-red-500 text-red-400' :
          statusMessage.type === 'warning' ? 'bg-yellow-500/10 border-yellow-500 text-yellow-400' :
          'bg-blue-500/10 border-blue-500 text-blue-400'
        }`}>
          {statusMessage.text}
        </div>
      )}

      {/* File Upload Section */}
      <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <Upload className="w-5 h-5 text-orange-500" />
          1. Load Binary File
        </h2>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            Choose File
            <input
              type="file"
              accept=".bin"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          <span className="text-zinc-600 dark:text-zinc-400">
            {fileName || 'No file selected'}
          </span>
        </div>
      </div>

      {/* ECU Info Section */}
      {ecuInfo && (
        <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-orange-500" />
            2. ECU Information
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <InfoCard label="ECU Type" value={ecuInfo.type} icon={<Cpu className="w-4 h-4" />} />
            <InfoCard label="Software" value={ecuInfo.software} icon={<FileCode className="w-4 h-4" />} />
            <InfoCard label="Hardware" value={ecuInfo.hardware} icon={<HardDrive className="w-4 h-4" />} />
            <InfoCard label="File Size" value={`${(ecuInfo.fileSize / 1024).toFixed(0)} KB`} icon={<HardDrive className="w-4 h-4" />} />
            <InfoCard label="Processor" value={ecuInfo.processor} icon={<Cpu className="w-4 h-4" />} />
            <InfoCard label="Read Type" value={ecuInfo.readType} icon={<Gauge className="w-4 h-4" />} />
          </div>
        </div>
      )}

      {/* Stage Presets Section */}
      {patches.length > 0 && (
        <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <Rocket className="w-5 h-5 text-orange-500" />
            3. Quick Stage Presets
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            {Object.entries(STAGE_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                onClick={() => applyStagePreset(key)}
                className={`relative overflow-hidden rounded-xl p-4 text-left transition-all transform hover:scale-[1.02] ${
                  activeStage === key
                    ? 'ring-2 ring-orange-500 ring-offset-2 ring-offset-zinc-800'
                    : 'hover:shadow-lg'
                }`}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${preset.color} opacity-90`} />
                <div className="relative z-10 text-white">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-lg">{preset.name}</h3>
                    {activeStage === key && (
                      <CheckCircle2 className="w-5 h-5" />
                    )}
                  </div>
                  <p className="text-sm opacity-90 mb-3">{preset.description}</p>
                  <div className="flex gap-4 text-sm">
                    <div className="bg-white/20 rounded px-2 py-1">
                      <span className="font-bold">{preset.power}</span>
                    </div>
                    <div className="bg-white/20 rounded px-2 py-1">
                      <span className="font-bold">{preset.torque}</span>
                    </div>
                  </div>
                  <div className="mt-3 text-xs opacity-75">
                    {preset.checkboxPatches.length} patches + {Object.keys(preset.dropdownPatches).length} adjustments
                  </div>
                </div>
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={clearAllSelections}
              className="flex items-center gap-2 px-4 py-2 bg-zinc-600 hover:bg-zinc-700 text-white rounded-lg text-sm transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Clear All
            </button>
            {activeStage && (
              <span className="flex items-center gap-2 px-4 py-2 bg-orange-500/20 text-orange-400 rounded-lg text-sm">
                <CheckCircle2 className="w-4 h-4" />
                {STAGE_PRESETS[activeStage as keyof typeof STAGE_PRESETS].name} selected
              </span>
            )}
          </div>
        </div>
      )}

      {/* Patches Section - Grouped by Category */}
      {patches.length > 0 && (
        <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <FileCode className="w-5 h-5 text-orange-500" />
            4. Available Patches ({patches.length})
          </h2>

          {/* Group patches by category */}
          {Object.entries(
            patches.reduce((groups, patch) => {
              const category = patch.category || 'Other';
              if (!groups[category]) groups[category] = [];
              groups[category].push(patch);
              return groups;
            }, {} as Record<string, typeof patches>)
          ).sort(([a], [b]) => {
            // Custom sort order for categories
            const order = ['DPF', 'EGR', 'DTC', 'Turbo', 'Injection', 'Power', 'Limiters', 'Performance', 'Intake', 'Sensors', 'Features', 'Cold Start', 'Cooling', 'Driveability', 'Sound'];
            const aIndex = order.indexOf(a);
            const bIndex = order.indexOf(b);
            if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
            if (aIndex === -1) return 1;
            if (bIndex === -1) return -1;
            return aIndex - bIndex;
          }).map(([category, categoryPatches]) => (
            <div key={category} className="mb-6 last:mb-0">
              <div className="flex items-center gap-2 mb-3">
                <CategoryIcon category={category} />
                <h3 className="text-md font-semibold text-zinc-700 dark:text-zinc-300">
                  {category}
                </h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400">
                  {categoryPatches.length}
                </span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {categoryPatches.map(patch => (
                  <PatchCard
                    key={patch.id}
                    patch={patch}
                    isSelected={selectedPatches.has(patch.id)}
                    dropdownValue={dropdownSelections[patch.id]}
                    onToggle={handleTogglePatch}
                    onDropdownChange={handleDropdownChange}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Checksum Section */}
      {checksumInfo.length > 0 && (
        <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-orange-500" />
            5. Checksum Status
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {checksumInfo.map(cs => (
              <div key={cs.name} className="bg-zinc-100 dark:bg-zinc-700 rounded-lg p-3 text-center">
                <div className="text-xs text-zinc-500 dark:text-zinc-400 uppercase">{cs.name}</div>
                <div className="text-lg font-mono text-green-500 mt-1">
                  0x{cs.crc.toString(16).toUpperCase().padStart(4, '0')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions Section */}
      {binary && (
        <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <Gauge className="w-5 h-5 text-orange-500" />
            6. Actions
          </h2>
          <div className="flex flex-wrap gap-4 justify-center">
            <button
              onClick={handleApplyPatches}
              className="flex items-center gap-2 px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-semibold transition-colors"
            >
              <CheckCircle2 className="w-5 h-5" />
              Apply Selected Patches
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold transition-colors"
            >
              <Download className="w-5 h-5" />
              Export Modified File
            </button>
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-6 py-3 bg-zinc-600 hover:bg-zinc-700 text-white rounded-lg font-semibold transition-colors"
            >
              <RotateCcw className="w-5 h-5" />
              Reset
            </button>
          </div>
        </div>
      )}

      {/* Change Log Section */}
      {changeLog.length > 0 && (
        <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <FileCode className="w-5 h-5 text-orange-500" />
            7. Changes Made
          </h2>
          <div className="bg-zinc-100 dark:bg-zinc-900 rounded-lg p-4 max-h-60 overflow-y-auto">
            {changeLog.map((change, idx) => (
              <div key={idx} className="font-mono text-sm py-2 border-b border-zinc-200 dark:border-zinc-700 last:border-0">
                <span className="text-zinc-900 dark:text-zinc-100 font-semibold">{change.patch}</span>
                <br />
                <span className="text-blue-500">
                  0x{typeof change.address === 'number' ? change.address.toString(16).toUpperCase().padStart(6, '0') : change.address}
                </span>
                {': '}
                <span className="text-red-400">0x{change.oldValue.toString(16).toUpperCase()}</span>
                {' -> '}
                <span className="text-green-400">0x{change.newValue.toString(16).toUpperCase()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Info Card Component
function InfoCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="bg-zinc-100 dark:bg-zinc-700 rounded-lg p-3 border-l-4 border-orange-500">
      <div className="flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 uppercase mb-1">
        {icon}
        {label}
      </div>
      <div className="text-sm font-semibold text-orange-500 truncate">{value}</div>
    </div>
  );
}

// Patch Card Component
function PatchCard({
  patch,
  isSelected,
  dropdownValue,
  onToggle,
  onDropdownChange
}: {
  patch: EDC16Patch;
  isSelected: boolean;
  dropdownValue?: string;
  onToggle: (id: string, checked: boolean) => void;
  onDropdownChange: (id: string, value: string) => void;
}) {
  const riskColor = patch.risk === 'High' ? 'text-red-400 bg-red-500/10' :
                    patch.risk === 'Medium' ? 'text-yellow-400 bg-yellow-500/10' :
                    'text-green-400 bg-green-500/10';

  return (
    <div className={`bg-zinc-100 dark:bg-zinc-700 rounded-lg p-4 border-2 transition-colors ${
      isSelected ? 'border-orange-500' : 'border-transparent hover:border-zinc-500'
    }`}>
      <div className="flex items-start gap-3">
        {patch.type === 'checkbox' && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => onToggle(patch.id, e.target.checked)}
            disabled={patch.address === null}
            className="mt-1 w-5 h-5 accent-orange-500"
          />
        )}
        <div className="flex-1">
          <div className="font-semibold text-orange-500">{patch.name}</div>
          <div className={`text-xs mt-1 ${patch.isPatched ? 'text-red-400' : 'text-green-400'}`}>
            {patch.isPatched ? 'PATCHED (Modified)' : 'ORIGINAL (Stock)'}
            {patch.address !== null && (
              <span className="text-blue-400 ml-2">@ 0x{patch.address.toString(16).toUpperCase()}</span>
            )}
            {patch.address === null && (
              <span className="text-zinc-500 ml-2">(Address not found)</span>
            )}
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">{patch.description}</p>

          <div className="flex flex-wrap gap-2 mt-2">
            <span className={`text-xs px-2 py-1 rounded ${riskColor}`}>
              {patch.risk} Risk
            </span>
            <span className="text-xs px-2 py-1 rounded bg-purple-500/10 text-purple-400">
              {patch.category}
            </span>
          </div>

          {patch.type === 'dropdown' && patch.options && (
            <select
              value={dropdownValue || patch.currentValue || ''}
              onChange={(e) => onDropdownChange(patch.id, e.target.value)}
              disabled={patch.address === null}
              className="mt-3 w-full px-3 py-2 bg-zinc-200 dark:bg-zinc-600 rounded-lg border-2 border-orange-500 text-orange-500 font-semibold"
            >
              {patch.options.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          )}

          {patch.benefits && patch.benefits.length > 0 && (
            <div className="text-xs text-green-400 mt-2 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              {patch.benefits.join(' | ')}
            </div>
          )}
          {patch.warnings && patch.warnings.length > 0 && (
            <div className="text-xs text-red-400 mt-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              {patch.warnings.join(' | ')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Category Icon Component
function CategoryIcon({ category }: { category: string }) {
  const iconClass = "w-5 h-5";

  const icons: Record<string, React.ReactNode> = {
    'DPF': <Flame className={`${iconClass} text-orange-500`} />,
    'EGR': <Wind className={`${iconClass} text-green-500`} />,
    'DTC': <AlertOctagon className={`${iconClass} text-red-500`} />,
    'Turbo': <Zap className={`${iconClass} text-blue-500`} />,
    'Injection': <Droplets className={`${iconClass} text-cyan-500`} />,
    'Power': <Activity className={`${iconClass} text-purple-500`} />,
    'Limiters': <Gauge className={`${iconClass} text-yellow-500`} />,
    'Performance': <Rocket className={`${iconClass} text-pink-500`} />,
    'Intake': <Wind className={`${iconClass} text-teal-500`} />,
    'Sensors': <Cpu className={`${iconClass} text-indigo-500`} />,
    'Features': <Settings className={`${iconClass} text-gray-500`} />,
    'Cold Start': <Timer className={`${iconClass} text-blue-400`} />,
    'Cooling': <Thermometer className={`${iconClass} text-sky-500`} />,
    'Driveability': <Car className={`${iconClass} text-emerald-500`} />,
    'Sound': <Volume2 className={`${iconClass} text-violet-500`} />,
  };

  return icons[category] || <FileCode className={`${iconClass} text-zinc-500`} />;
}
