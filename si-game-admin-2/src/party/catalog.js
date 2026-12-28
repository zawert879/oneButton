import { fit } from './core/draw'
import { mixed } from './core/math'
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

export const gameById = id => GAMES.find(game => game.id === id)

const EVENING_LENGTH = 8

export const randomGames = (count = EVENING_LENGTH, except = []) =>
  mixed(GAMES.map(game => game.id).filter(id => !except.includes(id))).slice(0, count)

export const drawPreview = (canvas, id) => {
  const game = gameById(id)
  if (!game) return
  const c = fit(canvas, 320, 180)
  c.fillStyle = game.bg
  c.fillRect(0, 0, 320, 180)
  game.pic(c)
}
