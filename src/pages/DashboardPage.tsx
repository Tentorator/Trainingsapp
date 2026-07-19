import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BodyModel from '../components/BodyModel';
import { MUSCLE_GROUPS, muscleName } from '../data/muscleGroups';
import {
  allTime,
  colorForLevel,
  computeAllMetrics,
  DEFICIT_COLORS,
  lastNDays,
  METRIC_LABELS,
  METRIC_RED_MEANING,
  METRIC_UNITS,
  metricColorLevel,
  metricValue,
} from '../lib/metrics/metrics';
import { useStore } from '../lib/store';
import type { MetricId, MuscleGroupId } from '../types';

const METRIC_ORDER: MetricId[] = [
  'deficit', 'volume', 'sets', 'frequency', 'reps', 'avgWeight',
  'maxWeight', 'e1rm', 'intensity', 'recency', 'progress',
];

const PERIODS: { days: number | 'all'; label: string }[] = [
  { days: 7, label: '7 Tage' },
  { days: 30, label: '30 Tage' },
  { days: 90, label: '90 Tage' },
  { days: 365, label: '1 Jahr' },
  { days: 'all', label: 'Gesamt' },
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const workouts = useStore((s) => s.workouts);
  const allExercises = useStore((s) => s.allExercises)();
  const [metric, setMetric] = useState<MetricId>('deficit');
  const [days, setDays] = useState<number | 'all'>(30);
  const [view, setView] = useState<'front' | 'back'>('front');

  const period = useMemo(
    () => (days === 'all' ? allTime(workouts) : lastNDays(days)),
    [days, workouts],
  );
  const metrics = useMemo(
    () => computeAllMetrics(workouts, allExercises, period),
    [workouts, allExercises, period],
  );

  const colors = useMemo(() => {
    const result: Partial<Record<MuscleGroupId, string>> = {};
    for (const mg of MUSCLE_GROUPS) {
      result[mg.id] = colorForLevel(metricColorLevel(metrics, mg.id, metric));
    }
    return result;
  }, [metrics, metric]);

  const worst = useMemo(() => {
    return [...metrics.values()]
      .sort((a, b) => b.deficit - a.deficit)
      .slice(0, 3);
  }, [metrics]);

  const hasData = workouts.length > 0;

  return (
    <div className="space-y-4">
      <header className="flex items-baseline justify-between">
        <h1 className="text-xl font-bold">Muskel-Dashboard</h1>
        <span className="text-xs text-slate-400">{METRIC_RED_MEANING[metric]}</span>
      </header>

      {/* Kennzahl-Auswahl */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {METRIC_ORDER.map((m) => (
          <button
            key={m}
            onClick={() => setMetric(m)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
              metric === m ? 'bg-accent text-slate-900' : 'bg-card text-slate-300'
            }`}
          >
            {METRIC_LABELS[m]}
          </button>
        ))}
      </div>

      {/* Zeitraum + Ansicht */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 rounded-lg bg-card p-1">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              onClick={() => setDays(p.days)}
              className={`rounded-md px-2.5 py-1 text-xs ${
                days === p.days ? 'bg-card-2 text-white' : 'text-slate-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-lg bg-card p-1">
          {(['front', 'back'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-md px-2.5 py-1 text-xs ${
                view === v ? 'bg-card-2 text-white' : 'text-slate-400'
              }`}
            >
              {v === 'front' ? 'Vorne' : 'Hinten'}
            </button>
          ))}
        </div>
      </div>

      {!hasData && (
        <div className="rounded-xl bg-card p-4 text-sm text-slate-300">
          Noch keine Trainingsdaten vorhanden. Erfasse dein erstes Training über den
          Tab <strong>Training</strong> – das Körpermodell färbt sich dann automatisch ein.
        </div>
      )}

      {/* Körpermodell */}
      <div className="rounded-xl bg-card p-2">
        <BodyModel
          view={view}
          colors={colors}
          onSelect={(m) => navigate(`/muskel/${m}`)}
          className="mx-auto h-[420px] w-full max-w-xs"
        />
        {/* Legende */}
        <div className="flex items-center justify-center gap-1 pb-2 text-[10px] text-slate-400">
          <span>Defizit</span>
          {DEFICIT_COLORS.map((c) => (
            <span key={c} className="h-2.5 w-6 rounded-sm" style={{ background: c }} />
          ))}
          <span>stark</span>
          <span className="ml-2 h-2.5 w-6 rounded-sm bg-[#475569]" />
          <span>keine Daten</span>
        </div>
      </div>

      {/* Größte Defizite */}
      {hasData && (
        <div className="rounded-xl bg-card p-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-300">
            Größte Defizite ({days === 'all' ? 'Gesamt' : `${days} Tage`})
          </h2>
          <ul className="space-y-2">
            {worst.map((m) => (
              <li key={m.muscle}>
                <button
                  onClick={() => navigate(`/muskel/${m.muscle}`)}
                  className="flex w-full items-center justify-between rounded-lg bg-card-2 px-3 py-2 text-left text-sm"
                >
                  <span>{muscleName(m.muscle)}</span>
                  <span className="text-xs text-slate-400">
                    Defizit {m.deficit}/100 ·{' '}
                    {m.daysSince === null
                      ? 'nie trainiert'
                      : `vor ${m.daysSince} Tag${m.daysSince === 1 ? '' : 'en'}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Wert-Tabelle für gewählte Kennzahl */}
      <div className="rounded-xl bg-card p-4">
        <h2 className="mb-2 text-sm font-semibold text-slate-300">
          {METRIC_LABELS[metric]} je Muskelgruppe
        </h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          {MUSCLE_GROUPS.map((mg) => {
            const m = metrics.get(mg.id)!;
            const v = metricValue(m, metric);
            return (
              <button
                key={mg.id}
                onClick={() => navigate(`/muskel/${mg.id}`)}
                className="flex items-center justify-between border-b border-slate-700/60 py-1 text-left"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ background: colors[mg.id] }}
                  />
                  {mg.shortName}
                </span>
                <span className="text-slate-300">
                  {v === null ? '–' : `${v} ${METRIC_UNITS[metric]}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
