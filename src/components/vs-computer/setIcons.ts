import { SETS } from '@/game/state'

/** The CellWithIcons codes for each set: 'o' per trio, '-' per straight. */
export const SET_ICONS = SETS.map(
  ({ trios, straights }) => 'o'.repeat(trios) + '-'.repeat(straights)
)
