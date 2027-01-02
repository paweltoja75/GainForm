import type { Motion } from '../kit';
import { BAR_MOVES } from './bar';
import { CARE } from './care';
import { CORE } from './core';
import { FLOOR_MOVES } from './floor';
import { FULL } from './full';
import { HINGE } from './hinge';
import { ISO } from './iso';
import { LEG_MOVES } from './legs';
import { PRESS } from './press';
import { PULL } from './pull';

export const MOVES: Record<string, () => Motion> = { ...PRESS, ...FLOOR_MOVES, ...BAR_MOVES, ...LEG_MOVES, ...HINGE, ...PULL, ...ISO, ...CORE, ...FULL, ...CARE };
