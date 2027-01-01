import type { Motion } from '../kit';
import { FLOOR_MOVES } from './floor';
import { PRESS } from './press';

export const MOVES: Record<string, () => Motion> = { ...PRESS, ...FLOOR_MOVES };
