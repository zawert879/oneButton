export type PartyGameInfo = {
  id: string
  cat: string
  name: string
  key: string
  rule: string
}

export const GAMES: readonly PartyGameInfo[]
export const CATEGORIES: ReadonlyArray<{ id: string, name: string }>
export function gameById(id: string): PartyGameInfo | undefined
export function randomGames(count?: number, except?: readonly string[]): string[]
export function drawPreview(canvas: HTMLCanvasElement, id: string): void
