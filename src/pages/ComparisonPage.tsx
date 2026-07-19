import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart,
  ResponsiveContainer, Legend,
} from 'recharts';
import SourceInfo from '../components/SourceInfo';
import {
  REFERENCE_PROFILES, SOURCES, STRENGTH_STANDARDS, VOLUME_GUIDELINE,
} from '../data/referenceData';
import { muscleName } from '../data/muscleGroups';
import { computeAllMetrics, epley1RM, lastNDays } from '../lib/metrics/metrics';
import { useStore } from '../lib/store';
import type { MuscleGroupId } from '../types';

/** Körperregionen für die Radar-Ausgewogenheitsansicht */
const REGIONS: { label: string; muscles: MuscleGroupId[] }[] = [
  { label: 'Brust', muscles: ['chest_upper', 'chest_mid', 'chest_lower'] },
  { label: 'Schultern', muscles: ['shoulder_front', 'shoulder_side', 'shoulder_rear'] },
  { label: 'Arme', muscles: ['biceps', 'triceps', 'forearms'] },
  { label: 'Rücken', muscles: ['traps', 'lats', 'upper_back', 'lower_back'] },
  { label: 'Core', muscles: ['abs'] },
  { label: 'Beine', muscles: ['glutes', 'quads', 'hamstrings', 'adductors', 'calves'] },
];

export default function ComparisonPage() {
  const profile = useStore((s) => s.profile);
  const workouts = useStore((s) => s.workouts);
  const allExercises = useStore((s) => s.allExercises)();
  const accent = useStore((s) => s.accentColor);
  const [profileId, setProfileId] = useState(
    () =>
      REFERENCE_PROFILES.find(
        (p) => p.sex === (useStore.getState().profile.sex === 'm' ? 'm' : 'w'),
      )!.id,
  );

  const refProfile = REFERENCE_PROFILES.find((p) => p.id === profileId)!;
  const bw = profile.weightKg;

  // Bestes geschätztes 1RM je Standard-Lift (gesamte Historie)
  const best1RM = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of workouts) {
      for (const s of w.sets) {
        if (s.type === 'warmup' || s.weight <= 0) continue;
        const est = epley1RM(s.weight, s.reps);
        if (est > (map.get(s.exerciseId) ?? 0)) map.set(s.exerciseId, est);
      }
    }
    return map;
  }, [workouts]);

  const period = useMemo(() => lastNDays(30), []);
  const metrics = useMemo(
    () => computeAllMetrics(workouts, allExercises, period),
    [workouts, allExercises, period],
  );

  // Trainingstage pro Woche (30 Tage)
  const sessionsPerWeek = useMemo(() => {
    const days = new Set(
      workouts
        .filter((w) => new Date(w.date) >= period.from)
        .map((w) => w.date.slice(0, 10)),
    );
    return (days.size / 30) * 7;
  }, [workouts, period]);

  // Radar: Volumenanteil je Region vs. gleichmäßige Verteilung
  const radarData = useMemo(() => {
    const totalVolume = [...metrics.values()].reduce((s, m) => s + m.volume, 0);
    return REGIONS.map((r) => {
      const vol = r.muscles.reduce((s, m) => s + (metrics.get(m)?.volume ?? 0), 0);
      return {
        region: r.label,
        eigen: totalVolume > 0 ? Math.round((vol / totalVolume) * 100) : 0,
        ausgewogen: Math.round((100 / REGIONS.length) * 10) / 10,
      };
    });
  }, [metrics]);

  const setsPerWeekByRegion = useMemo(() => {
    return REGIONS.map((r) => {
      const sets = r.muscles.reduce((s, m) => s + (metrics.get(m)?.sets ?? 0), 0);
      return { label: r.label, setsPerWeek: (sets / 30) * 7 };
    });
  }, [metrics]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Profilvergleich</h1>

      {/* Profilauswahl */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {REFERENCE_PROFILES.map((p) => (
          <button
            key={p.id}
            onClick={() => setProfileId(p.id)}
            className={`rounded-xl p-3 text-left text-sm ${
              profileId === p.id ? 'bg-accent text-slate-900' : 'bg-card text-slate-200'
            }`}
          >
            <span className="font-semibold">{p.name}</span>
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-card p-4 text-sm text-slate-300">
        <p>{refProfile.description}</p>
        {refProfile.caveat && (
          <p className="mt-2 text-xs text-amber-400/90">⚠ {refProfile.caveat}</p>
        )}
        <SourceInfo source={SOURCES.strengthlevel} />
      </div>

      {(!bw || !profile.sex) && (
        <div className="rounded-xl border border-amber-500/40 bg-card p-4 text-sm text-amber-300">
          Für den Kraftvergleich werden dein <strong>Körpergewicht</strong> und{' '}
          <strong>Geschlecht</strong> benötigt (Referenzwerte sind Vielfache des
          Körpergewichts).{' '}
          <Link to="/profil" className="underline">Profil ausfüllen →</Link>
        </div>
      )}

      {/* Kraftvergleich */}
      <div className="rounded-xl bg-card p-4">
        <h2 className="mb-2 text-sm font-semibold text-slate-300">
          Kraftwerte (geschätztes 1RM, beste Leistung)
        </h2>
        {profile.sex === 'd' && (
          <p className="mb-2 text-xs text-slate-400">
            Die Quelldaten liegen nur getrennt nach Frauen/Männern vor – es wird das
            Referenzprofil „{refProfile.sex === 'w' ? 'Frau' : 'Mann'}" verwendet.
          </p>
        )}
        <ul className="space-y-3">
          {STRENGTH_STANDARDS.map((std) => {
            const user = best1RM.get(std.exerciseId);
            const ratio = std.levels[refProfile.sex][refProfile.strengthLevel];
            const refValue = bw ? ratio * bw : null;
            const deviation =
              user != null && refValue ? ((user - refValue) / refValue) * 100 : null;
            return (
              <li key={std.exerciseId} className="rounded-lg bg-card-2 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{std.exerciseName}</span>
                  <span className="text-xs text-slate-400">
                    → {muscleName(std.muscle)}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <div className="font-semibold text-sm">
                      {user != null ? `${Math.round(user)} kg` : '–'}
                    </div>
                    <div className="text-slate-400">Du</div>
                  </div>
                  <div>
                    <div className="font-semibold text-sm">
                      {refValue != null ? `${Math.round(refValue)} kg` : `${ratio} × KG`}
                    </div>
                    <div className="text-slate-400">Referenz</div>
                  </div>
                  <div>
                    <div
                      className={`font-semibold text-sm ${
                        deviation == null
                          ? 'text-slate-400'
                          : deviation >= 0
                            ? 'text-green-400'
                            : 'text-red-400'
                      }`}
                    >
                      {deviation != null
                        ? `${deviation >= 0 ? '+' : ''}${Math.round(deviation)} %`
                        : '–'}
                    </div>
                    <div className="text-slate-400">Abweichung</div>
                  </div>
                </div>
                {user != null && refValue != null && (
                  <VergleichBar user={user} reference={refValue} />
                )}
                {user == null && (
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Keine eigenen Daten – trainiere „{std.exerciseName}", um den
                    Vergleich zu sehen.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Trainingsumfang */}
      <div className="rounded-xl bg-card p-4">
        <h2 className="mb-2 text-sm font-semibold text-slate-300">
          Trainingsumfang (letzte 30 Tage)
        </h2>
        <div className="mb-3 flex items-center justify-between rounded-lg bg-card-2 p-3 text-sm">
          <span>Einheiten pro Woche</span>
          <span>
            <strong>{sessionsPerWeek.toFixed(1)}</strong>{' '}
            <span className="text-xs text-slate-400">
              (Referenz: {refProfile.sessionsPerWeek[0]}–{refProfile.sessionsPerWeek[1]})
            </span>
          </span>
        </div>
        <h3 className="mb-1 text-xs text-slate-400">
          Arbeitssätze pro Woche und Region (Referenz: {refProfile.setsPerWeek[0]}–
          {refProfile.setsPerWeek[1]} pro Muskelgruppe)
        </h3>
        <ul className="space-y-1.5">
          {setsPerWeekByRegion.map((r) => {
            const inRange =
              r.setsPerWeek >= refProfile.setsPerWeek[0] &&
              r.setsPerWeek <= Math.max(refProfile.setsPerWeek[1], VOLUME_GUIDELINE.maxSetsPerWeek);
            return (
              <li key={r.label} className="flex items-center gap-2 text-sm">
                <span className="w-20 shrink-0">{r.label}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-card-2">
                  <div
                    className={`h-full rounded-full ${inRange ? 'bg-green-500' : 'bg-orange-500'}`}
                    style={{ width: `${Math.min(100, (r.setsPerWeek / 25) * 100)}%` }}
                  />
                </div>
                <span className="w-10 text-right text-xs text-slate-400">
                  {r.setsPerWeek.toFixed(1)}
                </span>
              </li>
            );
          })}
        </ul>
        <SourceInfo source={SOURCES[VOLUME_GUIDELINE.sourceKey]} />
      </div>

      {/* Radar Ausgewogenheit */}
      <div className="rounded-xl bg-card p-4">
        <h2 className="mb-1 text-sm font-semibold text-slate-300">
          Belastungsverteilung (Volumenanteil in %)
        </h2>
        <p className="mb-2 text-[11px] text-slate-400">
          Vergleich deiner Volumenverteilung mit einer rechnerischen Gleichverteilung –
          für die „ideale" Verteilung existieren keine belastbaren Referenzdaten, große
          Muskelgruppen dürfen deutlich über dem Gleichverteilungswert liegen.
        </p>
        <ResponsiveContainer width="100%" height={260}>
          <RadarChart data={radarData} outerRadius="70%">
            <PolarGrid stroke="#334155" />
            <PolarAngleAxis dataKey="region" tick={{ fill: '#94a3b8', fontSize: 11 }} />
            <PolarRadiusAxis tick={{ fill: '#64748b', fontSize: 9 }} />
            <Radar name="Du" dataKey="eigen" stroke={accent} fill={accent} fillOpacity={0.35} />
            <Radar
              name="Gleichverteilung" dataKey="ausgewogen" stroke="#94a3b8"
              fill="#94a3b8" fillOpacity={0.1}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function VergleichBar({ user, reference }: { user: number; reference: number }) {
  const max = Math.max(user, reference) * 1.15;
  return (
    <div className="mt-2 space-y-1">
      <div className="flex items-center gap-2">
        <span className="w-14 text-[10px] text-slate-400">Du</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-700">
          <div className="h-full rounded-full bg-accent" style={{ width: `${(user / max) * 100}%` }} />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-14 text-[10px] text-slate-400">Referenz</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-700">
          <div className="h-full rounded-full bg-slate-400" style={{ width: `${(reference / max) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
