import { z } from 'zod'
import { CREW_STARS, PartyMode } from './data'
import type {
  RequestAddPlayer,
  RequestAnswerHtml,
  RequestClaimPartyStage,
  RequestFinishPartyGame,
  RequestGetGame,
  RequestKeyPress,
  RequestLinkPartyButton,
  RequestLosePlayer,
  RequestNewGame,
  RequestOpenParty,
  RequestPartyGames,
  RequestRemovePlayer,
  RequestSelectGame,
  RequestSelectPack,
  RequestSelectPlayer,
  RequestSelectQuestion,
  RequestSetLosePlayer,
  RequestSetPartyBots,
  RequestSetPartyHands,
  RequestSetScoreBig,
  RequestSetScoreLittle,
  RequestSetScorePlayer,
  RequestSetScoreValue,
  RequestSetVolumeSettings,
  RequestSetWinPlayer,
  RequestStartKeySearch,
  RequestUpdateMediaPlayer,
  RequestUpdatePlayer,
  RequestVoid,
  RequestWinPlayer,
} from './types'
import { isPackFileName } from './utils/packFiles'
import { PARTY_SEATS } from './utils/partySeats'

const id = z.string().max(100)
const name = z.string().trim().max(200)
const finiteNumber = z.number().finite()
const volume = z.number().int().min(0).max(100)
const keyboardKey = z.string().max(64)
const packFile = z.string().max(255).refine(isPackFileName, { message: 'Ожидается имя .siq-файла без пути' })

export const requestVoid: z.ZodType<RequestVoid> = z.object({})

export const requestGetGame: z.ZodType<RequestGetGame> = z.object({ gameId: id })
export const requestSelectGame: z.ZodType<RequestSelectGame> = z.object({ gameId: id })
export const requestNewGame: z.ZodType<RequestNewGame> = z.object({ gameName: name })
export const requestSelectPack: z.ZodType<RequestSelectPack> = z.object({ file: packFile })
export const requestSelectQuestion: z.ZodType<RequestSelectQuestion> = z.object({ questionId: id })

export const requestAddPlayer: z.ZodType<RequestAddPlayer> = z.object({
  name: name.optional(),
  keyboardKey: keyboardKey.optional(),
})
export const requestRemovePlayer: z.ZodType<RequestRemovePlayer> = z.object({ playerId: id })
export const requestUpdatePlayer: z.ZodType<RequestUpdatePlayer> = z.object({
  playerId: id,
  name,
  keyboardKey: keyboardKey.optional(),
  secondKey: keyboardKey.optional(),
})
export const requestStartKeySearch: z.ZodType<RequestStartKeySearch> = z.object({ playerId: id.optional(), isSecond: z.boolean().optional() })
export const requestSelectPlayer: z.ZodType<RequestSelectPlayer> = z.object({ playerId: id })
export const requestWinPlayer: z.ZodType<RequestWinPlayer> = z.object({ playerId: id })
export const requestLosePlayer: z.ZodType<RequestLosePlayer> = z.object({ playerId: id })
export const requestSetScorePlayer: z.ZodType<RequestSetScorePlayer> = z.object({ playerId: id, value: finiteNumber })
export const requestSetWinPlayer: z.ZodType<RequestSetWinPlayer> = z.object({ playerId: id, value: finiteNumber })
export const requestSetLosePlayer: z.ZodType<RequestSetLosePlayer> = z.object({ playerId: id, value: finiteNumber })

const partyGames = z.array(z.string().regex(/^[a-z]{1,30}$/)).max(100)
export const requestPartyGames: z.ZodType<RequestPartyGames> = z.object({ games: partyGames })
export const requestOpenParty: z.ZodType<RequestOpenParty> = z.object({ games: partyGames, mode: z.nativeEnum(PartyMode).optional() })
export const requestSetPartyHands: z.ZodType<RequestSetPartyHands> = z.object({ count: z.number().int().min(1).max(2) })
export const requestSetPartyBots: z.ZodType<RequestSetPartyBots> = z.object({ count: z.number().int().min(0).max(PARTY_SEATS) })
export const requestFinishPartyGame: z.ZodType<RequestFinishPartyGame> = z.object({
  stageId: id,
  step: z.number().int(),
  places: z.array(z.array(id).max(PARTY_SEATS)).max(PARTY_SEATS),
  notes: z.record(id, z.string().max(200)),
  team: z.object({ stars: z.number().int().min(0).max(CREW_STARS), note: z.string().max(200) }).optional(),
})
export const requestLinkPartyButton: z.ZodType<RequestLinkPartyButton> = z.object({ code: keyboardKey, nextCode: keyboardKey })
export const requestClaimPartyStage: z.ZodType<RequestClaimPartyStage> = z.object({ stageId: id, force: z.boolean().optional() })

export const requestSetScoreValue: z.ZodType<RequestSetScoreValue> = z.object({ value: finiteNumber })
export const requestSetScoreLittle: z.ZodType<RequestSetScoreLittle> = z.object({ value: finiteNumber })
export const requestSetScoreBig: z.ZodType<RequestSetScoreBig> = z.object({ value: finiteNumber })

export const requestKeyPress: z.ZodType<RequestKeyPress> = z.object({
  key: z.string().max(64),
  code: z.string().max(64),
})
export const requestAnswerHtml: z.ZodType<RequestAnswerHtml> = z.object({
  questionId: id,
  pageIndex: z.number().int().min(0),
  playerId: id,
  isRight: z.boolean(),
})
export const requestUpdateMediaPlayer: z.ZodType<RequestUpdateMediaPlayer> = z.object({
  time: finiteNumber.min(0),
  isPlaying: z.boolean(),
})
export const requestSetVolumeSettings: z.ZodType<RequestSetVolumeSettings> = z.object({
  player: volume,
  admin: volume,
})
