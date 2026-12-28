import type { Player } from "@/types"

export const searchedName = (players: Player[], id: string | null): string =>
  players.find(player => player.id === id)?.name.trim() || 'Игрок без имени'

export const withoutKeyText = (players: Player[]): string => {
  const names = players.filter(player => !player.keyboardKey).map(player => searchedName(players, player.id))
  return names.length > 0 ? `Без кнопки: ${names.join(', ')}` : 'Кнопки есть у всех'
}
