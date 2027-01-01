import type { Motion } from '../kit';
import { BAR_MOVES } from './bar';
import { FLOOR_MOVES } from './floor';
import { LEG_MOVES } from './legs';
import { PRESS } from './press';

export const MOVES: Record<string, () => Motion> = { ...PRESS, ...FLOOR_MOVES, ...BAR_MOVES, ...LEG_MOVES };
