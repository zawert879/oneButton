import { CREW_FINALE, CREW_GAMES } from '@/data'
import { fit } from './core/draw'
import { mixed } from './core/math'
import { CREW_ROUNDS } from './crew/games'
import { GAMES } from './games'

export { GAMES }

export const CATEGORIES = [
  { id: 'live', name: 'Выжить' },
  { id: 'war', name: 'Битвы' },
  { id: 'race', name: 'Гонки' },
  { id: 'aim', name: 'Меткость' },
  { id: 'mind', name: 'Внимание' },
  { id: 'sly', name: 'Хитрость' },
  { id: 'team', name: 'Команды' },
]

export const CREW_CATEGORIES = [
  { id: 'ride', name: 'Один экипаж' },
  { id: 'body', name: 'Одно тело на двоих' },
  { id: 'thing', name: 'Общее дело' },
  { id: 'crowd', name: 'Всей толпой' },
]

export const TOGETHER = CREW_GAMES.flatMap(({ id, min, max }) => {
  const game = CREW_ROUNDS.find(item => item.id === id)
  return game ? [{ ...game, min, max }] : []
})

export const gameById = id => GAMES.find(game => game.id === id) ?? TOGETHER.find(game => game.id === id)

const EVENING_LENGTH = 8

export const randomGames = (count = EVENING_LENGTH, except = []) =>
  mixed(GAMES.map(game => game.id).filter(id => !except.includes(id))).slice(0, count)

const isFinale = id => id === CREW_FINALE

export const togetherGames = (count, players, except = []) => {
  const spare = mixed(TOGETHER.filter(game => !isFinale(game.id) && !except.includes(game.id)))
  const suits = game => players >= game.min && players <= game.max
  const isEnough = game => players >= game.min && players > game.max
  return [...spare.filter(suits), ...spare.filter(isEnough)].slice(0, count).map(game => game.id)
}

export const withFinale = games => (games.some(isFinale) ? [...games.filter(id => !isFinale(id)), CREW_FINALE] : games)

export const drawPreview = (canvas, id) => {
  const game = gameById(id)
  if (!game) return
  const c = fit(canvas, 320, 180)
  c.fillStyle = game.bg
  c.fillRect(0, 0, 320, 180)
  game.pic(c)
}
