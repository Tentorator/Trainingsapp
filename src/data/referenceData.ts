import type { MuscleGroupId } from '../types';

/**
 * Referenzdatenbank mit nachvollziehbaren Quellen.
 *
 * Wichtig (siehe Issue #1): Es wird kein universeller „Spitzensportler" erfunden.
 * Kraftwerte sind stark abhängig von Sportart, Gewichtsklasse und Trainingsform –
 * deshalb werden Leistungsstufen (Anfänger → Elite) als Wertebereiche relativ zum
 * Körpergewicht angegeben. Wo keine belastbaren Daten existieren, wird das
 * transparent gekennzeichnet (dataAvailable: false).
 */

export interface ReferenceSource {
  name: string;
  url?: string;
  published: string;
  targetGroup: string;
  sampleSize: string;
  method: string;
  note?: string;
}

export const SOURCES: Record<string, ReferenceSource> = {
  strengthlevel: {
    name: 'Strength Level – Crowdsourcing-Kraftstandards',
    url: 'https://strengthlevel.com',
    published: 'laufend aktualisiert (abgerufen 2026)',
    targetGroup: 'Freizeit- und Leistungssportler weltweit, 14–90+ Jahre',
    sampleSize: '> 10 Mio. eingetragene Lifts',
    method:
      'Perzentile aus Nutzereinträgen; Stufen: Anfänger (~5. Perzentil), Fortgeschritten (~50.), Elite (~95.); Angabe als Vielfaches des Körpergewichts (1RM)',
    note:
      'Crowdsourcing-Daten, keine kontrollierte Studie – Selbstauskunft kann Werte nach oben verzerren.',
  },
  schoenfeld2017: {
    name: 'Schoenfeld, Ogborn & Krieger (2017): Dose-response relationship between weekly resistance training volume and increases in muscle mass',
    url: 'https://pubmed.ncbi.nlm.nih.gov/27433992/',
    published: '2017, Journal of Sports Sciences',
    targetGroup: 'gesunde Erwachsene, gemischtes Trainingsniveau',
    sampleSize: 'Meta-Analyse über 15 Studien',
    method:
      'Dosis-Wirkungs-Beziehung wöchentlicher Satzzahlen pro Muskelgruppe auf Hypertrophie',
  },
  schoenfeld2016: {
    name: 'Schoenfeld, Ogborn & Krieger (2016): Effects of resistance training frequency on measures of muscle hypertrophy',
    url: 'https://pubmed.ncbi.nlm.nih.gov/27102172/',
    published: '2016, Sports Medicine',
    targetGroup: 'gesunde Erwachsene',
    sampleSize: 'Meta-Analyse über 10 Studien',
    method: 'Vergleich von Trainingsfrequenzen (1× vs. ≥2×/Woche pro Muskelgruppe)',
  },
  who2020: {
    name: 'WHO Guidelines on Physical Activity and Sedentary Behaviour',
    url: 'https://www.who.int/publications/i/item/9789240015128',
    published: '2020',
    targetGroup: 'Erwachsene 18–64 Jahre, weltweit',
    sampleSize: 'Leitlinie auf Basis systematischer Reviews',
    method: 'Empfehlung: muskelkräftigende Aktivität an ≥2 Tagen/Woche',
  },
};

/** Kraftstandards als Vielfache des Körpergewichts (geschätztes 1RM) */
export interface StrengthStandard {
  exerciseId: string;
  exerciseName: string;
  /** Muskelgruppe, der der Lift primär zugeordnet wird */
  muscle: MuscleGroupId;
  sourceKey: keyof typeof SOURCES;
  /** Vielfache des Körpergewichts je Stufe */
  levels: Record<Sex1, { anfaenger: number; fortgeschritten: number; elite: number }>;
}

type Sex1 = 'w' | 'm';

export const STRENGTH_STANDARDS: StrengthStandard[] = [
  {
    exerciseId: 'bench-press', exerciseName: 'Bankdrücken', muscle: 'chest_mid',
    sourceKey: 'strengthlevel',
    levels: {
      m: { anfaenger: 0.5, fortgeschritten: 1.0, elite: 1.75 },
      w: { anfaenger: 0.25, fortgeschritten: 0.6, elite: 1.1 },
    },
  },
  {
    exerciseId: 'squat', exerciseName: 'Kniebeugen', muscle: 'quads',
    sourceKey: 'strengthlevel',
    levels: {
      m: { anfaenger: 0.75, fortgeschritten: 1.5, elite: 2.5 },
      w: { anfaenger: 0.5, fortgeschritten: 1.1, elite: 1.9 },
    },
  },
  {
    exerciseId: 'deadlift', exerciseName: 'Kreuzheben', muscle: 'hamstrings',
    sourceKey: 'strengthlevel',
    levels: {
      m: { anfaenger: 1.0, fortgeschritten: 1.75, elite: 2.75 },
      w: { anfaenger: 0.5, fortgeschritten: 1.25, elite: 2.1 },
    },
  },
  {
    exerciseId: 'ohp', exerciseName: 'Schulterdrücken', muscle: 'shoulder_front',
    sourceKey: 'strengthlevel',
    levels: {
      m: { anfaenger: 0.35, fortgeschritten: 0.65, elite: 1.1 },
      w: { anfaenger: 0.2, fortgeschritten: 0.45, elite: 0.75 },
    },
  },
];

/** Volumen- und Frequenz-Richtwerte pro Muskelgruppe und Woche */
export const VOLUME_GUIDELINE = {
  sourceKey: 'schoenfeld2017' as const,
  minSetsPerWeek: 10,
  maxSetsPerWeek: 20,
  description:
    '≥ 10 Sätze pro Muskelgruppe und Woche zeigen in der Meta-Analyse deutlich größere Hypertrophie-Effekte; oberhalb von ~20 Sätzen flacht der Nutzen ab.',
};

export const FREQUENCY_GUIDELINE = {
  sourceKey: 'schoenfeld2016' as const,
  minSessionsPerWeek: 2,
  description:
    'Muskelgruppen ≥ 2×/Woche zu trainieren führt zu größerer Hypertrophie als 1×/Woche bei gleichem Volumen.',
};

/** Vergleichsprofile laut Issue #1 */
export interface ReferenceProfile {
  id: string;
  name: string;
  sex: Sex1;
  description: string;
  /** Welche Leistungsstufe der Kraftstandards angesetzt wird */
  strengthLevel: 'anfaenger' | 'fortgeschritten' | 'elite';
  /** Wöchentliche Sätze pro (großer) Muskelgruppe als Bereich */
  setsPerWeek: [number, number];
  sessionsPerWeek: [number, number];
  caveat?: string;
}

export const REFERENCE_PROFILES: ReferenceProfile[] = [
  {
    id: 'avg-woman-21',
    name: 'Durchschnittliche 21-jährige Frau',
    sex: 'w',
    description:
      'Freizeitlich aktive Frau ohne systematisches Krafttraining. Kraftwerte ≈ Anfänger-Stufe der Strength-Level-Daten.',
    strengthLevel: 'anfaenger',
    setsPerWeek: [0, 10],
    sessionsPerWeek: [0, 2],
    caveat:
      'Für „durchschnittliche" untrainierte Personen existieren kaum belastbare Kraftdaten – die Anfänger-Perzentile von Strength Level sind eine Näherung und beziehen sich auf Personen, die überhaupt Krafttraining machen.',
  },
  {
    id: 'avg-man-21',
    name: 'Durchschnittlicher 21-jähriger Mann',
    sex: 'm',
    description:
      'Freizeitlich aktiver Mann ohne systematisches Krafttraining. Kraftwerte ≈ Anfänger-Stufe der Strength-Level-Daten.',
    strengthLevel: 'anfaenger',
    setsPerWeek: [0, 10],
    sessionsPerWeek: [0, 2],
    caveat:
      'Für „durchschnittliche" untrainierte Personen existieren kaum belastbare Kraftdaten – die Anfänger-Perzentile von Strength Level sind eine Näherung.',
  },
  {
    id: 'elite-woman-21',
    name: '21-jährige Spitzensportlerin (Kraftsport)',
    sex: 'w',
    description:
      'Leistungsorientierte Kraftsportlerin (~95. Perzentil der Strength-Level-Daten). Trainingsvolumen am oberen Ende der evidenzbasierten Empfehlungen.',
    strengthLevel: 'elite',
    setsPerWeek: [15, 25],
    sessionsPerWeek: [4, 6],
    caveat:
      'Spitzenwerte hängen stark von Sportart und Gewichtsklasse ab (eine Marathonläuferin hat andere Werte als eine Gewichtheberin). Dieses Profil bildet kraftsport­orientierte Athletinnen ab – als Bereich, nicht als exakter Einzelwert.',
  },
  {
    id: 'elite-man-21',
    name: '21-jähriger Spitzensportler (Kraftsport)',
    sex: 'm',
    description:
      'Leistungsorientierter Kraftsportler (~95. Perzentil der Strength-Level-Daten). Trainingsvolumen am oberen Ende der evidenzbasierten Empfehlungen.',
    strengthLevel: 'elite',
    setsPerWeek: [15, 25],
    sessionsPerWeek: [4, 6],
    caveat:
      'Spitzenwerte hängen stark von Sportart und Gewichtsklasse ab. Dieses Profil bildet kraftsport­orientierte Athleten ab – als Bereich, nicht als exakter Einzelwert.',
  },
];

/** Muskelgruppen, für die Kraft-Referenzdaten über die Standard-Lifts existieren */
export const MUSCLES_WITH_STRENGTH_DATA: MuscleGroupId[] = [
  ...new Set(STRENGTH_STANDARDS.map((s) => s.muscle)),
];
