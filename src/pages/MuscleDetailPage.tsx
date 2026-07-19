import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceArea,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { MUSCLE_GROUP_MAP, MUSCLE_GROUPS, muscleName } from '../data/muscleGroups';
import {
  FREQUENCY_GUIDELINE, MUSCLES_WITH_STRENGTH_DATA, SOURCES,
  STRENGTH_STANDARDS, VOLUME_GUIDELINE,
} from '../data/referenceData';
import SourceInfo from '../components/SourceInfo';
import {
  allTime, computeAllMetrics, exercisesForMuscle, lastNDays, weeklySeries,
} from '../lib/metrics/metrics';
import { useStore } from '../lib/store';
import type { MuscleGroupId } from '../types';

const PERIODS: { days: number | 'all'; label: string }[] = [
  { days: 30, label: '30 T.' },
  { days: 90, label: '90 T.' },
  { days: 365, label: '1 Jahr' },
  { days: 'all', label: 'Gesamt' },
];

const chartTooltip = {
  contentStyle: {
    background: '#1e293b', border: '1px solid #334155',
    borderRadius: 8, fontSize: 12, color: '#f1f5f9',
  },
};

export default function MuscleDetailPage() {
  const { muscleId } = useParams();
  const navigate = useNavigate();
  const muscle = muscleId as MuscleGroupId;
  const workouts = useStore((s) => s.workouts);
  const allExercises = useStore((s) => s.allExercises)();
  const accent = useStore((s) => s.accentColor);
  const [days, setDays] = useState<number | 'all'>(30);

  const valid = muscle && MUSCLE_GROUP_MAP[muscle];
  const period = useMemo(
    () => (days === 'all' ? allTime(workouts) : lastNDays(days)),
    [days, workouts],
  );

  const all = useMemo(
    () => computeAllMetrics(workouts, allExercises, period),
    [workouts, allExercises, period],
  );
  const series = useMemo(
    () => (valid ? weeklySeries(workouts, allExercises, muscle, period) : []),
    [workouts, allExercises, muscle, period, valid],
  );
  const usedExercises = useMemo(
    () => (valid ? exercisesForMuscle(workouts, allExercises, muscle, period) : []),
    [workouts, allExercises, muscle, period, valid],
  );

  if (!valid) {
    return (
      <div className="space-y-3">
        <p>Unbekannte Muskelgruppe.</p>
        <Link to="/" className="text-accent">Zurück zum Dashboard</Link>
      </div>
    );
  }

  const m = all.get(muscle)!;
  const totalVolume = [...all.values()].reduce((s, x) => s + x.volume, 0);
  const share = totalVolume > 0 ? (m.volume / totalVolume) * 100 : 0;
  const weeks = Math.max(
    1,
    (period.to.getTime() - period.from.getTime()) / (7 * 86_400_000),
  );
  const setsPerWeek = m.sets / weeks;

  const standard = STRENGTH_STANDARDS.find((s) => s.muscle === muscle);
  const hasStrengthData = MUSCLES_WITH_STRENGTH_DATA.includes(muscle);

  const stats: { label: string; value: string }[] = [
    { label: 'Trainingstage', value: String(m.frequency) },
    { label: 'Arbeitssätze', value: String(m.sets) },
    { label: 'Sätze/Woche', value: setsPerWeek.toFixed(1) },
    { label: 'Wiederholungen', value: String(m.reps) },
    { label: 'Volumen', value: `${m.volume.toLocaleString('de-DE')} kg` },
    { label: 'Ø Gewicht', value: m.avgWeight != null ? `${m.avgWeight} kg` : '–' },
    { label: 'Max. Gewicht', value: m.maxWeight != null ? `${m.maxWeight} kg` : '–' },
    { label: 'Gesch. 1RM', value: m.e1rm != null ? `${m.e1rm} kg` : '–' },
    { label: 'Ø RPE', value: m.intensity != null ? String(m.intensity) : '–' },
    {
      label: 'Letzte Belastung',
      value: m.daysSince === null ? 'nie' : m.daysSince === 0 ? 'heute' : `vor ${m.daysSince} T.`,
    },
    { label: 'Fortschritt', value: m.progress != null ? `${m.progress > 0 ? '+' : ''}${m.progress} %` : '–' },
    { label: 'Defizitwert', value: `${m.deficit}/100` },
  ];

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <button onClick={() => navigate(-1)} className="text-xs text-slate-400">← Zurück</button>
          <h1 className="text-xl font-bold">{muscleName(muscle)}</h1>
        </div>
        <div className="flex gap-1 rounded-lg bg-card p-1">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              onClick={() => setDays(p.days)}
              className={`rounded-md px-2 py-1 text-xs ${
                days === p.days ? 'bg-card-2 text-white' : 'text-slate-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      {/* Kennzahlen-Grid */}
      <div className="grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-card p-2.5 text-center">
            <div className="text-sm font-semibold">{s.value}</div>
            <div className="text-[10px] text-slate-400">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Volumen pro Woche */}
      <ChartCard title="Volumen pro Woche (kg)">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={series} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
            <Tooltip {...chartTooltip} />
            <Bar dataKey="volume" name="Volumen" fill={accent} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Sätze pro Woche mit Richtwert-Band */}
      <ChartCard title="Arbeitssätze pro Woche">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={series} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} domain={[0, (max: number) => Math.max(max, 22)]} />
            <Tooltip {...chartTooltip} />
            <ReferenceArea
              y1={VOLUME_GUIDELINE.minSetsPerWeek}
              y2={VOLUME_GUIDELINE.maxSetsPerWeek}
              fill="#22c55e" fillOpacity={0.08} stroke="#22c55e" strokeOpacity={0.3}
            />
            <Bar dataKey="sets" name="Sätze" fill="#a78bfa" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <p className="mt-1 text-[11px] text-slate-400">
          Grünes Band: {VOLUME_GUIDELINE.minSetsPerWeek}–{VOLUME_GUIDELINE.maxSetsPerWeek}{' '}
          Sätze/Woche laut Meta-Analyse.
        </p>
        <SourceInfo source={SOURCES[VOLUME_GUIDELINE.sourceKey]} />
      </ChartCard>

      {/* 1RM-Entwicklung */}
      <ChartCard title="Geschätztes 1RM (kg)">
        {series.some((w) => w.e1rm !== null) ? (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={series} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} domain={['auto', 'auto']} />
              <Tooltip {...chartTooltip} />
              <Line
                type="monotone" dataKey="e1rm" name="1RM" stroke={accent}
                strokeWidth={2} dot={{ r: 3 }} connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="py-4 text-sm text-slate-400">
            Kein 1RM berechenbar – es wurden im Zeitraum keine Übungen mit primärer
            Beteiligung dieser Muskelgruppe und Zusatzgewicht trainiert.
          </p>
        )}
      </ChartCard>

      {/* Intensität */}
      <ChartCard title="Subjektive Anstrengung (Ø RPE pro Woche)">
        {series.some((w) => w.avgRpe !== null) ? (
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={series} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} domain={[0, 10]} />
              <Tooltip {...chartTooltip} />
              <Line
                type="monotone" dataKey="avgRpe" name="RPE" stroke="#fb923c"
                strokeWidth={2} dot={{ r: 3 }} connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="py-4 text-sm text-slate-400">
            Keine RPE-Werte erfasst. Trage beim Training die subjektive Anstrengung
            (1–10) ein, um die Intensitätsentwicklung zu sehen.
          </p>
        )}
      </ChartCard>

      {/* Verhältnis zu anderen Muskelgruppen */}
      <ChartCard title="Anteil am Gesamtvolumen">
        <div className="flex items-center gap-3">
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-card-2">
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, share)}%` }} />
          </div>
          <span className="text-sm font-semibold">{share.toFixed(1)} %</span>
        </div>
        <p className="mt-2 text-[11px] text-slate-400">
          Gleichverteilt über alle {MUSCLE_GROUPS.length} Gruppen wären es{' '}
          {(100 / MUSCLE_GROUPS.length).toFixed(1)} %. Große Muskelgruppen dürfen
          deutlich darüber liegen.
        </p>
      </ChartCard>

      {/* Referenzvergleich Kraft */}
      <ChartCard title="Kraftvergleich mit Referenzprofilen">
        {hasStrengthData && standard ? (
          <p className="text-sm text-slate-300">
            Für {muscleName(muscle)} existieren Kraft-Referenzdaten über{' '}
            <strong>{standard.exerciseName}</strong>.{' '}
            <Link to="/vergleich" className="text-accent underline">
              Zum Profilvergleich →
            </Link>
          </p>
        ) : (
          <p className="text-sm text-slate-400">
            Für diese Muskelgruppe liegen{' '}
            <strong className="text-amber-400/90">keine belastbaren Kraft-Referenzdaten</strong>{' '}
            vor – es werden bewusst keine scheinbar präzisen Vergleichswerte angezeigt.
            Volumen- und Frequenz-Richtwerte (siehe oben) gelten trotzdem.
          </p>
        )}
        <p className="mt-2 text-[11px] text-slate-400">
          Frequenz-Richtwert: mindestens {FREQUENCY_GUIDELINE.minSessionsPerWeek}×/Woche pro
          Muskelgruppe.
        </p>
        <SourceInfo source={SOURCES[FREQUENCY_GUIDELINE.sourceKey]} />
      </ChartCard>

      {/* Verwendete Übungen */}
      <ChartCard title="Verwendete Übungen im Zeitraum">
        {usedExercises.length === 0 ? (
          <p className="text-sm text-slate-400">Keine Übungen im Zeitraum.</p>
        ) : (
          <ul className="divide-y divide-slate-700/60 text-sm">
            {usedExercises.map((e) => (
              <li key={e.exercise.id} className="flex items-center justify-between py-1.5">
                <span>{e.exercise.name}</span>
                <span className="text-xs text-slate-400">
                  {e.sets} Sätze · {e.volume.toLocaleString('de-DE')} kg
                  {e.maxWeight > 0 ? ` · max ${e.maxWeight} kg` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </ChartCard>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-card p-4">
      <h2 className="mb-2 text-sm font-semibold text-slate-300">{title}</h2>
      {children}
    </div>
  );
}
