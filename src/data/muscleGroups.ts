import type { MuscleGroup, MuscleGroupId } from '../types';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  { id: 'chest_upper', name: 'Obere Brust', shortName: 'O. Brust', views: ['front'] },
  { id: 'chest_mid', name: 'Mittlere Brust', shortName: 'M. Brust', views: ['front'] },
  { id: 'chest_lower', name: 'Untere Brust', shortName: 'U. Brust', views: ['front'] },
  { id: 'shoulder_front', name: 'Vordere Schulter', shortName: 'V. Schulter', views: ['front'] },
  { id: 'shoulder_side', name: 'Seitliche Schulter', shortName: 'S. Schulter', views: ['front', 'back'] },
  { id: 'shoulder_rear', name: 'Hintere Schulter', shortName: 'H. Schulter', views: ['back'] },
  { id: 'biceps', name: 'Bizeps', shortName: 'Bizeps', views: ['front'] },
  { id: 'triceps', name: 'Trizeps', shortName: 'Trizeps', views: ['back'] },
  { id: 'forearms', name: 'Unterarme', shortName: 'Unterarme', views: ['front', 'back'] },
  { id: 'traps', name: 'Trapezmuskel', shortName: 'Trapez', views: ['front', 'back'] },
  { id: 'lats', name: 'Latissimus', shortName: 'Lat', views: ['back'] },
  { id: 'upper_back', name: 'Oberer Rücken', shortName: 'O. Rücken', views: ['back'] },
  { id: 'lower_back', name: 'Unterer Rücken', shortName: 'U. Rücken', views: ['back'] },
  { id: 'abs', name: 'Bauchmuskulatur', shortName: 'Bauch', views: ['front'] },
  { id: 'glutes', name: 'Gesäßmuskulatur', shortName: 'Gesäß', views: ['back'] },
  { id: 'quads', name: 'Quadrizeps', shortName: 'Quadrizeps', views: ['front'] },
  { id: 'hamstrings', name: 'Hintere Oberschenkel', shortName: 'Beinbeuger', views: ['back'] },
  { id: 'adductors', name: 'Adduktoren/Abduktoren', shortName: 'Add./Abd.', views: ['front'] },
  { id: 'calves', name: 'Waden', shortName: 'Waden', views: ['front', 'back'] },
];

export const MUSCLE_GROUP_MAP: Record<MuscleGroupId, MuscleGroup> = Object.fromEntries(
  MUSCLE_GROUPS.map((m) => [m.id, m]),
) as Record<MuscleGroupId, MuscleGroup>;

export function muscleName(id: MuscleGroupId): string {
  return MUSCLE_GROUP_MAP[id]?.name ?? id;
}
