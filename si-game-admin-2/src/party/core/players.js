import { slotCode } from '../slots'
import { COL, NAMES } from './theme'

const emptyPlayer = i => ({
  id: null,
  code: slotCode(i),
  on: false,
  bot: false,
  full: '',
  name: NAMES[i],
  score: 0,
  saved: null,
  down: false,
  up: 0,
})

export const P = COL.map((_, i) => ({ i, ...emptyPlayer(i) }))

export const clearPlayer = p => Object.assign(p, emptyPlayer(p.i))
