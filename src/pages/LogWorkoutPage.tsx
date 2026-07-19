import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CATEGORY_LABELS, EQUIPMENT_LABELS } from '../data/exercises';
import { MUSCLE_GROUPS } from '../data/muscleGroups';
import { newId, useStore } from '../lib/store';
import type { Exercise, MuscleGroupId, SetType, Workout, WorkoutSet } from '../types';

interface SetDraft {
  id: string;
  reps: string;
  weight: string;
  rpe: string;
  type: SetType;
}

interface ExerciseDraft {
  exerciseId: string;
  sets: SetDraft[];
}

const SET_TYPE_LABELS: Record<SetType, string> = {
  warmup: 'Aufwärmen',
  work: 'Arbeitssatz',
  drop: 'Dropsatz',
};

function nowLocalIso(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function emptySet(prev?: SetDraft): SetDraft {
  return {
    id: newId(),
    reps: prev?.reps ?? '',
    weight: prev?.weight ?? '',
    rpe: prev?.rpe ?? '',
    type: 'work',
  };
}

export default function LogWorkoutPage() {
  const navigate = useNavigate();
  const { workoutId } = useParams();
  const { addWorkout, updateWorkout, workouts, addCustomExercise } = useStore();
  const allExercises = useStore((s) => s.allExercises)();

  const existing = workoutId ? workouts.find((w) => w.id === workoutId) : undefined;

  const [date, setDate] = useState(() =>
    existing
      ? (() => {
          const d = new Date(existing.date);
          d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
          return d.toISOString().slice(0, 16);
        })()
      : nowLocalIso(),
  );
  const [duration, setDuration] = useState(existing?.durationMin?.toString() ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [drafts, setDrafts] = useState<ExerciseDraft[]>(() => {
    if (!existing) return [];
    const grouped = new Map<string, SetDraft[]>();
    for (const s of existing.sets) {
      const list = grouped.get(s.exerciseId) ?? [];
      list.push({
        id: s.id,
        reps: String(s.reps),
        weight: String(s.weight),
        rpe: s.rpe != null ? String(s.rpe) : '',
        type: s.type,
      });
      grouped.set(s.exerciseId, list);
    }
    return [...grouped.entries()].map(([exerciseId, sets]) => ({ exerciseId, sets }));
  });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  const exerciseMap = useMemo(
    () => new Map(allExercises.map((e) => [e.id, e])),
    [allExercises],
  );

  function addExercise(exerciseId: string) {
    setDrafts((d) => [...d, { exerciseId, sets: [emptySet()] }]);
    setPickerOpen(false);
  }

  function updateSet(exIdx: number, setIdx: number, patch: Partial<SetDraft>) {
    setDrafts((d) =>
      d.map((ex, i) =>
        i === exIdx
          ? { ...ex, sets: ex.sets.map((s, j) => (j === setIdx ? { ...s, ...patch } : s)) }
          : ex,
      ),
    );
  }

  function save() {
    const sets: WorkoutSet[] = [];
    for (const ex of drafts) {
      for (const s of ex.sets) {
        const reps = parseInt(s.reps, 10);
        const weight = parseFloat(s.weight.replace(',', '.'));
        if (!Number.isFinite(reps) || reps <= 0) continue;
        sets.push({
          id: s.id,
          exerciseId: ex.exerciseId,
          reps,
          weight: Number.isFinite(weight) && weight > 0 ? weight : 0,
          rpe: s.rpe ? Math.min(10, Math.max(1, parseFloat(s.rpe.replace(',', '.')))) : undefined,
          type: s.type,
        });
      }
    }
    if (sets.length === 0) return;
    const workout: Workout = {
      id: existing?.id ?? newId(),
      date: new Date(date).toISOString(),
      durationMin: duration ? parseInt(duration, 10) : undefined,
      notes: notes || undefined,
      sets,
      updatedAt: new Date().toISOString(),
    };
    if (existing) updateWorkout(workout);
    else addWorkout(workout);
    setSaved(true);
    setTimeout(() => navigate('/historie'), 400);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">
        {existing ? 'Training bearbeiten' : 'Training erfassen'}
      </h1>

      <div className="grid grid-cols-2 gap-3">
        <label className="col-span-2 text-sm">
          <span className="mb-1 block text-slate-400">Datum & Uhrzeit</span>
          <input
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg bg-card px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-slate-400">Dauer (Min.)</span>
          <input
            type="number"
            inputMode="numeric"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="60"
            className="w-full rounded-lg bg-card px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-slate-400">Notizen</span>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="optional"
            className="w-full rounded-lg bg-card px-3 py-2"
          />
        </label>
      </div>

      {drafts.map((ex, exIdx) => {
        const exercise = exerciseMap.get(ex.exerciseId);
        return (
          <div key={`${ex.exerciseId}-${exIdx}`} className="rounded-xl bg-card p-3">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">{exercise?.name ?? ex.exerciseId}</h2>
              <button
                onClick={() => setDrafts((d) => d.filter((_, i) => i !== exIdx))}
                className="text-xs text-red-400"
              >
                Entfernen
              </button>
            </div>
            <div className="mb-1 grid grid-cols-[2rem_1fr_1fr_1fr_5.5rem] gap-2 text-[11px] text-slate-400">
              <span>#</span><span>Wdh.</span><span>kg</span><span>RPE</span><span>Satzart</span>
            </div>
            {ex.sets.map((s, setIdx) => (
              <div
                key={s.id}
                className="mb-1.5 grid grid-cols-[2rem_1fr_1fr_1fr_5.5rem] items-center gap-2"
              >
                <span className="text-sm text-slate-400">{setIdx + 1}</span>
                <input
                  type="number" inputMode="numeric" value={s.reps} placeholder="10"
                  onChange={(e) => updateSet(exIdx, setIdx, { reps: e.target.value })}
                  className="w-full rounded-md bg-card-2 px-2 py-1.5 text-sm"
                />
                <input
                  type="number" inputMode="decimal" value={s.weight} placeholder="0"
                  onChange={(e) => updateSet(exIdx, setIdx, { weight: e.target.value })}
                  className="w-full rounded-md bg-card-2 px-2 py-1.5 text-sm"
                />
                <input
                  type="number" inputMode="decimal" value={s.rpe} placeholder="–"
                  onChange={(e) => updateSet(exIdx, setIdx, { rpe: e.target.value })}
                  className="w-full rounded-md bg-card-2 px-2 py-1.5 text-sm"
                />
                <select
                  value={s.type}
                  onChange={(e) => updateSet(exIdx, setIdx, { type: e.target.value as SetType })}
                  className="w-full rounded-md bg-card-2 px-1 py-1.5 text-xs"
                >
                  {Object.entries(SET_TYPE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
            ))}
            <button
              onClick={() =>
                setDrafts((d) =>
                  d.map((x, i) =>
                    i === exIdx ? { ...x, sets: [...x.sets, emptySet(x.sets.at(-1))] } : x,
                  ),
                )
              }
              className="mt-1 text-sm text-accent"
            >
              + Satz hinzufügen
            </button>
          </div>
        );
      })}

      <button
        onClick={() => setPickerOpen(true)}
        className="w-full rounded-xl border border-dashed border-slate-600 py-3 text-sm text-slate-300"
      >
        + Übung hinzufügen
      </button>

      <button
        onClick={save}
        disabled={drafts.length === 0 || saved}
        className="w-full rounded-xl bg-accent py-3 font-semibold text-slate-900 disabled:opacity-40"
      >
        {saved ? 'Gespeichert ✓' : 'Training speichern'}
      </button>

      {pickerOpen && (
        <ExercisePicker
          exercises={allExercises}
          onSelect={addExercise}
          onClose={() => setPickerOpen(false)}
          onCreateCustom={(e) => {
            addCustomExercise(e);
            addExercise(e.id);
          }}
        />
      )}
    </div>
  );
}

// ── Übungsauswahl ──────────────────────────────────────────────────

function ExercisePicker({
  exercises,
  onSelect,
  onClose,
  onCreateCustom,
}: {
  exercises: Exercise[];
  onSelect: (id: string) => void;
  onClose: () => void;
  onCreateCustom: (e: Exercise) => void;
}) {
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return exercises.filter((e) => e.name.toLowerCase().includes(q));
  }, [exercises, query]);

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div
        className="max-h-[85dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-card p-4 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        {creating ? (
          <CustomExerciseForm
            onCreate={onCreateCustom}
            onCancel={() => setCreating(false)}
          />
        ) : (
          <>
            <div className="mb-3 flex items-center gap-2">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Übung suchen…"
                className="w-full rounded-lg bg-card-2 px-3 py-2 text-sm"
              />
              <button onClick={onClose} className="text-sm text-slate-400">Abbrechen</button>
            </div>
            <button
              onClick={() => setCreating(true)}
              className="mb-2 w-full rounded-lg border border-dashed border-slate-600 py-2 text-sm text-slate-300"
            >
              + Eigene Übung anlegen
            </button>
            <ul className="divide-y divide-slate-700/60">
              {filtered.map((e) => (
                <li key={e.id}>
                  <button
                    onClick={() => onSelect(e.id)}
                    className="w-full py-2.5 text-left"
                  >
                    <span className="block text-sm">{e.name}</span>
                    <span className="block text-xs text-slate-400">
                      {CATEGORY_LABELS[e.category]} · {EQUIPMENT_LABELS[e.equipment]}
                    </span>
                  </button>
                </li>
              ))}
              {filtered.length === 0 && (
                <li className="py-4 text-center text-sm text-slate-400">Keine Treffer</li>
              )}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

function CustomExerciseForm({
  onCreate,
  onCancel,
}: {
  onCreate: (e: Exercise) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Exercise['category']>('push');
  const [equipment, setEquipment] = useState<Exercise['equipment']>('langhantel');
  const [primary, setPrimary] = useState<MuscleGroupId>('chest_mid');
  const [secondary, setSecondary] = useState<MuscleGroupId | ''>('');

  function create() {
    if (!name.trim()) return;
    const muscles = secondary
      ? [
          { muscle: primary, weight: 0.7 },
          { muscle: secondary as MuscleGroupId, weight: 0.3 },
        ]
      : [{ muscle: primary, weight: 1 }];
    onCreate({
      id: `custom-${newId()}`,
      name: name.trim(),
      category,
      equipment,
      muscles,
      isCustom: true,
    });
  }

  return (
    <div className="space-y-3">
      <h2 className="font-semibold">Eigene Übung</h2>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name der Übung"
        className="w-full rounded-lg bg-card-2 px-3 py-2 text-sm"
      />
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-slate-400">
          Kategorie
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Exercise['category'])}
            className="mt-1 w-full rounded-lg bg-card-2 px-2 py-2 text-sm text-white"
          >
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-400">
          Equipment
          <select
            value={equipment}
            onChange={(e) => setEquipment(e.target.value as Exercise['equipment'])}
            className="mt-1 w-full rounded-lg bg-card-2 px-2 py-2 text-sm text-white"
          >
            {Object.entries(EQUIPMENT_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-400">
          Primäre Muskelgruppe (70 %)
          <select
            value={primary}
            onChange={(e) => setPrimary(e.target.value as MuscleGroupId)}
            className="mt-1 w-full rounded-lg bg-card-2 px-2 py-2 text-sm text-white"
          >
            {MUSCLE_GROUPS.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-400">
          Sekundär (30 %, optional)
          <select
            value={secondary}
            onChange={(e) => setSecondary(e.target.value as MuscleGroupId | '')}
            className="mt-1 w-full rounded-lg bg-card-2 px-2 py-2 text-sm text-white"
          >
            <option value="">– keine –</option>
            {MUSCLE_GROUPS.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex gap-2">
        <button
          onClick={create}
          className="flex-1 rounded-lg bg-accent py-2 text-sm font-semibold text-slate-900"
        >
          Anlegen
        </button>
        <button onClick={onCancel} className="flex-1 rounded-lg bg-card-2 py-2 text-sm">
          Zurück
        </button>
      </div>
    </div>
  );
}
