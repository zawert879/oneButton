import type { KeySearchState, Player } from "@/types"

export const searchedName = (players: Player[], id: string | null): string =>
  players.find(player => player.id === id)?.name.trim() || 'Игрок без имени'

export const takenText = ({ playerId, ownerId, isSecond }: KeySearchState, players: Player[]): string => {
  if (ownerId !== playerId) {
    return `Эта уже занята: ${searchedName(players, ownerId)}`
  }
  return isSecond ? 'Это твоя первая кнопка, нужна ещё одна' : 'Это твоя вторая кнопка, нужна ещё одна'
}

export const withoutKeyText = (players: Player[]): string => {
  const names = players.filter(player => !player.keyboardKey).map(player => searchedName(players, player.id))
  return names.length > 0 ? `Без кнопки: ${names.join(', ')}` : 'Кнопки есть у всех'
}
