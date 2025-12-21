// Zustand store for EasyCarTune state management
import { create } from 'zustand';
import { OBDData, ConnectionStatus, LogEntry } from '@/types/obd';
import { XDFFile, BinFile, TuningProfile } from '@/types/xdf';

interface AppState {
  // OBD State
  obdConnected: boolean;
  obdData: OBDData | null;
  connectionStatus: ConnectionStatus;
  isLogging: boolean;
  logData: LogEntry[];

  // XDF/Bin State
  xdfFile: XDFFile | null;
  binFile: BinFile | null;
  selectedTableId: string | null;
  selectedCategoryId: string | null;

  // Profiles
  profiles: TuningProfile[];
  activeProfileId: string | null;

  // UI State
  sidebarOpen: boolean;
  activeTab: 'dashboard' | 'tuning' | 'logging' | 'profiles' | 'edc16c35';

  // OBD Actions
  setObdConnected: (connected: boolean) => void;
  setObdData: (data: OBDData | null) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  setIsLogging: (logging: boolean) => void;
  addLogEntry: (entry: LogEntry) => void;
  clearLog: () => void;

  // XDF/Bin Actions
  setXdfFile: (file: XDFFile | null) => void;
  setBinFile: (file: BinFile | null) => void;
  setSelectedTableId: (id: string | null) => void;
  setSelectedCategoryId: (id: string | null) => void;

  // Profile Actions
  addProfile: (profile: TuningProfile) => void;
  updateProfile: (id: string, updates: Partial<TuningProfile>) => void;
  deleteProfile: (id: string) => void;
  setActiveProfile: (id: string | null) => void;

  // UI Actions
  setSidebarOpen: (open: boolean) => void;
  setActiveTab: (tab: 'dashboard' | 'tuning' | 'logging' | 'profiles' | 'edc16c35') => void;
}

export const useStore = create<AppState>((set) => ({
  // Initial OBD State
  obdConnected: false,
  obdData: null,
  connectionStatus: {
    connected: false,
    protocol: null,
    voltage: null,
    elmVersion: null,
  },
  isLogging: false,
  logData: [],

  // Initial XDF/Bin State
  xdfFile: null,
  binFile: null,
  selectedTableId: null,
  selectedCategoryId: null,

  // Initial Profiles State
  profiles: [],
  activeProfileId: null,

  // Initial UI State
  sidebarOpen: true,
  activeTab: 'dashboard',

  // OBD Actions
  setObdConnected: (connected) => set({ obdConnected: connected }),
  setObdData: (data) => set({ obdData: data }),
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  setIsLogging: (logging) => set({ isLogging: logging }),
  addLogEntry: (entry) =>
    set((state) => ({
      logData: [...state.logData, entry].slice(-10000), // Keep last 10000 entries
    })),
  clearLog: () => set({ logData: [] }),

  // XDF/Bin Actions
  setXdfFile: (file) => set({ xdfFile: file }),
  setBinFile: (file) => set({ binFile: file }),
  setSelectedTableId: (id) => set({ selectedTableId: id }),
  setSelectedCategoryId: (id) => set({ selectedCategoryId: id }),

  // Profile Actions
  addProfile: (profile) =>
    set((state) => ({
      profiles: [...state.profiles, profile],
    })),
  updateProfile: (id, updates) =>
    set((state) => ({
      profiles: state.profiles.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: Date.now() } : p
      ),
    })),
  deleteProfile: (id) =>
    set((state) => ({
      profiles: state.profiles.filter((p) => p.id !== id),
      activeProfileId: state.activeProfileId === id ? null : state.activeProfileId,
    })),
  setActiveProfile: (id) => set({ activeProfileId: id }),

  // UI Actions
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setActiveTab: (tab) => set({ activeTab: tab }),
}));
