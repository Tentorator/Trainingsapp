import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Exercise, UserProfile, Workout } from '../types';
import { STANDARD_EXERCISES } from '../data/exercises';
import { supabase, supabaseConfigured } from './supabase';

export function newId(): string {
  return crypto.randomUUID();
}

export const DEFAULT_ACCENT = '#38bdf8';

interface AppState {
  workouts: Workout[];
  customExercises: Exercise[];
  profile: UserProfile;
  /** Akzentfarbe der App (lokal pro Gerät) */
  accentColor: string;
  /** Supabase-User-ID, wenn eingeloggt */
  userId: string | null;
  syncState: 'idle' | 'syncing' | 'error';

  addWorkout: (w: Workout) => void;
  updateWorkout: (w: Workout) => void;
  deleteWorkout: (id: string) => void;
  addCustomExercise: (e: Exercise) => void;
  setProfile: (p: UserProfile) => void;
  setAccentColor: (c: string) => void;
  setUserId: (id: string | null) => void;

  /** Alle Übungen (Standard + eigene) */
  allExercises: () => Exercise[];
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      workouts: [],
      customExercises: [],
      profile: {},
      accentColor: DEFAULT_ACCENT,
      userId: null,
      syncState: 'idle',

      addWorkout: (w) => {
        set((s) => ({ workouts: [...s.workouts, w] }));
        void pushWorkout(w);
      },
      updateWorkout: (w) => {
        set((s) => ({
          workouts: s.workouts.map((x) => (x.id === w.id ? w : x)),
        }));
        void pushWorkout(w);
      },
      deleteWorkout: (id) => {
        set((s) => ({ workouts: s.workouts.filter((x) => x.id !== id) }));
        void removeWorkout(id);
      },
      addCustomExercise: (e) => {
        set((s) => ({ customExercises: [...s.customExercises, e] }));
        void pushExercise(e);
      },
      setProfile: (p) => {
        set({ profile: p });
        void pushProfile(p);
      },
      setAccentColor: (c) => set({ accentColor: c }),
      setUserId: (id) => set({ userId: id }),

      allExercises: () => [...STANDARD_EXERCISES, ...get().customExercises],
    }),
    {
      name: 'trainingsapp',
      partialize: (s) => ({
        workouts: s.workouts,
        customExercises: s.customExercises,
        profile: s.profile,
        accentColor: s.accentColor,
      }),
    },
  ),
);

// ── Supabase-Sync (nur aktiv, wenn Keys konfiguriert und eingeloggt) ──

function uid(): string | null {
  return supabaseConfigured ? useStore.getState().userId : null;
}

async function pushWorkout(w: Workout) {
  const userId = uid();
  if (!supabase || !userId) return;
  useStore.setState({ syncState: 'syncing' });
  const { error } = await supabase.from('workouts').upsert({
    id: w.id,
    user_id: userId,
    date: w.date,
    duration_min: w.durationMin ?? null,
    notes: w.notes ?? null,
    sets: w.sets,
    updated_at: w.updatedAt,
  });
  useStore.setState({ syncState: error ? 'error' : 'idle' });
}

async function removeWorkout(id: string) {
  const userId = uid();
  if (!supabase || !userId) return;
  await supabase.from('workouts').delete().eq('id', id).eq('user_id', userId);
}

async function pushExercise(e: Exercise) {
  const userId = uid();
  if (!supabase || !userId) return;
  await supabase.from('custom_exercises').upsert({
    id: e.id,
    user_id: userId,
    name: e.name,
    category: e.category,
    equipment: e.equipment,
    muscles: e.muscles,
  });
}

async function pushProfile(p: UserProfile) {
  const userId = uid();
  if (!supabase || !userId) return;
  await supabase.from('profiles').upsert({ user_id: userId, data: p });
}

/**
 * Beim Login: Server-Stand laden und mit lokalem Stand zusammenführen
 * (last-write-wins pro Workout über updated_at), danach lokalen
 * Mehrbestand hochladen.
 */
export async function fullSync(): Promise<void> {
  const userId = uid();
  if (!supabase || !userId) return;
  useStore.setState({ syncState: 'syncing' });
  try {
    const [{ data: remoteWorkouts }, { data: remoteExercises }, { data: remoteProfile }] =
      await Promise.all([
        supabase.from('workouts').select('*').eq('user_id', userId),
        supabase.from('custom_exercises').select('*').eq('user_id', userId),
        supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
      ]);

    const local = useStore.getState();
    const merged = new Map<string, Workout>();
    for (const w of local.workouts) merged.set(w.id, w);
    for (const r of remoteWorkouts ?? []) {
      const remote: Workout = {
        id: r.id,
        date: r.date,
        durationMin: r.duration_min ?? undefined,
        notes: r.notes ?? undefined,
        sets: r.sets ?? [],
        updatedAt: r.updated_at,
      };
      const localW = merged.get(remote.id);
      if (!localW || localW.updatedAt < remote.updatedAt) merged.set(remote.id, remote);
    }

    const mergedExercises = new Map<string, Exercise>();
    for (const e of local.customExercises) mergedExercises.set(e.id, e);
    for (const r of remoteExercises ?? []) {
      if (!mergedExercises.has(r.id)) {
        mergedExercises.set(r.id, {
          id: r.id, name: r.name, category: r.category,
          equipment: r.equipment, muscles: r.muscles, isCustom: true,
        });
      }
    }

    const profile: UserProfile =
      remoteProfile?.data && Object.keys(remoteProfile.data).length > 0
        ? remoteProfile.data
        : local.profile;

    useStore.setState({
      workouts: [...merged.values()].sort((a, b) => a.date.localeCompare(b.date)),
      customExercises: [...mergedExercises.values()],
      profile,
    });

    // Lokalen Mehrbestand hochladen
    const remoteIds = new Set((remoteWorkouts ?? []).map((r) => r.id));
    for (const w of merged.values()) {
      if (!remoteIds.has(w.id)) await pushWorkout(w);
    }
    if (Object.keys(profile).length > 0) await pushProfile(profile);
    useStore.setState({ syncState: 'idle' });
  } catch {
    useStore.setState({ syncState: 'error' });
  }
}
