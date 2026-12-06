import type { ShapeKind } from '../domain/types';

export const SHAPE_KINDS = ['circle', 'oval', 'ovalw', 'rect', 'square', 'roundsq', 'triangle', 'bar', 'leaf', 'drop',
  'crescent', 'semicircle', 'mushroom', 'cloud', 'heart', 'chili', 'sprout', 'wave', 'can', 'carton', 'cup', 'jar', 'bread', 'box',
] as const satisfies readonly ShapeKind[];
