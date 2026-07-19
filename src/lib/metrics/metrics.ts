import type {
  Exercise,
  MetricId,
  MuscleGroupId,
  MuscleMetrics,
  Workout,
} from '../../types';
import { MUSCLE_GROUPS } from '../../data/muscleGroups';

/** Ab dieser Gewichtung gilt eine Muskelgruppe als „primär" beteiligt */
export const PRIMARY_THRESHOLD = 0.35;

export interface Period {
  /** inklusive */
  from: Date;
  /** inklusive */
  to: Date;
}

/** Zeitraum vom frühesten Workout bis jetzt („Gesamt"). Ohne Workouts: letzte 30 Tage. */
export function allTime(workouts: Workout[], now: Date = new Date()): Period {
  let earliest: string | null = null;
  for (const w of workouts) {
    if (earliest === null || w.date < earliest) earliest = w.date;
  }
  if (!earliest) return lastNDays(30, now);
  const from = new Date(earliest);
  from.setHours(0, 0, 0, 0);
  return { from, to: new Date(now) };
}

export function lastNDays(days: number, now: Date = new Date()): Period {
  const to = new Date(now);
  const from = new Date(now);
  from.setDate(from.getDate() - (days - 1));
  from.setHours(0, 0, 0, 0);
  return { from, to };
}

/** Geschätztes 1RM nach Epley; bei 1 Wdh. das Gewicht selbst */
export function epley1RM(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

function inPeriod(dateIso: string, period: Period): boolean {
  const t = new Date(dateIso).getTime();
  return t >= period.from.getTime() && t <= period.to.getTime();
}

function dayKey(dateIso: string): string {
  return dateIso.slice(0, 10);
}

export function buildExerciseMap(exercises: Exercise[]): Map<string, Exercise> {
  return new Map(exercises.map((e) => [e.id, e]));
}

/**
 * Berechnet alle Kennzahlen für eine Muskelgruppe im Zeitraum.
 * Volumen/Sätze/Wiederholungen werden über die Übungsgewichtungen anteilig verteilt.
 * Gewichts-/1RM-Kennzahlen berücksichtigen nur Übungen mit primärer Beteiligung.
 */
export function computeMuscleMetrics(
  workouts: Workout[],
  exercises: Exercise[],
  muscle: MuscleGroupId,
  period: Period,
  now: Date = new Date(),
): MuscleMetrics {
  const exMap = buildExerciseMap(exercises);

  let sets = 0;
  let reps = 0;
  let volume = 0;
  let maxWeight: number | null = null;
  let e1rm: number | null = null;
  let weightSum = 0;
  let weightCount = 0;
  let rpeSum = 0;
  let rpeCount = 0;
  const trainingDays = new Set<string>();
  let lastTrained: number | null = null;

  // Für Fortschritt: Volumen in 1. und 2. Hälfte des Zeitraums
  const mid = (period.from.getTime() + period.to.getTime()) / 2;
  let volFirstHalf = 0;
  let volSecondHalf = 0;

  for (const workout of workouts) {
    for (const set of workout.sets) {
      const ex = exMap.get(set.exerciseId);
      if (!ex) continue;
      const mw = ex.muscles.find((m) => m.muscle === muscle);
      if (!mw || mw.weight <= 0) continue;

      const t = new Date(workout.date).getTime();
      // Zeit seit letzter Belastung zählt über alle Workouts, nicht nur im Zeitraum
      if (set.type !== 'warmup' && (lastTrained === null || t > lastTrained)) {
        lastTrained = t;
      }

      if (!inPeriod(workout.date, period)) continue;
      if (set.type === 'warmup') continue;

      const setVolume = set.reps * set.weight * mw.weight;
      sets += mw.weight;
      reps += set.reps * mw.weight;
      volume += setVolume;
      trainingDays.add(dayKey(workout.date));

      if (t < mid) volFirstHalf += setVolume;
      else volSecondHalf += setVolume;

      if (set.rpe != null) {
        rpeSum += set.rpe * mw.weight;
        rpeCount += mw.weight;
      }

      if (mw.weight >= PRIMARY_THRESHOLD && set.weight > 0) {
        weightSum += set.weight;
        weightCount += 1;
        if (maxWeight === null || set.weight > maxWeight) maxWeight = set.weight;
        const est = epley1RM(set.weight, set.reps);
        if (e1rm === null || est > e1rm) e1rm = est;
      }
    }
  }

  const daysSince =
    lastTrained === null
      ? null
      : Math.max(0, Math.floor((now.getTime() - lastTrained) / 86_400_000));

  const progress =
    volFirstHalf > 0 && volSecondHalf > 0
      ? ((volSecondHalf - volFirstHalf) / volFirstHalf) * 100
      : null;

  return {
    muscle,
    frequency: trainingDays.size,
    sets: round1(sets),
    reps: Math.round(reps),
    volume: Math.round(volume),
    avgWeight: weightCount > 0 ? round1(weightSum / weightCount) : null,
    maxWeight,
    e1rm: e1rm !== null ? round1(e1rm) : null,
    intensity: rpeCount > 0 ? round1(rpeSum / rpeCount) : null,
    daysSince,
    progress: progress !== null ? round1(progress) : null,
    deficit: 0, // wird in computeAllMetrics relativ gesetzt
  };
}

/**
 * Kennzahlen für alle Muskelgruppen inkl. relativem Defizitwert.
 * Defizit kombiniert Volumen-, Häufigkeits- und Aktualitäts-Rückstand
 * relativ zu den anderen Muskelgruppen (100 = größtes Defizit).
 */
export function computeAllMetrics(
  workouts: Workout[],
  exercises: Exercise[],
  period: Period,
  now: Date = new Date(),
): Map<MuscleGroupId, MuscleMetrics> {
  const result = new Map<MuscleGroupId, MuscleMetrics>();
  for (const mg of MUSCLE_GROUPS) {
    result.set(mg.id, computeMuscleMetrics(workouts, exercises, mg.id, period, now));
  }

  const all = [...result.values()];
  const maxVolume = Math.max(...all.map((m) => m.volume), 1);
  const maxFreq = Math.max(...all.map((m) => m.frequency), 1);

  for (const m of all) {
    const volScore = m.volume / maxVolume;
    const freqScore = m.frequency / maxFreq;
    const recencyScore =
      m.daysSince === null ? 0 : Math.max(0, 1 - m.daysSince / 21);
    const combined = 0.5 * volScore + 0.3 * freqScore + 0.2 * recencyScore;
    m.deficit = Math.round((1 - combined) * 100);
  }
  return result;
}

/** Wert einer Kennzahl aus MuscleMetrics lesen */
export function metricValue(m: MuscleMetrics, metric: MetricId): number | null {
  switch (metric) {
    case 'frequency': return m.frequency;
    case 'sets': return m.sets;
    case 'reps': return m.reps;
    case 'volume': return m.volume;
    case 'avgWeight': return m.avgWeight;
    case 'maxWeight': return m.maxWeight;
    case 'e1rm': return m.e1rm;
    case 'intensity': return m.intensity;
    case 'recency': return m.daysSince;
    case 'progress': return m.progress;
    case 'deficit': return m.deficit;
  }
}

/**
 * Farbstufe 0–4 (0 = Defizit/rot … 4 = stark/dunkelgrün) für eine Muskelgruppe,
 * relativ zu allen anderen Gruppen. null = keine Daten (grau).
 */
export function metricColorLevel(
  metrics: Map<MuscleGroupId, MuscleMetrics>,
  muscle: MuscleGroupId,
  metric: MetricId,
): number | null {
  const m = metrics.get(muscle);
  if (!m) return null;
  const value = metricValue(m, metric);
  if (value === null) return null;

  // Kennzahlen, bei denen ein hoher Wert schlecht ist
  const inverted = metric === 'recency' || metric === 'deficit';

  const values = [...metrics.values()]
    .map((x) => metricValue(x, metric))
    .filter((v): v is number => v !== null);
  if (values.length === 0) return null;

  const max = Math.max(...values);
  const min = Math.min(...values);
  if (max === min) {
    // Alle gleich → neutral; grau, wenn überhaupt keine Trainingsdaten existieren
    const anyData = [...metrics.values()].some((x) => x.volume > 0 || x.frequency > 0);
    return anyData ? 2 : null;
  }
  let score = (value - min) / (max - min);
  if (inverted) score = 1 - score;
  return Math.min(4, Math.floor(score * 5));
}

export const DEFICIT_COLORS = ['#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e'];
export const NO_DATA_COLOR = '#475569';

export function colorForLevel(level: number | null): string {
  if (level === null) return NO_DATA_COLOR;
  return DEFICIT_COLORS[Math.max(0, Math.min(4, level))];
}

// ── Wochen-Zeitreihen für Detail-Dashboards ──────────────────────

export interface WeekPoint {
  weekStart: string; // ISO-Datum (Montag)
  label: string; // z. B. „12.01."
  volume: number;
  sets: number;
  reps: number;
  e1rm: number | null;
  avgRpe: number | null;
}

function mondayOf(d: Date): Date {
  const res = new Date(d);
  res.setHours(0, 0, 0, 0);
  const day = (res.getDay() + 6) % 7; // Mo=0
  res.setDate(res.getDate() - day);
  return res;
}

export function weeklySeries(
  workouts: Workout[],
  exercises: Exercise[],
  muscle: MuscleGroupId,
  period: Period,
): WeekPoint[] {
  const exMap = buildExerciseMap(exercises);
  const weeks = new Map<string, WeekPoint & { rpeSum: number; rpeCount: number }>();

  // Alle Wochen des Zeitraums vorbelegen, damit Lücken sichtbar sind
  for (let d = mondayOf(period.from); d <= period.to; d.setDate(d.getDate() + 7)) {
    const key = d.toISOString().slice(0, 10);
    weeks.set(key, {
      weekStart: key,
      label: `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`,
      volume: 0, sets: 0, reps: 0, e1rm: null, avgRpe: null, rpeSum: 0, rpeCount: 0,
    });
  }

  for (const workout of workouts) {
    if (!inPeriod(workout.date, period)) continue;
    const key = mondayOf(new Date(workout.date)).toISOString().slice(0, 10);
    const week = weeks.get(key);
    if (!week) continue;
    for (const set of workout.sets) {
      if (set.type === 'warmup') continue;
      const ex = exMap.get(set.exerciseId);
      const mw = ex?.muscles.find((m) => m.muscle === muscle);
      if (!ex || !mw || mw.weight <= 0) continue;
      week.volume += set.reps * set.weight * mw.weight;
      week.sets += mw.weight;
      week.reps += set.reps * mw.weight;
      if (set.rpe != null) {
        week.rpeSum += set.rpe * mw.weight;
        week.rpeCount += mw.weight;
      }
      if (mw.weight >= PRIMARY_THRESHOLD && set.weight > 0) {
        const est = epley1RM(set.weight, set.reps);
        if (week.e1rm === null || est > week.e1rm) week.e1rm = round1(est);
      }
    }
  }

  return [...weeks.values()]
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
    .map(({ rpeSum, rpeCount, ...w }) => ({
      ...w,
      volume: Math.round(w.volume),
      sets: round1(w.sets),
      reps: Math.round(w.reps),
      avgRpe: rpeCount > 0 ? round1(rpeSum / rpeCount) : null,
    }));
}

/** Übungen, die eine Muskelgruppe im Zeitraum belastet haben, sortiert nach Volumen */
export function exercisesForMuscle(
  workouts: Workout[],
  exercises: Exercise[],
  muscle: MuscleGroupId,
  period: Period,
): { exercise: Exercise; volume: number; sets: number; maxWeight: number }[] {
  const exMap = buildExerciseMap(exercises);
  const acc = new Map<string, { volume: number; sets: number; maxWeight: number }>();
  for (const workout of workouts) {
    if (!inPeriod(workout.date, period)) continue;
    for (const set of workout.sets) {
      if (set.type === 'warmup') continue;
      const ex = exMap.get(set.exerciseId);
      const mw = ex?.muscles.find((m) => m.muscle === muscle);
      if (!ex || !mw || mw.weight <= 0) continue;
      const entry = acc.get(ex.id) ?? { volume: 0, sets: 0, maxWeight: 0 };
      entry.volume += set.reps * set.weight * mw.weight;
      entry.sets += 1;
      entry.maxWeight = Math.max(entry.maxWeight, set.weight);
      acc.set(ex.id, entry);
    }
  }
  return [...acc.entries()]
    .map(([id, v]) => ({ exercise: exMap.get(id)!, ...v, volume: Math.round(v.volume) }))
    .sort((a, b) => b.volume - a.volume);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export const METRIC_LABELS: Record<MetricId, string> = {
  frequency: 'Trainingshäufigkeit',
  sets: 'Arbeitssätze',
  reps: 'Wiederholungen',
  volume: 'Gesamtvolumen',
  avgWeight: 'Ø Gewicht',
  maxWeight: 'Max. Gewicht',
  e1rm: 'Geschätztes 1RM',
  intensity: 'Intensität (RPE)',
  recency: 'Zeit seit Belastung',
  progress: 'Fortschritt',
  deficit: 'Defizitwert',
};

export const METRIC_UNITS: Record<MetricId, string> = {
  frequency: 'Tage',
  sets: 'Sätze',
  reps: 'Wdh.',
  volume: 'kg',
  avgWeight: 'kg',
  maxWeight: 'kg',
  e1rm: 'kg',
  intensity: 'RPE',
  recency: 'Tage',
  progress: '%',
  deficit: '/100',
};

/** Kurze Erklärung, was Rot bei der jeweiligen Kennzahl bedeutet */
export const METRIC_RED_MEANING: Record<MetricId, string> = {
  frequency: 'Rot = selten trainiert',
  sets: 'Rot = wenige Arbeitssätze',
  reps: 'Rot = wenige Wiederholungen',
  volume: 'Rot = vergleichsweise niedriges Volumen',
  avgWeight: 'Rot = vergleichsweise niedriges Gewicht',
  maxWeight: 'Rot = vergleichsweise geringe Kraftleistung',
  e1rm: 'Rot = vergleichsweise niedriges 1RM',
  intensity: 'Rot = niedrige Intensität',
  recency: 'Rot = lange nicht trainiert',
  progress: 'Rot = rückläufiges Volumen',
  deficit: 'Rot = deutliches Defizit',
};
