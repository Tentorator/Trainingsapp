import { useEffect, useRef, useState } from 'react';
import { parseGainsCsv } from '../lib/importCsv';
import { fullSync, useStore } from '../lib/store';
import { supabase, supabaseConfigured } from '../lib/supabase';
import type { Sex, TrainingGoal, TrainingLevel, UserProfile } from '../types';

const SEX_LABELS: Record<Sex, string> = { w: 'Weiblich', m: 'Männlich', d: 'Divers' };
const LEVEL_LABELS: Record<TrainingLevel, string> = {
  anfaenger: 'Anfänger:in',
  fortgeschritten: 'Fortgeschritten',
  sehr_fortgeschritten: 'Sehr fortgeschritten',
};
const GOAL_LABELS: Record<TrainingGoal, string> = {
  muskelaufbau: 'Muskelaufbau',
  kraft: 'Kraft',
  ausdauer: 'Ausdauer',
  allgemeine_fitness: 'Allgemeine Fitness',
};

export default function ProfilePage() {
  const { profile, setProfile, workouts, customExercises } = useStore();
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const csvRef = useRef<HTMLInputElement>(null);
  const [csvReport, setCsvReport] = useState<string | null>(null);

  function patch(p: Partial<UserProfile>) {
    setDraft((d) => ({ ...d, ...p }));
    setSaved(false);
  }

  function save() {
    setProfile(draft);
    setSaved(true);
  }

  function exportData() {
    const data = JSON.stringify({ workouts, customExercises, profile }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trainingsapp-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importData(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!Array.isArray(data.workouts)) throw new Error('ungültig');
        const state = useStore.getState();
        const merged = new Map(state.workouts.map((w) => [w.id, w]));
        for (const w of data.workouts) merged.set(w.id, w);
        const mergedEx = new Map(state.customExercises.map((e) => [e.id, e]));
        for (const e of data.customExercises ?? []) mergedEx.set(e.id, e);
        useStore.setState({
          workouts: [...merged.values()],
          customExercises: [...mergedEx.values()],
          profile: { ...state.profile, ...(data.profile ?? {}) },
        });
        alert(`Import erfolgreich: ${data.workouts.length} Trainings übernommen.`);
      } catch {
        alert('Import fehlgeschlagen – die Datei ist kein gültiger Trainingsapp-Export.');
      }
    };
    reader.readAsText(file);
  }

  function importCsv(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const state = useStore.getState();
        const result = parseGainsCsv(String(reader.result), state.allExercises());
        if (result.workouts.length === 0) {
          setCsvReport('Keine importierbaren Trainings in der Datei gefunden.');
          return;
        }
        for (const e of result.newExercises) {
          if (!state.customExercises.some((x) => x.id === e.id)) {
            state.addCustomExercise(e);
          }
        }
        let added = 0;
        let updated = 0;
        for (const w of result.workouts) {
          if (useStore.getState().workouts.some((x) => x.id === w.id)) {
            state.updateWorkout(w);
            updated++;
          } else {
            state.addWorkout(w);
            added++;
          }
        }
        let report =
          `Import erfolgreich: ${added} Trainings neu, ${updated} aktualisiert, ` +
          `${result.totalSets} Sätze übernommen.`;
        if (result.newExercises.length > 0) {
          report += ` ${result.newExercises.length} neue Übung(en) angelegt.`;
        }
        if (result.unassignedNames.length > 0) {
          report +=
            ` ⚠ Ohne Muskel-Zuordnung (fließen nicht in das Körpermodell ein): ` +
            result.unassignedNames.join(', ');
        }
        if (result.skippedRows > 0) {
          report += ` ${result.skippedRows} Zeile(n) übersprungen (z. B. Zeit- statt Wiederholungs-Sätze).`;
        }
        setCsvReport(report);
      } catch (e) {
        setCsvReport(`Import fehlgeschlagen: ${e instanceof Error ? e.message : 'unbekannter Fehler'}`);
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Profil</h1>

      <div className="rounded-xl bg-card p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-300">Persönliche Angaben</h2>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <Field label="Name (optional)">
            <input
              value={draft.name ?? ''}
              onChange={(e) => patch({ name: e.target.value || undefined })}
              className="w-full rounded-lg bg-card-2 px-3 py-2"
            />
          </Field>
          <Field label="Alter">
            <input
              type="number" inputMode="numeric" value={draft.age ?? ''}
              onChange={(e) => patch({ age: e.target.value ? +e.target.value : undefined })}
              className="w-full rounded-lg bg-card-2 px-3 py-2"
            />
          </Field>
          <Field label="Geschlecht">
            <select
              value={draft.sex ?? ''}
              onChange={(e) => patch({ sex: (e.target.value || undefined) as Sex | undefined })}
              className="w-full rounded-lg bg-card-2 px-3 py-2"
            >
              <option value="">– wählen –</option>
              {Object.entries(SEX_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Größe (cm)">
            <input
              type="number" inputMode="numeric" value={draft.heightCm ?? ''}
              onChange={(e) => patch({ heightCm: e.target.value ? +e.target.value : undefined })}
              className="w-full rounded-lg bg-card-2 px-3 py-2"
            />
          </Field>
          <Field label="Gewicht (kg)">
            <input
              type="number" inputMode="decimal" value={draft.weightKg ?? ''}
              onChange={(e) => patch({ weightKg: e.target.value ? +e.target.value : undefined })}
              className="w-full rounded-lg bg-card-2 px-3 py-2"
            />
          </Field>
          <Field label="Trainingsniveau">
            <select
              value={draft.level ?? ''}
              onChange={(e) => patch({ level: (e.target.value || undefined) as TrainingLevel | undefined })}
              className="w-full rounded-lg bg-card-2 px-3 py-2"
            >
              <option value="">– wählen –</option>
              {Object.entries(LEVEL_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Trainingsziel">
            <select
              value={draft.goal ?? ''}
              onChange={(e) => patch({ goal: (e.target.value || undefined) as TrainingGoal | undefined })}
              className="w-full rounded-lg bg-card-2 px-3 py-2"
            >
              <option value="">– wählen –</option>
              {Object.entries(GOAL_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Trainingserfahrung (Jahre)">
            <input
              type="number" inputMode="decimal" value={draft.experienceYears ?? ''}
              onChange={(e) =>
                patch({ experienceYears: e.target.value ? +e.target.value : undefined })
              }
              className="w-full rounded-lg bg-card-2 px-3 py-2"
            />
          </Field>
          <Field label="Sportart (optional)">
            <input
              value={draft.sport ?? ''}
              onChange={(e) => patch({ sport: e.target.value || undefined })}
              className="w-full rounded-lg bg-card-2 px-3 py-2"
            />
          </Field>
        </div>
        <button
          onClick={save}
          className="mt-4 w-full rounded-xl bg-accent py-2.5 font-semibold text-slate-900"
        >
          {saved ? 'Gespeichert ✓' : 'Profil speichern'}
        </button>
      </div>

      <AppearanceSection />

      <SyncSection />

      <div className="rounded-xl bg-card p-4">
        <h2 className="mb-2 text-sm font-semibold text-slate-300">Daten</h2>
        <p className="mb-3 text-xs text-slate-400">
          {workouts.length} Trainings gespeichert. Daten liegen lokal auf diesem Gerät
          {supabaseConfigured ? ' und werden mit der Cloud synchronisiert' : ''}.
        </p>
        <div className="flex gap-2">
          <button onClick={exportData} className="flex-1 rounded-lg bg-card-2 py-2 text-sm">
            Export (JSON)
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="flex-1 rounded-lg bg-card-2 py-2 text-sm"
          >
            Import
          </button>
          <input
            ref={fileRef} type="file" accept="application/json" className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importData(f);
              e.target.value = '';
            }}
          />
        </div>
        <button
          onClick={() => csvRef.current?.click()}
          className="mt-2 w-full rounded-lg bg-card-2 py-2 text-sm"
        >
          CSV aus alter Trainings-App importieren
        </button>
        <input
          ref={csvRef} type="file" accept=".csv,text/csv" className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importCsv(f);
            e.target.value = '';
          }}
        />
        {csvReport && (
          <p className="mt-2 rounded-lg bg-card-2/60 p-2 text-xs text-slate-300">{csvReport}</p>
        )}
      </div>

      <div className="rounded-xl bg-card p-4 text-xs text-slate-400">
        <h2 className="mb-1 text-sm font-semibold text-slate-300">Über diese App</h2>
        <p>
          Trainings-Tracking mit interaktivem Körpermodell (Issue #1). Installierbar als
          PWA: auf iPhone/iPad über „Teilen → Zum Home-Bildschirm", auf Windows über das
          Installations-Symbol in der Adressleiste. Apple-Health-Import und 3D-Modell
          sind als spätere Ausbaustufen vorgesehen.
        </p>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-slate-400">{label}</span>
      {children}
    </label>
  );
}

// ── Darstellung: Akzentfarbe ────────────────────────────────────────

const ACCENT_COLORS: { name: string; value: string }[] = [
  { name: 'Himmelblau', value: '#38bdf8' },
  { name: 'Grün', value: '#34d399' },
  { name: 'Violett', value: '#a78bfa' },
  { name: 'Orange', value: '#fb923c' },
  { name: 'Pink', value: '#f472b6' },
  { name: 'Türkis', value: '#2dd4bf' },
];

function AppearanceSection() {
  const accentColor = useStore((s) => s.accentColor);
  const setAccentColor = useStore((s) => s.setAccentColor);

  return (
    <div className="rounded-xl bg-card p-4">
      <h2 className="mb-2 text-sm font-semibold text-slate-300">Darstellung</h2>
      <p className="mb-3 text-xs text-slate-400">
        Akzentfarbe der App (Buttons, Tabs, Diagramme):
      </p>
      <div className="flex flex-wrap gap-3">
        {ACCENT_COLORS.map((c) => (
          <button
            key={c.value}
            onClick={() => setAccentColor(c.value)}
            aria-label={c.name}
            title={c.name}
            className={`h-10 w-10 rounded-full transition-transform ${
              accentColor === c.value
                ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-card'
                : 'opacity-80'
            }`}
            style={{ background: c.value }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Cloud-Sync (nur bei konfiguriertem Supabase) ────────────────────

function SyncSection() {
  const { userId, setUserId, syncState } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUserId(data.session?.user.id ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserId(session?.user.id ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [setUserId]);

  if (!supabaseConfigured) {
    return (
      <div className="rounded-xl bg-card p-4 text-xs text-slate-400">
        <h2 className="mb-1 text-sm font-semibold text-slate-300">Cloud-Sync</h2>
        <p>
          Nicht konfiguriert – die App läuft rein lokal. Um iPhone, iPad und Laptop zu
          synchronisieren, ein kostenloses Supabase-Projekt anlegen und die Keys als{' '}
          <code>VITE_SUPABASE_URL</code> / <code>VITE_SUPABASE_ANON_KEY</code> beim
          Deployment hinterlegen (Anleitung im README des Repositories).
        </p>
      </div>
    );
  }

  async function signIn(mode: 'in' | 'up') {
    if (!supabase || !email || !password) return;
    setBusy(true);
    setMessage(null);
    const { data, error } =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    if (mode === 'up' && !data.session) {
      setMessage('Registriert – bitte E-Mail bestätigen und dann anmelden.');
      return;
    }
    setUserId(data.session?.user.id ?? null);
    await fullSync();
    setMessage('Angemeldet und synchronisiert ✓');
  }

  return (
    <div className="rounded-xl bg-card p-4">
      <h2 className="mb-2 text-sm font-semibold text-slate-300">
        Cloud-Sync{' '}
        {syncState === 'syncing' && <span className="text-xs text-slate-400">(synchronisiert…)</span>}
        {syncState === 'error' && <span className="text-xs text-red-400">(Fehler)</span>}
      </h2>
      {userId ? (
        <div className="space-y-2 text-sm">
          <p className="text-slate-300">Angemeldet – Daten werden geräteübergreifend synchronisiert.</p>
          <div className="flex gap-2">
            <button
              onClick={() => fullSync()}
              className="flex-1 rounded-lg bg-card-2 py-2 text-sm"
            >
              Jetzt synchronisieren
            </button>
            <button
              onClick={async () => {
                await supabase?.auth.signOut();
                setUserId(null);
              }}
              className="flex-1 rounded-lg bg-card-2 py-2 text-sm text-red-300"
            >
              Abmelden
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="E-Mail" autoComplete="email"
            className="w-full rounded-lg bg-card-2 px-3 py-2 text-sm"
          />
          <input
            type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Passwort" autoComplete="current-password"
            className="w-full rounded-lg bg-card-2 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              onClick={() => signIn('in')} disabled={busy}
              className="flex-1 rounded-lg bg-accent py-2 text-sm font-semibold text-slate-900 disabled:opacity-40"
            >
              Anmelden
            </button>
            <button
              onClick={() => signIn('up')} disabled={busy}
              className="flex-1 rounded-lg bg-card-2 py-2 text-sm disabled:opacity-40"
            >
              Registrieren
            </button>
          </div>
        </div>
      )}
      {message && <p className="mt-2 text-xs text-slate-400">{message}</p>}
    </div>
  );
}
