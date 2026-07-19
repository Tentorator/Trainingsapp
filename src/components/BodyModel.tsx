import type { MuscleGroupId } from '../types';
import {
  BACK_REGIONS, FRONT_REGIONS, HEAD, NEUTRAL_SHAPES, SILHOUETTE_PATHS,
} from './bodyPaths';

interface BodyModelProps {
  view: 'front' | 'back';
  /** Farbwert je Muskelgruppe (fehlend → grau) */
  colors: Partial<Record<MuscleGroupId, string>>;
  selected?: MuscleGroupId | null;
  onSelect?: (muscle: MuscleGroupId) => void;
  className?: string;
}

const NEUTRAL = '#334155';
const NO_DATA = '#475569';

export default function BodyModel({ view, colors, selected, onSelect, className }: BodyModelProps) {
  const regions = view === 'front' ? FRONT_REGIONS : BACK_REGIONS;

  return (
    <svg
      viewBox="0 0 220 460"
      className={className}
      role="img"
      aria-label={view === 'front' ? 'Körpermodell Vorderansicht' : 'Körpermodell Rückansicht'}
    >
      {/* Körpersilhouette */}
      <g fill="#324258" pointerEvents="none">
        {SILHOUETTE_PATHS.map((d, i) => (
          <g key={i}>
            <path d={d} />
            <path d={d} transform="translate(220,0) scale(-1,1)" />
          </g>
        ))}
      </g>

      {/* Neutrale Körperteile */}
      <g fill={NEUTRAL} pointerEvents="none">
        <circle cx={HEAD.cx} cy={HEAD.cy} r={HEAD.r} />
        {NEUTRAL_SHAPES.map((d, i) => (
          <g key={i}>
            <path d={d} />
            <path d={d} transform="translate(220,0) scale(-1,1)" />
          </g>
        ))}
      </g>

      {regions.map((region) => {
        const color = colors[region.muscle] ?? NO_DATA;
        const isSelected = selected === region.muscle;
        return (
          <g
            key={`${region.muscle}-${view}`}
            data-muscle={region.muscle}
            fill={color}
            className={`muscle-path ${isSelected ? 'selected' : ''}`}
            onClick={() => onSelect?.(region.muscle)}
            role="button"
            aria-label={region.muscle}
          >
            {region.paths.map((d, i) => (
              <path key={i} d={d} />
            ))}
            {region.mirrored &&
              region.paths.map((d, i) => (
                <path key={`m-${i}`} d={d} transform="translate(220,0) scale(-1,1)" />
              ))}
          </g>
        );
      })}
    </svg>
  );
}
