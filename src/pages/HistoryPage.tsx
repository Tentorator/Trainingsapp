import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { muscleName } from '../data/muscleGroups';
import { useStore } from '../lib/store';
import type { MuscleGroupId, Workout } from '../types';

export default function HistoryPage() {
  const navigate = useNavigate();
  const { workouts, deleteWorkout } = useStore();
  const allExercises = useStore((s) => s.allExercises)();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const exerciseMap = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises],
  );

  const sorted = useMemo(
    () => [...workouts].sort((a, b) => b.date.localeCompare(a.date)),
    [workouts],
  );

  function summarize(w: Workout) {
    const exerciseIds = [...new Set(w.sets.map((s) => s.exerciseId))];
    const volume = w.sets
      .filter((s) => s.type !== 'warmup')
      .reduce((sum, s) => sum + s.reps * s.weight, 0);
    const muscles = new Map<MuscleGroupId, number>();
    for (const s of w.sets) {
      if (s.type === 'warmup') continue;
      const ex = exerciseMap.get(s.exerciseId);
      for (const mw of ex?.muscles ?? []) {
        muscles.set(mw.muscle, (muscles.get(mw.muscle) ?? 0) + mw.weight);
      }
    }
    const topMuscles = [...muscles.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([m]) => muscleName(m));
    return { exerciseIds, volume: Math.round(volume), topMuscles };
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Historie</h1>
      {sorted.length === 0 && (
        <div className="rounded-xl bg-card p-4 text-sm text-slate-300">
          Noch keine Trainings erfasst.
        </div>
      )}
      <ul className="space-y-3">
        {sorted.map((w) => {
          const s = summarize(w);
          const d = new Date(w.date);
          return (
            <li key={w.id} className="rounded-xl bg-card p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold">
                    {d.toLocaleDateString('de-DE', {
                      weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric',
                    })}{' '}
                    <span className="text-sm font-normal text-slate-400">
                      {d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr
                    </span>
                  </div>
                  <div className="mt-1 text-sm text-slate-300">
                    {s.exerciseIds.length} {s.exerciseIds.length === 1 ? 'Übung' : 'Übungen'} ·{' '}
                    {w.sets.length} {w.sets.length === 1 ? 'Satz' : 'Sätze'} ·{' '}
                    {s.volume.toLocaleString('de-DE')} kg Volumen
                    {w.durationMin ? ` · ${w.durationMin} Min.` : ''}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {s.topMuscles.map((m) => (
                      <span key={m} className="rounded-full bg-card-2 px-2 py-0.5 text-[11px] text-slate-300">
                        {m}
                      </span>
                    ))}
                  </div>
                  {w.notes && <p className="mt-1 text-xs text-slate-400">{w.notes}</p>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <button
                    onClick={() => navigate(`/log/${w.id}`)}
                    className="text-xs text-accent"
                  >
                    Bearbeiten
                  </button>
                  {confirmDelete === w.id ? (
                    <button
                      onClick={() => { deleteWorkout(w.id); setConfirmDelete(null); }}
                      className="text-xs font-semibold text-red-400"
                    >
                      Wirklich löschen?
                    </button>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(w.id)}
                      className="text-xs text-slate-500"
                    >
                      Löschen
                    </button>
                  )}
                </div>
              </div>
              <ul className="mt-2 border-t border-slate-700/60 pt-2 text-xs text-slate-400">
                {[...new Set(w.sets.map((x) => x.exerciseId))].map((exId) => {
                  const sets = w.sets.filter((x) => x.exerciseId === exId);
                  return (
                    <li key={exId} className="py-0.5">
                      {exerciseMap.get(exId)?.name ?? exId}:{' '}
                      {sets.map((x) => `${x.reps}×${x.weight > 0 ? `${x.weight} kg` : 'BW'}`).join(', ')}
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
