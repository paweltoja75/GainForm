import type { Motion } from '../kit';
import { PRESS } from './press';

export const MOVES: Record<string, () => Motion> = { ...PRESS };
