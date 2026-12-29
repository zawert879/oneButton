import { COL } from './theme'

const LETTERS = 'ABCDEFGHIJKL'

const emptyPlayer = i => ({
  id: null,
  code: `Key${LETTERS[i]}`,
  on: false,
  bot: false,
  second: false,
  name: '',
  score: 0,
  down: false,
  up: 0,
})

export const P = COL.map((_, i) => ({ i, ...emptyPlayer(i) }))

export const mainOf = p => (p.second && P.find(q => q.id === p.id && !q.second)) || p

export const clearPlayer = p => Object.assign(p, emptyPlayer(p.i))
