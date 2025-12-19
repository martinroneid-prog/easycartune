'use client';

import { useState, useCallback } from 'react';
import { useStore } from '@/lib/store';
import { TuningProfile } from '@/types/xdf';
import { Plus, Trash2, Edit2, Car, Calendar, FileCode } from 'lucide-react';

export function ProfilesView() {
  const { profiles, activeProfileId, addProfile, deleteProfile, setActiveProfile } =
    useStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProfile, setNewProfile] = useState({
    name: '',
    description: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    engine: '',
    ecuType: '',
  });

  const handleCreateProfile = useCallback(() => {
    const profile: TuningProfile = {
      id: Math.random().toString(36).substring(2, 11),
      name: newProfile.name,
      description: newProfile.description,
      vehicleInfo: {
        make: newProfile.make,
        model: newProfile.model,
        year: newProfile.year,
        engine: newProfile.engine,
        ecuType: newProfile.ecuType,
      },
      xdfFile: '',
      binFile: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      changes: [],
    };

    addProfile(profile);
    setShowCreateModal(false);
    setNewProfile({
      name: '',
      description: '',
      make: '',
      model: '',
      year: new Date().getFullYear(),
      engine: '',
      ecuType: '',
    });
  }, [newProfile, addProfile]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Tuning-profiler
          </h2>
          <p className="text-zinc-500">
            Administrer dine bilprofiler og tuning-oppsett
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Ny profil
        </button>
      </div>

      {/* Profiles Grid */}
      {profiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border-2 border-dashed border-zinc-300 dark:border-zinc-700">
          <Car className="w-16 h-16 text-zinc-400 mb-4" />
          <h3 className="text-lg font-semibold text-zinc-700 dark:text-zinc-300">
            Ingen profiler ennå
          </h3>
          <p className="text-sm text-zinc-500 mt-2 mb-4">
            Opprett din første bilprofil for å starte
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Opprett profil
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className={`
                p-4 bg-white dark:bg-zinc-800 rounded-lg shadow cursor-pointer transition-all
                ${activeProfileId === profile.id
                  ? 'ring-2 ring-blue-500'
                  : 'hover:shadow-lg'
                }
              `}
              onClick={() => setActiveProfile(profile.id)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <Car className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {profile.name}
                    </h3>
                    <p className="text-sm text-zinc-500">
                      {profile.vehicleInfo.make} {profile.vehicleInfo.model}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      // TODO: Edit modal
                    }}
                    className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm('Er du sikker på at du vil slette denne profilen?')) {
                        deleteProfile(profile.id);
                      }
                    }}
                    className="p-1 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3 line-clamp-2">
                {profile.description || 'Ingen beskrivelse'}
              </p>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-2 py-1 bg-zinc-100 dark:bg-zinc-700 rounded">
                  {profile.vehicleInfo.year}
                </span>
                <span className="px-2 py-1 bg-zinc-100 dark:bg-zinc-700 rounded">
                  {profile.vehicleInfo.engine || 'Ukjent motor'}
                </span>
                {profile.vehicleInfo.ecuType && (
                  <span className="px-2 py-1 bg-zinc-100 dark:bg-zinc-700 rounded">
                    {profile.vehicleInfo.ecuType}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-4 mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-700 text-xs text-zinc-500">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(profile.createdAt).toLocaleDateString('nb-NO')}
                </div>
                <div className="flex items-center gap-1">
                  <FileCode className="w-3 h-3" />
                  {profile.changes.length} endringer
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md p-6 bg-white dark:bg-zinc-800 rounded-lg shadow-xl">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
              Opprett ny profil
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Profilnavn
                </label>
                <input
                  type="text"
                  value={newProfile.name}
                  onChange={(e) =>
                    setNewProfile({ ...newProfile, name: e.target.value })
                  }
                  placeholder="f.eks. Min Golf GTI"
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Merke
                  </label>
                  <input
                    type="text"
                    value={newProfile.make}
                    onChange={(e) =>
                      setNewProfile({ ...newProfile, make: e.target.value })
                    }
                    placeholder="Volkswagen"
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Modell
                  </label>
                  <input
                    type="text"
                    value={newProfile.model}
                    onChange={(e) =>
                      setNewProfile({ ...newProfile, model: e.target.value })
                    }
                    placeholder="Golf GTI"
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Årsmodell
                  </label>
                  <input
                    type="number"
                    value={newProfile.year}
                    onChange={(e) =>
                      setNewProfile({
                        ...newProfile,
                        year: parseInt(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Motor
                  </label>
                  <input
                    type="text"
                    value={newProfile.engine}
                    onChange={(e) =>
                      setNewProfile({ ...newProfile, engine: e.target.value })
                    }
                    placeholder="2.0 TSI"
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  ECU Type
                </label>
                <input
                  type="text"
                  value={newProfile.ecuType}
                  onChange={(e) =>
                    setNewProfile({ ...newProfile, ecuType: e.target.value })
                  }
                  placeholder="Bosch MED17.5.2"
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Beskrivelse
                </label>
                <textarea
                  value={newProfile.description}
                  onChange={(e) =>
                    setNewProfile({ ...newProfile, description: e.target.value })
                  }
                  rows={2}
                  placeholder="Valgfri beskrivelse..."
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-lg transition-colors"
              >
                Avbryt
              </button>
              <button
                onClick={handleCreateProfile}
                disabled={!newProfile.name || !newProfile.make || !newProfile.model}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-zinc-300 disabled:text-zinc-500 transition-colors"
              >
                Opprett
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
