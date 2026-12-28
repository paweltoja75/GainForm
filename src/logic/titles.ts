// Tytuły: nazwa odznaki, która ma co najmniej złoto. Wybiera się je w Rangach.
import { BADGES, type BadgeState } from '../data/badges';

const GOLD = 3;
export const titleBadges = (badges: BadgeState[]) => badges.filter(b => b.tier >= GOLD);
/** Zdobyty tytuł po id odznaki. Gdy odznaki już nie ma na złocie, tytułu też nie ma. */
export const titleName = (badges: BadgeState[], id?: string) => titleBadges(badges).find(b => b.badge.id === id)?.badge.name;
/** Tytuł znajomego przychodzi w karcie jako id odznaki. */
export const titleById = (id?: string) => BADGES.find(b => b.id === id)?.name;
