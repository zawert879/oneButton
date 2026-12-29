export type PartyGameInfo = {
  id: string
  cat: string
  name: string
  key: string
  rule: string
  min?: number
  max?: number
}

type PartyCategory = { id: string, name: string }

export const GAMES: readonly PartyGameInfo[]
export const TOGETHER: readonly PartyGameInfo[]
export const CATEGORIES: readonly PartyCategory[]
export const CREW_CATEGORIES: readonly PartyCategory[]
export function gameById(id: string): PartyGameInfo | undefined
export function randomGames(count?: number, except?: readonly string[]): string[]
export function togetherGames(count: number, players: number, except?: readonly string[]): string[]
export function withFinale(games: string[]): string[]
export function drawPreview(canvas: HTMLCanvasElement, id: string): void
