import { PartyMode, PartyPhase } from '../data'
import type { PartyBet, PartyResultRow, PartyState, RequestFinishPartyGame } from '../types'
import { assignSeats, hasOwnSeat, PARTY_SEATS, seatCode, seatCodes, seatKey, secondSeatFor } from '../utils/partySeats'
import { Crew } from './Crew'
import { GameError } from './GameError'
import { NEXT_KEY } from './KeySearch'
import type { Player } from './Player'
import type { Roster } from './Roster'

const BET_MS = 20_000
const POINTS = [10, 7, 5, 4, 3, 2]
const BET_POINTS = 1
const MIN_PLAYERS = 2
const MIN_BETTORS = 3
const READY_DELAY_MS: Partial<Record<PartyPhase, number>> = {
  [PartyPhase.Intro]: 500,
  [PartyPhase.Result]: 1600,
}
const NAMES = ['Вишня', 'Тыква', 'Лимон', 'Лайм', 'Кактус', 'Тархун', 'Льдинка', 'Кит', 'Слива', 'Зефирка', 'Бублик', 'Пломбир']

type Bot = {
  id: string;
  name: string;
  score: number;
}

type Seat = {
  id: string;
  name: string;
  isBot: boolean;
  isSecond: boolean;
}

type Sitter = Seat & {
  keyboardKey: string;
}

const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)]

export class Party {
  private _phase = PartyPhase.Lobby
  private _step = 0
  private _phaseStartedAt = Date.now()
  private _seats: Array<Seat | null> = []
  private _codes: string[] = []
  private _extraPlayers = 0
  private _bots: Bot[] = []
  private _played: string[] = []
  private _current: string | null = null
  private _queue: string[] = []
  private readonly _ready = new Set<string>()
  private _bets: PartyBet[] = []
  private _results: PartyResultRow[] = []
  private _stageId: string | null = null
  private _betTimer: NodeJS.Timeout | null = null
  private _isUpdateScheduled = false
  private _isClosed = false
  private _crew: Crew | null = null
  private _isDealt = false
  private readonly _spareKeys = new Map<string, string>()

  constructor(private readonly _roster: Roster, private readonly _onUpdate: () => void) {
    this.updateSeats()
  }

  public get phase(): PartyPhase {
    return this._phase
  }

  public get hasSeconds(): boolean {
    return this._crew !== null
  }

  public get state(): PartyState {
    return {
      mode: this._crew ? PartyMode.Crew : PartyMode.Solo,
      phase: this._phase,
      step: this._step,
      seats: this._seats.map((seat, index) => seat && { ...seat, code: this._codes[index], score: this.scoreOf(seat.id) }),
      extraPlayers: this._extraPlayers,
      played: this._played,
      current: this._current,
      queue: this._queue,
      ready: [...this._ready],
      bets: this._bets,
      results: this._results,
      crew: this._crew?.state ?? null,
      msLeft: this._phase === PartyPhase.Bet ? Math.max(0, this._phaseStartedAt + BET_MS - Date.now()) : null,
      stageId: this._stageId,
    }
  }

  public open(games: string[], mode = PartyMode.Solo) {
    this._played = []
    this._current = null
    this._queue = [...new Set(games)]
    this._bets = []
    this._results = []
    if (mode === PartyMode.Crew) {
      this._crew ??= new Crew()
      this._crew.shuffle()
      this._crew.start()
    } else {
      this._crew = null
    }

    this._isDealt = this._crew !== null && games.length === 0
    this.enter(PartyPhase.Lobby)
    this.deal()
  }

  public close() {
    this._isClosed = true
    this.stopBetTimer()
  }

  public setGames(games: string[]) {
    if (this._phase === PartyPhase.Final) {
      throw new GameError('Игры уже закончились')
    }

    this._isDealt = false
    this._queue = [...new Set(games)].filter(id => id !== this._current)
    this.update()
  }

  public setHands(count: number) {
    this.requireCrew()
    const taken = this._seats.map(seat => (seat && !seat.isBot ? { id: seat.id } : null))
    for (const player of this.seatedPeople()) {
      if (count < 2) {
        this._spareKeys.set(player.id, player.secondKey)
        player.setSecondKey('')
      } else if (!player.secondKey) {
        const index = secondSeatFor(taken, player.id)
        const spare = this._spareKeys.get(player.id)
        if (index >= 0) {
          taken[index] = { id: player.id }
          player.setSecondKey(spare && !this._roster.keyOwner(spare) ? spare : this.freeLetter(index))
        }
      }
    }
  }

  public linkButton(code: string, nextCode: string) {
    const owner = this._seats[this._codes.indexOf(code)]
    const player = owner && this._roster.get(owner.id)
    if (!this._crew || this._phase !== PartyPhase.Lobby || !player || !nextCode || nextCode === NEXT_KEY || code === nextCode) {
      return
    }

    const hasRoom = player.secondKey !== '' || this._seats.some(item => !item || item.isBot)
    const seat = this._seats[this._codes.indexOf(nextCode)]
    if (seat?.isSecond && seat.id === player.id) {
      player.setSecondKey('')
    } else if (hasRoom && (!seat || seat.isBot) && !this._roster.keyOwner(nextCode)) {
      player.setSecondKey(nextCode)
    }
  }

  public setBots(count: number) {
    this._bots = this._bots.slice(0, count)
    while (this._bots.length < count) {
      this._bots.push(this.createBot())
    }

    this.onPlayersChange()
  }

  public next() {
    switch (this._phase) {
      case PartyPhase.Lobby: {
        this.start()
        break
      }

      case PartyPhase.Intro: {
        this.requirePlayers()
        this.enter(PartyPhase.Play)
        break
      }

      case PartyPhase.Result: {
        if (this._current) {
          this._played = [...this._played, this._current]
        }

        if (this._crew?.isLost) {
          this._queue = []
        }

        this.openNextGame()
        break
      }

      case PartyPhase.Bet: {
        this.enter(PartyPhase.Intro)
        break
      }

      default: {
        break
      }
    }
  }

  public skipGame() {
    if ([PartyPhase.Intro, PartyPhase.Play, PartyPhase.Bet].includes(this._phase)) {
      this.openNextGame()
    }
  }

  public restartGame() {
    if (this._phase === PartyPhase.Play) {
      this.enter(PartyPhase.Play)
    }
  }

  public finishGame({ stageId, step, places, notes, team }: RequestFinishPartyGame) {
    if (this._phase !== PartyPhase.Play || step !== this._step || stageId !== this._stageId) {
      return
    }

    if (this._crew) {
      this._crew.addResult(this._current ?? '', team ?? { stars: 0, note: '' })
      this.enter(PartyPhase.Result)
      return
    }

    const playerIds = this.seatedIds().filter(id => this.isPresent(id))
    const groups = places.map(group => group.filter(id => playerIds.includes(id))).filter(group => group.length > 0)
    const placed = new Set(groups.flat())
    const missing = playerIds.filter(id => !placed.has(id))
    if (missing.length > 0) {
      groups.push(missing)
    }

    const winners = groups[0] ?? []
    this._results = []
    for (const group of groups) {
      const ahead = this._results.length
      this._results.push(...group.map(playerId => ({
        playerId,
        place: ahead + 1,
        points: POINTS[ahead] ?? 1,
        bonus: this._bets.some(bet => bet.playerId === playerId && winners.includes(bet.targetId)) ? BET_POINTS : 0,
        note: notes[playerId] ?? '',
      })))
    }

    for (const { playerId, points, bonus } of this._results) {
      this.setScore(playerId, this.scoreOf(playerId) + points + bonus)
    }

    this.enter(PartyPhase.Result)
  }

  public press(code: string) {
    const index = this._codes.indexOf(code)
    if (index < 0) {
      return
    }

    const seat = this._seats[index]
    if (this._phase === PartyPhase.Lobby) {
      if (!seat || seat.isBot) {
        this.join(index, seat)
      }
    } else if (seat && !seat.isBot) {
      this.pressSeat(seat)
    }
  }

  public claimStage(id: string, isForced: boolean) {
    if (this._stageId !== id && (isForced || !this._stageId)) {
      this._stageId = id
      this.update()
    }
  }

  public leaveStage(id: string) {
    if (this._stageId === id) {
      this._stageId = null
      this.update()
    }
  }

  public onPlayersChange() {
    this.updateSeats()
    this.deal()
    if (this._phase === PartyPhase.Bet) {
      this.updateBets()
    }

    this.update()
  }

  private start() {
    this.requirePlayers()
    if (this._queue.length === 0) {
      throw new GameError('Добавьте хотя бы одну игру')
    }

    if (this._crew) {
      this._crew.start()
      if (this.fitQueue().length === 0) {
        throw new GameError('Для этих игр не хватает игроков')
      }
    } else {
      for (const id of [...this._roster.players, ...this._bots].map(player => player.id)) {
        this.setScore(id, 0)
      }
    }

    this.openNextGame()
  }

  private openNextGame() {
    const [current = null, ...queue] = this.fitQueue()
    this._current = current
    this._queue = queue
    this._bets = []
    if (!current) {
      this.enter(PartyPhase.Final)
      return
    }

    const isBet = !this._crew && this._played.length > 0 && this.seatedIds().length >= MIN_BETTORS
    this.enter(isBet ? PartyPhase.Bet : PartyPhase.Intro)
  }

  private deal() {
    if (this._crew && this._isDealt && this._phase === PartyPhase.Lobby) {
      this._queue = this._crew.deal(Math.max(MIN_PLAYERS, this.seatedIds().length))
    }
  }

  private fitQueue(): string[] {
    const used = [...this._played, ...(this._current ? [this._current] : [])]
    return this._crew ? this._crew.fit(this._queue, this.seatedIds().length, used) : this._queue
  }

  private enter(phase: PartyPhase) {
    this.stopBetTimer()
    this._phase = phase
    this._step += 1
    this._phaseStartedAt = Date.now()
    this._ready.clear()
    this.updateSeats()
    if (phase === PartyPhase.Bet) {
      this.updateBets()
      this._betTimer = setTimeout(() => {
        this.next()
      }, BET_MS)
    }

    this.update()
  }

  private stopBetTimer() {
    if (this._betTimer) {
      clearTimeout(this._betTimer)
      this._betTimer = null
    }
  }

  private join(index: number, seat: Seat | null) {
    if (seat && !seat.isSecond) {
      this._bots = this._bots.filter(bot => bot.id !== seat.id)
    }

    this._roster.add({ name: NAMES[index], keyboardKey: this._codes[index] })
  }

  private pressSeat({ id }: Seat) {
    if (this._phase === PartyPhase.Bet) {
      this.changeBet(id)
      return
    }

    const delay = READY_DELAY_MS[this._phase]
    if (delay === undefined || Date.now() - this._phaseStartedAt < delay || this._ready.has(id)) {
      return
    }

    this._ready.add(id)
    this.update()
    if (this._seats.every(seat => !seat || seat.isBot || this._ready.has(seat.id))) {
      this.next()
    }
  }

  private changeBet(playerId: string) {
    this._bets = this._bets.map(bet => {
      if (bet.playerId !== playerId) {
        return bet
      }

      const rivals = this.rivalsOf(playerId)
      return { playerId, targetId: rivals[(rivals.indexOf(bet.targetId) + 1) % rivals.length] }
    })
    this.update()
  }

  private updateBets() {
    this._bets = this.seatedIds().flatMap(playerId => {
      const rivals = this.rivalsOf(playerId)
      if (rivals.length === 0) {
        return []
      }

      const targetId = this._bets.find(bet => bet.playerId === playerId)?.targetId
      return [{ playerId, targetId: targetId && rivals.includes(targetId) ? targetId : pick(rivals) }]
    })
  }

  private updateSeats() {
    if (this._phase === PartyPhase.Play) {
      return
    }

    const people = this._roster.players
    const bots = this._bots.slice(0, Math.max(0, PARTY_SEATS - people.length))
    const sitters: Sitter[] = [
      ...people.map(({ id, name, keyboardKey }) => ({ id, name, keyboardKey, isBot: false, isSecond: false })),
      ...bots.map(({ id, name }) => ({ id, name, keyboardKey: '', isBot: true, isSecond: false })),
    ]
    const previous = this._seats.map(seat => seat && seatKey(seat))
    const seats = this._crew ? this.pairSeats(sitters, previous) : assignSeats(sitters, previous)
    const names = new Map(seats.flatMap((seat, index) => (seat && !seat.isSecond ? [[seat.id, seat.name.trim() || NAMES[index]]] : [])))
    this._codes = seatCodes(seats)
    this._seats = seats.map(seat => seat && { id: seat.id, name: names.get(seat.id) ?? '', isBot: seat.isBot, isSecond: seat.isSecond })
    this._extraPlayers = Math.max(0, people.length - PARTY_SEATS)
  }

  private pairSeats(sitters: Sitter[], previous: Array<string | null>): Array<Sitter | null> {
    const people = sitters.filter(sitter => !sitter.isBot)
    const bots = sitters.filter(sitter => sitter.isBot)
    const seconds = people
      .flatMap(sitter => {
        const code = this._roster.get(sitter.id)?.secondKey
        return code ? [{ ...sitter, keyboardKey: code, isSecond: true }] : []
      })
      .slice(0, Math.max(0, PARTY_SEATS - people.length))
    const seats = assignSeats([...people, ...seconds.filter(({ keyboardKey }) => hasOwnSeat(keyboardKey))], previous)
    for (const second of seconds.filter(({ keyboardKey }) => !hasOwnSeat(keyboardKey))) {
      seats[secondSeatFor(seats, second.id)] = second
    }

    for (const bot of bots) {
      const own = previous.indexOf(bot.id)
      const index = own >= 0 && !seats[own] ? own : seats.indexOf(null)
      if (index >= 0) {
        seats[index] = bot
      }
    }

    for (const bot of bots.filter(item => seats.includes(item))) {
      const index = secondSeatFor(seats, bot.id)
      if (index >= 0) {
        seats[index] = { ...bot, isSecond: true }
      }
    }

    return seats
  }

  private seatedPeople(): Player[] {
    return this._seats.flatMap(seat => (seat && !seat.isSecond ? this._roster.get(seat.id) ?? [] : []))
  }

  private freeLetter(index: number): string {
    const codes = [seatCode(index), ...this._seats.map((_, seat) => seatCode(seat))]
    return codes.find(code => !this._roster.keyOwner(code)) ?? ''
  }

  private createBot(): Bot {
    let number = 1
    while (this.findBot(`bot-${number}`)) {
      number += 1
    }

    return { id: `bot-${number}`, name: `Бот ${number}`, score: 0 }
  }

  private seatedIds(): string[] {
    return this._seats.flatMap(seat => (seat && !seat.isSecond ? [seat.id] : []))
  }

  private rivalsOf(playerId: string): string[] {
    return this.seatedIds().filter(id => id !== playerId)
  }

  private requirePlayers() {
    if (this.seatedIds().length < MIN_PLAYERS) {
      throw new GameError('Нужны хотя бы двое игроков')
    }
  }

  private requireCrew() {
    if (!this._crew) {
      throw new GameError('Две кнопки бывают только в режиме «Вместе»')
    }
  }

  private findBot(id: string): Bot | undefined {
    return this._bots.find(bot => bot.id === id)
  }

  private isPresent(id: string): boolean {
    return Boolean(this._roster.get(id) ?? this.findBot(id))
  }

  private scoreOf(id: string): number {
    return this._roster.get(id)?.partyScore ?? this.findBot(id)?.score ?? 0
  }

  private setScore(id: string, value: number) {
    if (this.scoreOf(id) === value) {
      return
    }

    this._roster.get(id)?.setPartyScore(value)
    const bot = this.findBot(id)
    if (bot) {
      bot.score = value
    }
  }

  private update() {
    if (this._isUpdateScheduled) {
      return
    }

    this._isUpdateScheduled = true
    queueMicrotask(() => {
      this._isUpdateScheduled = false
      if (!this._isClosed) {
        this._onUpdate()
      }
    })
  }
}
