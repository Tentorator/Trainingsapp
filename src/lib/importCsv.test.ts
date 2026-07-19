import { describe, expect, it } from 'vitest';
import { STANDARD_EXERCISES } from '../data/exercises';
import { deterministicUuid, parseGainsCsv } from './importCsv';

const HEADER =
  'Day,Exercise Index,Exercise Name,Set Number,Set Tag,Weight,Weight Unit,Quantity,Quantity Unit,Second Quantity,Second Quantity Unit,Timestamp,Routine Name,Routine ID,Super Set ID';

function csv(...rows: string[]): string {
  return [HEADER, ...rows].join('\n');
}

describe('parseGainsCsv', () => {
  it('gruppiert Sätze desselben Tages zu einem Workout', () => {
    const result = parseGainsCsv(
      csv(
        '13.7.2026,1,Weigthed Pullups,1,,10.0,kilograms,9.0,rep,0.0,,2026-07-13T14:36:07Z,,,',
        '13.7.2026,2,Low Row,1,,50.0,kilograms,12.0,rep,0.0,,2026-07-13T14:50:55Z,,,',
        '5.7.2026,1,Barbell Bench Press,1,,80.0,kilograms,8.0,rep,0.0,,2026-07-05T12:26:22Z,,,',
      ),
      STANDARD_EXERCISES,
    );
    expect(result.workouts).toHaveLength(2);
    expect(result.totalSets).toBe(3);
    const day13 = result.workouts.find((w) => w.date.startsWith('2026-07-13'))!;
    expect(day13.sets).toHaveLength(2);
    expect(day13.date).toBe('2026-07-13T14:36:07Z');
  });

  it('mappt bekannte Alias-Namen auf die Übungsdatenbank', () => {
    const result = parseGainsCsv(
      csv(
        '13.7.2026,1,Weigthed Pullups,1,,10.0,kilograms,9.0,rep,0.0,,2026-07-13T14:36:07Z,,,',
        '13.7.2026,2,Fly mimi das isch e anderi maschine,1,,40.0,kilograms,10.0,rep,0.0,,2026-07-13T14:40:00Z,,,',
        '13.7.2026,3,21,1,,20.0,kilograms,21.0,rep,0.0,,2026-07-13T14:45:00Z,,,',
      ),
      STANDARD_EXERCISES,
    );
    const setIds = result.workouts[0].sets.map((s) => s.exerciseId);
    expect(setIds).toEqual(['pullup', 'pec-deck', 'bb-curl']);
    expect(result.newExercises).toHaveLength(0);
  });

  it('legt für unbekannte Namen eigene Übungen mit Keyword-Heuristik an', () => {
    const result = parseGainsCsv(
      csv('1.7.2026,1,Super Secret Curl Machine,1,,20.0,kilograms,10.0,rep,0.0,,2026-07-01T10:00:00Z,,,'),
      STANDARD_EXERCISES,
    );
    expect(result.newExercises).toHaveLength(1);
    expect(result.newExercises[0].muscles).toEqual([{ muscle: 'biceps', weight: 1 }]);
    expect(result.unassignedNames).toHaveLength(0);
  });

  it('meldet Namen ohne jede Zuordnung', () => {
    const result = parseGainsCsv(
      csv('1.7.2026,1,Xyzzy Foo,1,,20.0,kilograms,10.0,rep,0.0,,2026-07-01T10:00:00Z,,,'),
      STANDARD_EXERCISES,
    );
    expect(result.unassignedNames).toEqual(['Xyzzy Foo']);
    expect(result.newExercises[0].muscles).toEqual([]);
  });

  it('erzeugt deterministische Workout-IDs (Duplikat-Schutz)', () => {
    const row = '13.7.2026,1,Dips,1,,0.0,kilograms,10.0,rep,0.0,,2026-07-13T14:36:07Z,,,';
    const a = parseGainsCsv(csv(row), STANDARD_EXERCISES);
    const b = parseGainsCsv(csv(row), STANDARD_EXERCISES);
    expect(a.workouts[0].id).toBe(b.workouts[0].id);
    expect(a.workouts[0].id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('rechnet Pfund in Kilogramm um und überspringt Nicht-Wiederholungs-Zeilen', () => {
    const result = parseGainsCsv(
      csv(
        '1.7.2026,1,Barbell Bench Press,1,,100.0,pounds,5.0,rep,0.0,,2026-07-01T10:00:00Z,,,',
        '1.7.2026,2,Plank Hold,1,,0.0,kilograms,60.0,second,0.0,,2026-07-01T10:05:00Z,,,',
      ),
      STANDARD_EXERCISES,
    );
    expect(result.workouts[0].sets).toHaveLength(1);
    expect(result.workouts[0].sets[0].weight).toBeCloseTo(45.36, 1);
    expect(result.skippedRows).toBe(1);
  });
});

describe('deterministicUuid', () => {
  it('ist stabil und unterschiedlich für unterschiedliche Eingaben', () => {
    expect(deterministicUuid('a')).toBe(deterministicUuid('a'));
    expect(deterministicUuid('a')).not.toBe(deterministicUuid('b'));
  });
});
