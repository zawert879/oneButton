import type { Player } from '@/types'

export type PartyPlayer = Pick<Player, 'id' | 'name' | 'keyboardKey' | 'partyScore'>

export type PartyOptions = {
  onAdd: (player: { name: string, keyboardKey: string }) => void
  onRename: (playerId: string, name: string) => void
  onRemove: (playerId: string) => void
  onReset: () => void
  onScores: (scores: Array<{ playerId: string, value: number }>) => void
  onExit: () => void
}

export type Party = {
  setPlayers: (players: readonly PartyPlayer[]) => void
  destroy: () => void
}

export function createParty(root: HTMLElement, options: PartyOptions): Party
