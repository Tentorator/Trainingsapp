import type { MuscleGroupId } from '../types';

/**
 * SVG-Pfade des Körpermodells (viewBox 0 0 220 460).
 * Pfade sind für die linke Körperhälfte definiert und werden für die rechte
 * Seite gespiegelt (translate(220,0) scale(-1,1)). Zentrale Muskeln (Bauch,
 * Trapez hinten, unterer Rücken) sind als volle Formen ohne Spiegelung angelegt.
 */

export interface MuscleRegion {
  muscle: MuscleGroupId;
  /** Pfad(e) der linken Seite bzw. der Mitte */
  paths: string[];
  /** true → zusätzlich gespiegelt rendern */
  mirrored: boolean;
}

export const FRONT_REGIONS: MuscleRegion[] = [
  {
    muscle: 'traps',
    mirrored: true,
    paths: ['M100,45 L100,54 L79,58 Q88,48 100,45 Z'],
  },
  {
    muscle: 'shoulder_side',
    mirrored: true,
    paths: ['M76,54 Q61,58 57,74 Q56,80 58,85 L66,81 Q67,64 76,54 Z'],
  },
  {
    muscle: 'shoulder_front',
    mirrored: true,
    paths: ['M76,54 Q84,55 86,61 L81,84 Q73,85 66,81 Q67,64 76,54 Z'],
  },
  {
    muscle: 'chest_upper',
    mirrored: true,
    paths: ['M87,59 Q104,56 108,60 L108,73 Q97,75 88,71 Q85,64 87,59 Z'],
  },
  {
    muscle: 'chest_mid',
    mirrored: true,
    paths: ['M87,73 Q98,77 108,75 L108,91 Q97,95 86,88 Q85,79 87,73 Z'],
  },
  {
    muscle: 'chest_lower',
    mirrored: true,
    paths: ['M86,90 Q97,97 108,93 L108,99 Q101,109 90,101 Q86,96 86,90 Z'],
  },
  {
    muscle: 'biceps',
    mirrored: true,
    paths: ['M61,88 Q73,85 74,92 L71,124 Q65,129 59,122 Q57,101 61,88 Z'],
  },
  {
    muscle: 'forearms',
    mirrored: true,
    paths: ['M59,127 Q66,133 71,128 L69,168 Q65,177 61,169 L57,140 Z'],
  },
  {
    muscle: 'abs',
    mirrored: false,
    paths: [
      'M96,104 L108,102 L112,102 L124,104 Q127,140 120,165 Q110,173 100,165 Q93,140 96,104 Z',
    ],
  },
  {
    muscle: 'adductors',
    mirrored: true,
    paths: ['M108,172 L108,224 Q101,230 98,214 Q99,188 104,174 Z'],
  },
  {
    muscle: 'quads',
    mirrored: true,
    paths: [
      'M83,170 Q96,166 103,173 Q97,190 95,214 Q93,245 98,268 Q100,286 94,292 Q85,294 83,278 Q77,220 83,170 Z',
    ],
  },
  {
    muscle: 'calves',
    mirrored: true,
    paths: ['M88,301 Q101,298 102,309 Q105,340 98,377 Q90,384 87,369 Q83,330 88,301 Z'],
  },
];

export const BACK_REGIONS: MuscleRegion[] = [
  {
    muscle: 'traps',
    mirrored: false,
    paths: ['M110,44 L133,58 Q120,64 116,90 L110,99 L104,90 Q100,64 87,58 Z'],
  },
  {
    muscle: 'shoulder_side',
    mirrored: true,
    paths: ['M76,54 Q61,58 57,74 Q56,80 58,85 L66,81 Q67,64 76,54 Z'],
  },
  {
    muscle: 'shoulder_rear',
    mirrored: true,
    paths: ['M76,54 Q84,55 86,61 L81,84 Q73,85 66,81 Q67,64 76,54 Z'],
  },
  {
    muscle: 'upper_back',
    mirrored: true,
    paths: ['M87,61 Q98,68 102,90 L102,101 Q92,103 86,95 Q82,76 87,61 Z'],
  },
  {
    muscle: 'lats',
    mirrored: true,
    paths: ['M85,100 Q102,104 105,107 L105,150 Q95,142 89,126 Q85,112 85,100 Z'],
  },
  {
    muscle: 'lower_back',
    mirrored: false,
    paths: ['M99,131 L121,131 Q123,158 118,168 Q110,172 102,168 Q97,158 99,131 Z'],
  },
  {
    muscle: 'triceps',
    mirrored: true,
    paths: ['M61,88 Q73,85 74,92 L71,124 Q65,129 59,122 Q57,101 61,88 Z'],
  },
  {
    muscle: 'forearms',
    mirrored: true,
    paths: ['M59,127 Q66,133 71,128 L69,168 Q65,177 61,169 L57,140 Z'],
  },
  {
    muscle: 'glutes',
    mirrored: true,
    paths: ['M86,172 Q104,169 108,176 Q110,200 103,210 Q89,214 85,203 Q81,186 86,172 Z'],
  },
  {
    muscle: 'hamstrings',
    mirrored: true,
    paths: [
      'M85,214 Q97,218 104,214 Q106,245 101,268 Q100,286 94,292 Q86,293 84,278 Q81,245 85,214 Z',
    ],
  },
  {
    muscle: 'calves',
    mirrored: true,
    paths: ['M88,301 Q101,298 102,309 Q105,340 98,377 Q90,384 87,369 Q83,330 88,301 Z'],
  },
];

/**
 * Körpersilhouette als Hintergrund (linke Hälfte, wird gespiegelt).
 * Muskeln werden darüber gezeichnet.
 */
export const SILHOUETTE_PATHS: string[] = [
  // Rumpf + Becken
  'M110,50 L80,55 Q74,110 83,170 Q79,195 87,216 L110,216 Z',
  // Arm (Schulter bis Handgelenk)
  'M80,54 Q59,56 55,76 L53,155 Q53,186 63,190 Q72,191 72,170 L76,86 Z',
  // Bein (Hüfte bis Knöchel)
  'M83,168 L110,168 L110,216 L104,300 L99,396 Q93,403 88,396 L80,290 Z',
];

/** Neutrale Körperteile (Kopf, Hals, Hände, Knie, Füße) */
export const NEUTRAL_SHAPES: string[] = [
  // Hals
  'M101,38 L119,38 L119,52 L101,52 Z',
  // Hand
  'M56,172 Q68,170 69,178 Q70,190 63,193 Q55,192 55,182 Z',
  // Knie
  'M85,292 Q95,290 97,296 Q97,302 95,304 Q87,305 85,300 Z',
  // Fuß
  'M86,378 Q98,376 99,384 Q101,398 92,400 Q84,398 84,388 Z',
];

/** Der Kopf als Kreisparameter */
export const HEAD = { cx: 110, cy: 22, r: 16 };
