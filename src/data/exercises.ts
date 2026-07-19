import type { Exercise } from '../types';

/**
 * Standard-Übungsdatenbank mit gewichteten Muskelzuordnungen.
 * Gewichtungen orientieren sich an gängigen EMG-basierten Einordnungen
 * (primär / sekundär beteiligte Muskulatur) und summieren sich pro Übung auf 1.
 */
export const STANDARD_EXERCISES: Exercise[] = [
  // ── Brust (Push) ────────────────────────────────────────────────
  {
    id: 'bench-press', name: 'Bankdrücken (Langhantel)', category: 'push', equipment: 'langhantel',
    muscles: [
      { muscle: 'chest_mid', weight: 0.4 }, { muscle: 'chest_lower', weight: 0.1 },
      { muscle: 'triceps', weight: 0.25 }, { muscle: 'shoulder_front', weight: 0.25 },
    ],
  },
  {
    id: 'incline-bench-press', name: 'Schrägbankdrücken (Langhantel)', category: 'push', equipment: 'langhantel',
    muscles: [
      { muscle: 'chest_upper', weight: 0.45 }, { muscle: 'shoulder_front', weight: 0.3 },
      { muscle: 'triceps', weight: 0.25 },
    ],
  },
  {
    id: 'db-bench-press', name: 'Bankdrücken (Kurzhantel)', category: 'push', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'chest_mid', weight: 0.45 }, { muscle: 'chest_lower', weight: 0.1 },
      { muscle: 'triceps', weight: 0.2 }, { muscle: 'shoulder_front', weight: 0.25 },
    ],
  },
  {
    id: 'db-incline-press', name: 'Schrägbankdrücken (Kurzhantel)', category: 'push', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'chest_upper', weight: 0.5 }, { muscle: 'shoulder_front', weight: 0.3 },
      { muscle: 'triceps', weight: 0.2 },
    ],
  },
  {
    id: 'dips', name: 'Dips', category: 'push', equipment: 'koerpergewicht',
    muscles: [
      { muscle: 'chest_lower', weight: 0.35 }, { muscle: 'chest_mid', weight: 0.1 },
      { muscle: 'triceps', weight: 0.4 }, { muscle: 'shoulder_front', weight: 0.15 },
    ],
  },
  {
    id: 'cable-fly', name: 'Fliegende am Kabelzug', category: 'push', equipment: 'kabelzug',
    muscles: [
      { muscle: 'chest_mid', weight: 0.6 }, { muscle: 'chest_upper', weight: 0.15 },
      { muscle: 'chest_lower', weight: 0.15 }, { muscle: 'shoulder_front', weight: 0.1 },
    ],
  },
  {
    id: 'low-cable-fly', name: 'Fliegende am Kabelzug (tief → hoch)', category: 'push', equipment: 'kabelzug',
    muscles: [
      { muscle: 'chest_upper', weight: 0.6 }, { muscle: 'chest_mid', weight: 0.2 },
      { muscle: 'shoulder_front', weight: 0.2 },
    ],
  },
  {
    id: 'pec-deck', name: 'Butterfly-Maschine', category: 'push', equipment: 'maschine',
    muscles: [
      { muscle: 'chest_mid', weight: 0.65 }, { muscle: 'chest_upper', weight: 0.15 },
      { muscle: 'chest_lower', weight: 0.1 }, { muscle: 'shoulder_front', weight: 0.1 },
    ],
  },
  {
    id: 'chest-press-machine', name: 'Brustpresse (Maschine)', category: 'push', equipment: 'maschine',
    muscles: [
      { muscle: 'chest_mid', weight: 0.45 }, { muscle: 'chest_lower', weight: 0.1 },
      { muscle: 'triceps', weight: 0.25 }, { muscle: 'shoulder_front', weight: 0.2 },
    ],
  },
  {
    id: 'pushup', name: 'Liegestütze', category: 'push', equipment: 'koerpergewicht',
    muscles: [
      { muscle: 'chest_mid', weight: 0.35 }, { muscle: 'chest_lower', weight: 0.1 },
      { muscle: 'triceps', weight: 0.25 }, { muscle: 'shoulder_front', weight: 0.2 },
      { muscle: 'abs', weight: 0.1 },
    ],
  },

  // ── Schulter ────────────────────────────────────────────────────
  {
    id: 'ohp', name: 'Schulterdrücken (Langhantel)', category: 'push', equipment: 'langhantel',
    muscles: [
      { muscle: 'shoulder_front', weight: 0.4 }, { muscle: 'shoulder_side', weight: 0.2 },
      { muscle: 'triceps', weight: 0.25 }, { muscle: 'traps', weight: 0.1 },
      { muscle: 'chest_upper', weight: 0.05 },
    ],
  },
  {
    id: 'db-shoulder-press', name: 'Schulterdrücken (Kurzhantel)', category: 'push', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'shoulder_front', weight: 0.4 }, { muscle: 'shoulder_side', weight: 0.25 },
      { muscle: 'triceps', weight: 0.25 }, { muscle: 'traps', weight: 0.1 },
    ],
  },
  {
    id: 'lateral-raise', name: 'Seitheben', category: 'push', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'shoulder_side', weight: 0.75 }, { muscle: 'shoulder_front', weight: 0.1 },
      { muscle: 'traps', weight: 0.15 },
    ],
  },
  {
    id: 'cable-lateral-raise', name: 'Seitheben am Kabelzug', category: 'push', equipment: 'kabelzug',
    muscles: [
      { muscle: 'shoulder_side', weight: 0.8 }, { muscle: 'shoulder_front', weight: 0.1 },
      { muscle: 'traps', weight: 0.1 },
    ],
  },
  {
    id: 'front-raise', name: 'Frontheben', category: 'push', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'shoulder_front', weight: 0.7 }, { muscle: 'shoulder_side', weight: 0.15 },
      { muscle: 'chest_upper', weight: 0.15 },
    ],
  },
  {
    id: 'reverse-fly', name: 'Reverse Flys', category: 'pull', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'shoulder_rear', weight: 0.6 }, { muscle: 'upper_back', weight: 0.25 },
      { muscle: 'traps', weight: 0.15 },
    ],
  },
  {
    id: 'face-pull', name: 'Face Pulls', category: 'pull', equipment: 'kabelzug',
    muscles: [
      { muscle: 'shoulder_rear', weight: 0.45 }, { muscle: 'traps', weight: 0.25 },
      { muscle: 'upper_back', weight: 0.3 },
    ],
  },

  // ── Rücken (Pull) ───────────────────────────────────────────────
  {
    id: 'pullup', name: 'Klimmzüge', category: 'pull', equipment: 'koerpergewicht',
    muscles: [
      { muscle: 'lats', weight: 0.45 }, { muscle: 'biceps', weight: 0.2 },
      { muscle: 'upper_back', weight: 0.15 }, { muscle: 'shoulder_rear', weight: 0.1 },
      { muscle: 'forearms', weight: 0.1 },
    ],
  },
  {
    id: 'lat-pulldown', name: 'Latzug', category: 'pull', equipment: 'kabelzug',
    muscles: [
      { muscle: 'lats', weight: 0.5 }, { muscle: 'biceps', weight: 0.2 },
      { muscle: 'upper_back', weight: 0.15 }, { muscle: 'shoulder_rear', weight: 0.1 },
      { muscle: 'forearms', weight: 0.05 },
    ],
  },
  {
    id: 'barbell-row', name: 'Rudern vorgebeugt (Langhantel)', category: 'pull', equipment: 'langhantel',
    muscles: [
      { muscle: 'lats', weight: 0.3 }, { muscle: 'upper_back', weight: 0.25 },
      { muscle: 'traps', weight: 0.15 }, { muscle: 'shoulder_rear', weight: 0.1 },
      { muscle: 'biceps', weight: 0.1 }, { muscle: 'lower_back', weight: 0.1 },
    ],
  },
  {
    id: 'db-row', name: 'Einarmiges Rudern (Kurzhantel)', category: 'pull', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'lats', weight: 0.35 }, { muscle: 'upper_back', weight: 0.25 },
      { muscle: 'traps', weight: 0.1 }, { muscle: 'shoulder_rear', weight: 0.1 },
      { muscle: 'biceps', weight: 0.12 }, { muscle: 'forearms', weight: 0.08 },
    ],
  },
  {
    id: 'cable-row', name: 'Rudern am Kabelzug', category: 'pull', equipment: 'kabelzug',
    muscles: [
      { muscle: 'lats', weight: 0.3 }, { muscle: 'upper_back', weight: 0.3 },
      { muscle: 'traps', weight: 0.12 }, { muscle: 'shoulder_rear', weight: 0.1 },
      { muscle: 'biceps', weight: 0.12 }, { muscle: 'forearms', weight: 0.06 },
    ],
  },
  {
    id: 'tbar-row', name: 'T-Bar-Rudern', category: 'pull', equipment: 'maschine',
    muscles: [
      { muscle: 'lats', weight: 0.3 }, { muscle: 'upper_back', weight: 0.3 },
      { muscle: 'traps', weight: 0.15 }, { muscle: 'shoulder_rear', weight: 0.1 },
      { muscle: 'biceps', weight: 0.1 }, { muscle: 'lower_back', weight: 0.05 },
    ],
  },
  {
    id: 'deadlift', name: 'Kreuzheben', category: 'ganzkoerper', equipment: 'langhantel',
    muscles: [
      { muscle: 'lower_back', weight: 0.2 }, { muscle: 'glutes', weight: 0.25 },
      { muscle: 'hamstrings', weight: 0.25 }, { muscle: 'quads', weight: 0.1 },
      { muscle: 'traps', weight: 0.1 }, { muscle: 'forearms', weight: 0.05 },
      { muscle: 'lats', weight: 0.05 },
    ],
  },
  {
    id: 'shrugs', name: 'Shrugs (Nackenheben)', category: 'pull', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'traps', weight: 0.85 }, { muscle: 'forearms', weight: 0.15 },
    ],
  },
  {
    id: 'back-extension', name: 'Rückenstrecken (Hyperextension)', category: 'pull', equipment: 'koerpergewicht',
    muscles: [
      { muscle: 'lower_back', weight: 0.55 }, { muscle: 'glutes', weight: 0.3 },
      { muscle: 'hamstrings', weight: 0.15 },
    ],
  },

  // ── Arme ────────────────────────────────────────────────────────
  {
    id: 'bb-curl', name: 'Bizeps-Curls (Langhantel)', category: 'pull', equipment: 'langhantel',
    muscles: [
      { muscle: 'biceps', weight: 0.8 }, { muscle: 'forearms', weight: 0.2 },
    ],
  },
  {
    id: 'db-curl', name: 'Bizeps-Curls (Kurzhantel)', category: 'pull', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'biceps', weight: 0.8 }, { muscle: 'forearms', weight: 0.2 },
    ],
  },
  {
    id: 'hammer-curl', name: 'Hammer-Curls', category: 'pull', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'biceps', weight: 0.6 }, { muscle: 'forearms', weight: 0.4 },
    ],
  },
  {
    id: 'cable-curl', name: 'Bizeps-Curls am Kabelzug', category: 'pull', equipment: 'kabelzug',
    muscles: [
      { muscle: 'biceps', weight: 0.85 }, { muscle: 'forearms', weight: 0.15 },
    ],
  },
  {
    id: 'triceps-pushdown', name: 'Trizepsdrücken am Kabelzug', category: 'push', equipment: 'kabelzug',
    muscles: [
      { muscle: 'triceps', weight: 0.9 }, { muscle: 'forearms', weight: 0.1 },
    ],
  },
  {
    id: 'skullcrusher', name: 'French Press (Skullcrusher)', category: 'push', equipment: 'langhantel',
    muscles: [
      { muscle: 'triceps', weight: 0.9 }, { muscle: 'forearms', weight: 0.1 },
    ],
  },
  {
    id: 'overhead-triceps', name: 'Trizepsdrücken über Kopf', category: 'push', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'triceps', weight: 0.9 }, { muscle: 'forearms', weight: 0.1 },
    ],
  },
  {
    id: 'wrist-curl', name: 'Handgelenk-Curls', category: 'pull', equipment: 'kurzhantel',
    muscles: [{ muscle: 'forearms', weight: 1 }],
  },

  // ── Beine ───────────────────────────────────────────────────────
  {
    id: 'squat', name: 'Kniebeugen (Langhantel)', category: 'beine', equipment: 'langhantel',
    muscles: [
      { muscle: 'quads', weight: 0.4 }, { muscle: 'glutes', weight: 0.3 },
      { muscle: 'hamstrings', weight: 0.1 }, { muscle: 'adductors', weight: 0.1 },
      { muscle: 'lower_back', weight: 0.1 },
    ],
  },
  {
    id: 'front-squat', name: 'Frontkniebeugen', category: 'beine', equipment: 'langhantel',
    muscles: [
      { muscle: 'quads', weight: 0.5 }, { muscle: 'glutes', weight: 0.25 },
      { muscle: 'abs', weight: 0.1 }, { muscle: 'adductors', weight: 0.05 },
      { muscle: 'upper_back', weight: 0.1 },
    ],
  },
  {
    id: 'leg-press', name: 'Beinpresse', category: 'beine', equipment: 'maschine',
    muscles: [
      { muscle: 'quads', weight: 0.5 }, { muscle: 'glutes', weight: 0.3 },
      { muscle: 'hamstrings', weight: 0.1 }, { muscle: 'adductors', weight: 0.1 },
    ],
  },
  {
    id: 'lunges', name: 'Ausfallschritte', category: 'beine', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'quads', weight: 0.35 }, { muscle: 'glutes', weight: 0.35 },
      { muscle: 'hamstrings', weight: 0.15 }, { muscle: 'adductors', weight: 0.1 },
      { muscle: 'calves', weight: 0.05 },
    ],
  },
  {
    id: 'bulgarian-split-squat', name: 'Bulgarian Split Squats', category: 'beine', equipment: 'kurzhantel',
    muscles: [
      { muscle: 'quads', weight: 0.35 }, { muscle: 'glutes', weight: 0.35 },
      { muscle: 'hamstrings', weight: 0.15 }, { muscle: 'adductors', weight: 0.15 },
    ],
  },
  {
    id: 'leg-extension', name: 'Beinstrecker', category: 'beine', equipment: 'maschine',
    muscles: [{ muscle: 'quads', weight: 1 }],
  },
  {
    id: 'leg-curl', name: 'Beinbeuger (Maschine)', category: 'beine', equipment: 'maschine',
    muscles: [
      { muscle: 'hamstrings', weight: 0.9 }, { muscle: 'calves', weight: 0.1 },
    ],
  },
  {
    id: 'rdl', name: 'Rumänisches Kreuzheben', category: 'beine', equipment: 'langhantel',
    muscles: [
      { muscle: 'hamstrings', weight: 0.4 }, { muscle: 'glutes', weight: 0.3 },
      { muscle: 'lower_back', weight: 0.2 }, { muscle: 'forearms', weight: 0.05 },
      { muscle: 'traps', weight: 0.05 },
    ],
  },
  {
    id: 'hip-thrust', name: 'Hip Thrusts', category: 'beine', equipment: 'langhantel',
    muscles: [
      { muscle: 'glutes', weight: 0.65 }, { muscle: 'hamstrings', weight: 0.2 },
      { muscle: 'quads', weight: 0.1 }, { muscle: 'lower_back', weight: 0.05 },
    ],
  },
  {
    id: 'adductor-machine', name: 'Adduktoren-Maschine', category: 'beine', equipment: 'maschine',
    muscles: [{ muscle: 'adductors', weight: 1 }],
  },
  {
    id: 'abductor-machine', name: 'Abduktoren-Maschine', category: 'beine', equipment: 'maschine',
    muscles: [
      { muscle: 'adductors', weight: 0.7 }, { muscle: 'glutes', weight: 0.3 },
    ],
  },
  {
    id: 'calf-raise', name: 'Wadenheben stehend', category: 'beine', equipment: 'maschine',
    muscles: [{ muscle: 'calves', weight: 1 }],
  },
  {
    id: 'seated-calf-raise', name: 'Wadenheben sitzend', category: 'beine', equipment: 'maschine',
    muscles: [{ muscle: 'calves', weight: 1 }],
  },

  // ── Core ────────────────────────────────────────────────────────
  {
    id: 'plank', name: 'Plank (Unterarmstütz)', category: 'core', equipment: 'koerpergewicht',
    muscles: [
      { muscle: 'abs', weight: 0.7 }, { muscle: 'lower_back', weight: 0.15 },
      { muscle: 'shoulder_front', weight: 0.15 },
    ],
  },
  {
    id: 'crunch', name: 'Crunches', category: 'core', equipment: 'koerpergewicht',
    muscles: [{ muscle: 'abs', weight: 1 }],
  },
  {
    id: 'leg-raise', name: 'Beinheben hängend', category: 'core', equipment: 'koerpergewicht',
    muscles: [
      { muscle: 'abs', weight: 0.8 }, { muscle: 'forearms', weight: 0.1 },
      { muscle: 'quads', weight: 0.1 },
    ],
  },
  {
    id: 'cable-crunch', name: 'Kabel-Crunches', category: 'core', equipment: 'kabelzug',
    muscles: [{ muscle: 'abs', weight: 1 }],
  },
  {
    id: 'russian-twist', name: 'Russian Twists', category: 'core', equipment: 'sonstiges',
    muscles: [{ muscle: 'abs', weight: 1 }],
  },
  {
    id: 'ab-wheel', name: 'Ab-Wheel Rollout', category: 'core', equipment: 'sonstiges',
    muscles: [
      { muscle: 'abs', weight: 0.7 }, { muscle: 'lats', weight: 0.15 },
      { muscle: 'shoulder_front', weight: 0.1 }, { muscle: 'lower_back', weight: 0.05 },
    ],
  },
];

export const CATEGORY_LABELS: Record<Exercise['category'], string> = {
  push: 'Push (Drücken)',
  pull: 'Pull (Ziehen)',
  beine: 'Beine',
  core: 'Core / Bauch',
  ganzkoerper: 'Ganzkörper',
};

export const EQUIPMENT_LABELS: Record<Exercise['equipment'], string> = {
  langhantel: 'Langhantel',
  kurzhantel: 'Kurzhantel',
  maschine: 'Maschine',
  kabelzug: 'Kabelzug',
  koerpergewicht: 'Körpergewicht',
  sonstiges: 'Sonstiges',
};
