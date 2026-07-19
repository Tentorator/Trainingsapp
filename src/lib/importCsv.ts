import type { Exercise, MuscleGroupId, Workout, WorkoutSet } from '../types';

/**
 * Import von CSV-Exporten der bisherigen Trainings-App („gains-archive"-Format):
 * Day, Exercise Index, Exercise Name, Set Number, Set Tag, Weight, Weight Unit,
 * Quantity, Quantity Unit, Second Quantity, Second Quantity Unit, Timestamp, …
 *
 * Ein Workout pro Kalendertag; deterministische IDs, damit ein erneuter Import
 * bestehende Trainings überschreibt statt sie zu duplizieren.
 */

/** Zuordnung der Übungsnamen aus der alten App → Übungs-IDs der Datenbank */
const ALIASES: Record<string, string> = {
  'incline dumbbell press': 'db-incline-press',
  'standing dumbbell curl': 'db-curl',
  'barbell bench press': 'bench-press',
  'leg press': 'leg-press',
  'abdominal crunch': 'crunch',
  'cable row': 'cable-row',
  'low row': 'cable-row',
  'calf raises': 'calf-raise',
  'pulldown': 'lat-pulldown',
  'lat pulldown': 'lat-pulldown',
  'wide-grip lat pulldown': 'lat-pulldown',
  'pulldown old style': 'lat-pulldown',
  'leg extensions': 'leg-extension',
  'thigh adductor': 'adductor-machine',
  'thigh abductor': 'abductor-machine',
  'tricep pushdown': 'triceps-pushdown',
  'triceps pushdown - rope attachment': 'triceps-pushdown',
  'curls sz-barbell seated and rested': 'bb-curl',
  '21': 'bb-curl',
  'barbell curl': 'bb-curl',
  'weigthed pullups': 'pullup',
  'pullups': 'pullup',
  'band assisted pull-up': 'pullup',
  'standing cable fly': 'cable-fly',
  'fly': 'pec-deck',
  'fly mimi das isch e anderi maschine': 'pec-deck',
  'seated leg curl': 'leg-curl',
  'reverse flyes': 'reverse-fly',
  'dips': 'dips',
  'weighted dips': 'dips',
  'dip machine': 'dips',
  'overhead dumbbell press': 'db-shoulder-press',
  'shoulder press': 'db-shoulder-press',
  'overhead press': 'ohp',
  'one-arm dumbbell row': 'db-row',
  'lateral raises': 'lateral-raise',
  'skull crusher': 'skullcrusher',
  'hand gripper': 'wrist-curl',
  'chest press': 'chest-press-machine',
  'split squat with dumbbells': 'bulgarian-split-squat',
  'roman chair back extension': 'back-extension',
  'weighted crunches': 'crunch',
  't-bar row': 'tbar-row',
  'dumbbell bench press': 'db-bench-press',
  'cable rope overhead triceps extension': 'overhead-triceps',
  'overhead tricep extension': 'overhead-triceps',
  'barbell rows': 'barbell-row',
  'ab roller': 'ab-wheel',
  'seated bicep curl': 'db-curl',
  'pushups': 'pushup',
  'overhead walking kettlebell lunges': 'lunges',
  'hanging hip raise': 'leg-raise',
  'hammer curls seated': 'hammer-curl',
  'cable hammer curls - rope attachment': 'hammer-curl',
  'glute machine': 'hip-thrust',
  'barbell deadlift': 'deadlift',
};

/** Keyword-Heuristik für unbekannte Namen → primäre Muskelgruppe */
const KEYWORD_MUSCLES: [RegExp, MuscleGroupId][] = [
  [/curl/i, 'biceps'],
  [/tricep|skull|pushdown|extension/i, 'triceps'],
  [/lateral|side raise|delt/i, 'shoulder_side'],
  [/shoulder|overhead press|ohp/i, 'shoulder_front'],
  [/pull.?up|pulldown|lat\b/i, 'lats'],
  [/row/i, 'upper_back'],
  [/deadlift/i, 'hamstrings'],
  [/squat|leg press|lunge/i, 'quads'],
  [/leg curl|hamstring/i, 'hamstrings'],
  [/calf|wade/i, 'calves'],
  [/glute|hip thrust/i, 'glutes'],
  [/crunch|ab\b|abs|plank|core|sit.?up/i, 'abs'],
  [/grip|wrist|forearm/i, 'forearms'],
  [/bench|chest|fly|dip/i, 'chest_mid'],
  [/shrug|trap/i, 'traps'],
];

export interface CsvImportResult {
  workouts: Workout[];
  /** Neu angelegte eigene Übungen für unbekannte Namen */
  newExercises: Exercise[];
  /** Namen, die weder Alias noch Keyword-Treffer hatten (Übung ohne Muskelzuordnung) */
  unassignedNames: string[];
  totalSets: number;
  skippedRows: number;
}

/** Deterministische UUID (v4-Format) aus einem String – für Duplikat-Schutz */
export function deterministicUuid(input: string): string {
  const h = (seed: number): number => {
    let hash = seed >>> 0;
    for (let i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash >>> 0;
  };
  const hex = [h(0x811c9dc5), h(0x01000193), h(0xdeadbeef), h(0xcafebabe)]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
  return (
    hex.slice(0, 8) +
    '-' + hex.slice(8, 12) +
    '-4' + hex.slice(13, 16) +
    '-8' + hex.slice(17, 20) +
    '-' + hex.slice(20, 32)
  );
}

function normalize(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function slug(name: string): string {
  return normalize(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Eine CSV-Zeile parsen (mit Unterstützung für Anführungszeichen) */
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"' && line[i + 1] === '"') { current += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else current += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { fields.push(current); current = ''; }
    else current += c;
  }
  fields.push(current);
  return fields;
}

export function parseGainsCsv(text: string, existingExercises: Exercise[]): CsvImportResult {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { workouts: [], newExercises: [], unassignedNames: [], totalSets: 0, skippedRows: 0 };
  }

  const header = parseCsvLine(lines[0]).map(normalize);
  const col = (name: string) => header.indexOf(name.toLowerCase());
  const iDay = col('Day');
  const iName = col('Exercise Name');
  const iTag = col('Set Tag');
  const iWeight = col('Weight');
  const iWeightUnit = col('Weight Unit');
  const iQty = col('Quantity');
  const iQtyUnit = col('Quantity Unit');
  const iTimestamp = col('Timestamp');
  if (iDay < 0 || iName < 0 || iQty < 0) {
    throw new Error('Unbekanntes CSV-Format – erwartet werden Spalten wie „Day", „Exercise Name", „Quantity".');
  }

  // Namens-Auflösung: Alias → bestehende Übung (exakter Name) → neue eigene Übung
  const byName = new Map(existingExercises.map((e) => [normalize(e.name), e.id]));
  const newExercises = new Map<string, Exercise>();
  const unassignedNames = new Set<string>();

  const resolveExercise = (rawName: string): string => {
    const norm = normalize(rawName);
    const alias = ALIASES[norm];
    if (alias) return alias;
    const existing = byName.get(norm);
    if (existing) return existing;
    const id = `custom-import-${slug(rawName)}`;
    if (!newExercises.has(id)) {
      const keyword = KEYWORD_MUSCLES.find(([re]) => re.test(rawName));
      newExercises.set(id, {
        id,
        name: rawName.trim(),
        category: 'ganzkoerper',
        equipment: 'sonstiges',
        muscles: keyword ? [{ muscle: keyword[1], weight: 1 }] : [],
        isCustom: true,
      });
      if (!keyword) unassignedNames.add(rawName.trim());
    }
    return id;
  };

  interface DayGroup { sets: WorkoutSet[]; earliest: string | null }
  const days = new Map<string, DayGroup>();
  let totalSets = 0;
  let skippedRows = 0;
  const nowIso = new Date().toISOString();

  for (let li = 1; li < lines.length; li++) {
    const f = parseCsvLine(lines[li]);
    if (f.length < header.length - 2) { skippedRows++; continue; }
    const day = f[iDay]?.trim();
    const name = f[iName]?.trim();
    const reps = Math.round(parseFloat(f[iQty] ?? ''));
    if (!day || !name || !Number.isFinite(reps) || reps <= 0) { skippedRows++; continue; }

    const qtyUnit = iQtyUnit >= 0 ? normalize(f[iQtyUnit] ?? '') : 'rep';
    if (qtyUnit && qtyUnit !== 'rep' && qtyUnit !== 'reps') { skippedRows++; continue; }

    let weight = iWeight >= 0 ? parseFloat(f[iWeight] ?? '0') : 0;
    if (!Number.isFinite(weight) || weight < 0) weight = 0;
    const weightUnit = iWeightUnit >= 0 ? normalize(f[iWeightUnit] ?? '') : 'kilograms';
    if (weightUnit.startsWith('pound') || weightUnit === 'lbs') weight *= 0.45359237;
    weight = Math.round(weight * 100) / 100;

    const tag = iTag >= 0 ? normalize(f[iTag] ?? '') : '';
    const type = tag.includes('warm') ? 'warmup' : 'work';

    const exerciseId = resolveExercise(name);
    const group = days.get(day) ?? { sets: [], earliest: null };
    const ts = iTimestamp >= 0 ? f[iTimestamp]?.trim() : '';
    if (ts && (!group.earliest || ts < group.earliest)) group.earliest = ts;
    group.sets.push({
      id: deterministicUuid(`${day}|${name}|${group.sets.length}`),
      exerciseId,
      reps,
      weight,
      type,
    });
    days.set(day, group);
    totalSets++;
  }

  const workouts: Workout[] = [...days.entries()].map(([day, group]) => {
    // Day-Format „13.7.2026" → Fallback-Datum, falls kein Timestamp existiert
    let date = group.earliest;
    if (!date) {
      const m = day.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
      date = m
        ? new Date(+m[3], +m[2] - 1, +m[1], 12, 0, 0).toISOString()
        : new Date().toISOString();
    }
    return {
      id: deterministicUuid(`gains-csv|${day}`),
      date,
      notes: 'Importiert aus CSV',
      sets: group.sets,
      updatedAt: nowIso,
    };
  });
  workouts.sort((a, b) => a.date.localeCompare(b.date));

  return {
    workouts,
    newExercises: [...newExercises.values()],
    unassignedNames: [...unassignedNames],
    totalSets,
    skippedRows,
  };
}
