import fs from 'fs'
import path from 'path'
import { z } from 'zod'
import type { SavedPlayer } from '../entity/Player'
import { Roster } from '../entity/Roster'

const count = z.number().finite().default(0)

const savedPlayers = z.object({
  players: z.array(z.object({
    id: z.string().min(1).max(100),
    name: z.string().max(200).default(''),
    keyboardKey: z.string().max(64).default(''),
    secondKey: z.string().max(64).default(''),
    score: count,
    win: count,
    lose: count,
    partyScore: count,
  })),
})

const reason = (error: unknown): string => (error instanceof Error ? error.message : String(error))

export const brokenPlayersFile = (file: string): string => `${file}.broken`

export function readPlayers(file: string): SavedPlayer[] {
  if (!fs.existsSync(file)) {
    return []
  }

  try {
    return savedPlayers.parse(JSON.parse(fs.readFileSync(file, 'utf8'))).players
  } catch (error) {
    console.warn(`Не удалось прочитать игроков из ${file}:`, reason(error))
  }

  try {
    fs.renameSync(file, brokenPlayersFile(file))
  } catch (error) {
    console.warn(`Не удалось отложить повреждённый файл ${file}:`, reason(error))
  }

  return []
}

export function writePlayers(file: string, players: SavedPlayer[]) {
  const partial = `${file}.part`
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(partial, `${JSON.stringify({ players }, null, 2)}\n`)
    fs.renameSync(partial, file)
  } catch (error) {
    console.warn(`Не удалось сохранить игроков в ${file}:`, reason(error))
  }
}

export function openRoster(file: string): Roster {
  const roster = new Roster(readPlayers(file))
  let isScheduled = false
  roster.subscribe(() => {
    if (isScheduled) {
      return
    }

    isScheduled = true
    queueMicrotask(() => {
      isScheduled = false
      writePlayers(file, roster.players.map(player => player.toSaved()))
    })
  })
  return roster
}
