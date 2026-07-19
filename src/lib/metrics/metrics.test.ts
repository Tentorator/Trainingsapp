import { describe, expect, it } from 'vitest';
import type { Exercise, Workout } from '../../types';
import {
  computeAllMetrics,
  computeMuscleMetrics,
  epley1RM,
  lastNDays,
  metricColorLevel,
  weeklySeries,
} from './metrics';

const bench: Exercise = {
  id: 'bench', name: 'Bankdrücken', category: 'push', equipment: 'langhantel',
  muscles: [
    { muscle: 'chest_mid', weight: 0.5 },
    { muscle: 'triceps', weight: 0.25 },
    { muscle: 'shoulder_front', weight: 0.25 },
  ],
};
const curl: Exercise = {
  id: 'curl', name: 'Curls', category: 'pull', equipment: 'kurzhantel',
  muscles: [
    { muscle: 'biceps', weight: 0.8 },
    { muscle: 'forearms', weight: 0.2 },
  ],
};
const exercises = [bench, curl];

function workout(date: string, sets: Workout['sets']): Workout {
  return { id: `w-${date}`, date, sets, updatedAt: date };
}

const NOW = new Date('2026-07-19T12:00:00');

describe('epley1RM', () => {
  it('gibt bei 1 Wiederholung das Gewicht selbst zurück', () => {
    expect(epley1RM(100, 1)).toBe(100);
  });
  it('schätzt 1RM nach Epley', () => {
    expect(epley1RM(100, 10)).toBeCloseTo(133.33, 1);
  });
  it('liefert 0 für ungültige Eingaben', () => {
    expect(epley1RM(0, 5)).toBe(0);
    expect(epley1RM(100, 0)).toBe(0);
  });
});

describe('computeMuscleMetrics', () => {
  const period = lastNDays(30, NOW);

  it('verteilt Volumen gewichtet auf Muskelgruppen', () => {
    const workouts = [
      workout('2026-07-15T10:00:00', [
        { id: 's1', exerciseId: 'bench', reps: 10, weight: 80, type: 'work' },
      ]),
    ];
    const chest = computeMuscleMetrics(workouts, exercises, 'chest_mid', period, NOW);
    const triceps = computeMuscleMetrics(workouts, exercises, 'triceps', period, NOW);
    // 10 × 80 = 800 kg Gesamtvolumen
    expect(chest.volume).toBe(400); // 50 %
    expect(triceps.volume).toBe(200); // 25 %
    expect(chest.sets).toBe(0.5);
    expect(triceps.sets).toBe(0.3); // gerundet von 0.25
  });

  it('ignoriert Aufwärmsätze', () => {
    const workouts = [
      workout('2026-07-15T10:00:00', [
        { id: 's1', exerciseId: 'bench', reps: 10, weight: 40, type: 'warmup' },
        { id: 's2', exerciseId: 'bench', reps: 10, weight: 80, type: 'work' },
      ]),
    ];
    const chest = computeMuscleMetrics(workouts, exercises, 'chest_mid', period, NOW);
    expect(chest.volume).toBe(400);
    expect(chest.frequency).toBe(1);
  });

  it('berechnet Max-Gewicht und 1RM nur für primäre Übungen', () => {
    const workouts = [
      workout('2026-07-15T10:00:00', [
        { id: 's1', exerciseId: 'bench', reps: 5, weight: 100, type: 'work' },
      ]),
    ];
    const chest = computeMuscleMetrics(workouts, exercises, 'chest_mid', period, NOW);
    // Trizeps ist mit 0.25 nur sekundär beteiligt → keine Gewichts-Kennzahlen
    const triceps = computeMuscleMetrics(workouts, exercises, 'triceps', period, NOW);
    expect(chest.maxWeight).toBe(100);
    expect(chest.e1rm).toBeCloseTo(116.7, 1);
    expect(triceps.maxWeight).toBeNull();
    expect(triceps.e1rm).toBeNull();
  });

  it('zählt Trainingstage und Tage seit letzter Belastung', () => {
    const workouts = [
      workout('2026-07-10T10:00:00', [
        { id: 's1', exerciseId: 'curl', reps: 12, weight: 14, type: 'work' },
      ]),
      workout('2026-07-15T10:00:00', [
        { id: 's2', exerciseId: 'curl', reps: 12, weight: 14, type: 'work' },
      ]),
    ];
    const biceps = computeMuscleMetrics(workouts, exercises, 'biceps', period, NOW);
    expect(biceps.frequency).toBe(2);
    expect(biceps.daysSince).toBe(4); // 15.07. → 19.07.
  });

  it('liefert null-Werte für nie trainierte Muskelgruppen', () => {
    const quads = computeMuscleMetrics([], exercises, 'quads', period, NOW);
    expect(quads.volume).toBe(0);
    expect(quads.daysSince).toBeNull();
    expect(quads.e1rm).toBeNull();
  });

  it('berechnet Fortschritt aus Volumenvergleich der Zeitraumhälften', () => {
    const workouts = [
      // 1. Hälfte (ca. 20.06.–04.07.)
      workout('2026-06-25T10:00:00', [
        { id: 's1', exerciseId: 'curl', reps: 10, weight: 10, type: 'work' },
      ]),
      // 2. Hälfte
      workout('2026-07-15T10:00:00', [
        { id: 's2', exerciseId: 'curl', reps: 10, weight: 15, type: 'work' },
      ]),
    ];
    const biceps = computeMuscleMetrics(workouts, exercises, 'biceps', period, NOW);
    expect(biceps.progress).toBeCloseTo(50, 0); // 80 → 120 = +50 %
  });
});

describe('computeAllMetrics + Farbskala', () => {
  const period = lastNDays(30, NOW);
  const workouts = [
    workout('2026-07-15T10:00:00', [
      { id: 's1', exerciseId: 'bench', reps: 10, weight: 80, type: 'work' },
      { id: 's2', exerciseId: 'bench', reps: 10, weight: 80, type: 'work' },
      { id: 's3', exerciseId: 'curl', reps: 10, weight: 10, type: 'work' },
    ]),
  ];

  it('weist der stärksten Gruppe das geringste Defizit zu', () => {
    const all = computeAllMetrics(workouts, exercises, period, NOW);
    const chest = all.get('chest_mid')!;
    const quads = all.get('quads')!;
    expect(chest.deficit).toBeLessThan(quads.deficit);
    expect(quads.deficit).toBe(100); // nie trainiert
  });

  it('färbt hohe Volumina grün und niedrige rot', () => {
    const all = computeAllMetrics(workouts, exercises, period, NOW);
    expect(metricColorLevel(all, 'chest_mid', 'volume')).toBe(4);
    expect(metricColorLevel(all, 'quads', 'volume')).toBe(0);
  });

  it('gibt null (grau) zurück, wenn keine Daten existieren', () => {
    const all = computeAllMetrics([], exercises, period, NOW);
    expect(metricColorLevel(all, 'quads', 'maxWeight')).toBeNull();
  });
});

describe('weeklySeries', () => {
  it('aggregiert pro Kalenderwoche und füllt Lücken mit 0', () => {
    const period = lastNDays(28, NOW);
    const workouts = [
      workout('2026-07-14T10:00:00', [
        { id: 's1', exerciseId: 'curl', reps: 10, weight: 10, type: 'work' },
      ]),
    ];
    const series = weeklySeries(workouts, exercises, 'biceps', period);
    expect(series.length).toBeGreaterThanOrEqual(4);
    const total = series.reduce((s, w) => s + w.volume, 0);
    expect(total).toBe(80); // 10×10×0.8
    expect(series.some((w) => w.volume === 0)).toBe(true);
  });
});
