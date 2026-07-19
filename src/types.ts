// Zentrale Domain-Typen der Trainingsapp

export type MuscleGroupId =
  | 'chest_upper'
  | 'chest_mid'
  | 'chest_lower'
  | 'shoulder_front'
  | 'shoulder_side'
  | 'shoulder_rear'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'traps'
  | 'lats'
  | 'upper_back'
  | 'lower_back'
  | 'abs'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves';

export interface MuscleGroup {
  id: MuscleGroupId;
  name: string;
  shortName: string;
  /** In welcher Ansicht die Gruppe sichtbar ist */
  views: ('front' | 'back')[];
}

/** Gewichtete Zuordnung einer Übung zu einer Muskelgruppe (Summe ≈ 1) */
export interface MuscleWeight {
  muscle: MuscleGroupId;
  weight: number;
}

export type ExerciseCategory = 'push' | 'pull' | 'beine' | 'core' | 'ganzkoerper';
export type Equipment =
  | 'langhantel'
  | 'kurzhantel'
  | 'maschine'
  | 'kabelzug'
  | 'koerpergewicht'
  | 'sonstiges';

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  equipment: Equipment;
  muscles: MuscleWeight[];
  isCustom?: boolean;
}

export type SetType = 'warmup' | 'work' | 'drop';

export interface WorkoutSet {
  id: string;
  exerciseId: string;
  reps: number;
  /** Gewicht in kg (0 = Körpergewicht) */
  weight: number;
  /** Subjektive Anstrengung 1–10 */
  rpe?: number;
  type: SetType;
}

export interface Workout {
  id: string;
  /** ISO-Datum inkl. Uhrzeit */
  date: string;
  durationMin?: number;
  notes?: string;
  sets: WorkoutSet[];
  updatedAt: string;
}

export type Sex = 'w' | 'm' | 'd';
export type TrainingLevel = 'anfaenger' | 'fortgeschritten' | 'sehr_fortgeschritten';
export type TrainingGoal = 'muskelaufbau' | 'kraft' | 'ausdauer' | 'allgemeine_fitness';

export interface UserProfile {
  name?: string;
  age?: number;
  sex?: Sex;
  heightCm?: number;
  weightKg?: number;
  level?: TrainingLevel;
  goal?: TrainingGoal;
  experienceYears?: number;
  sport?: string;
}

export type MetricId =
  | 'frequency'
  | 'sets'
  | 'reps'
  | 'volume'
  | 'avgWeight'
  | 'maxWeight'
  | 'e1rm'
  | 'intensity'
  | 'recency'
  | 'progress'
  | 'deficit';

export interface MuscleMetrics {
  muscle: MuscleGroupId;
  /** Anzahl Trainingstage mit Belastung dieser Gruppe */
  frequency: number;
  /** Gewichtete Arbeitssätze */
  sets: number;
  /** Gewichtete Wiederholungen */
  reps: number;
  /** Gewichtetes Volumen in kg */
  volume: number;
  /** Ø Gewicht (nur Übungen mit primärer Beteiligung) */
  avgWeight: number | null;
  /** Maximalgewicht (nur primäre Übungen) */
  maxWeight: number | null;
  /** Geschätztes 1RM (Epley, nur primäre Übungen) */
  e1rm: number | null;
  /** Ø RPE der Arbeitssätze */
  intensity: number | null;
  /** Tage seit letzter Belastung (null = nie trainiert) */
  daysSince: number | null;
  /** Volumenänderung 2. Hälfte vs. 1. Hälfte des Zeitraums in % (null = zu wenig Daten) */
  progress: number | null;
  /** Kombinierter Defizitwert 0–100 (100 = größtes Defizit) */
  deficit: number;
}
