import { AckErrorCode, Event, PartyPhase, Screen } from '../src/data'
import { Game } from '../src/entity/Game'
import type { Party } from '../src/entity/Party'
import { GameEvent } from '../src/events'
import type { EventUpdateParty, PartyState, ResponseGetGame } from '../src/types'
import { assignSeats, seatCodes } from '../src/utils/partySeats'
import { startServer, TestClient, type TestServer } from './helpers/server'

const BET_MS = 20_000
const TV = 'tv'

const flush = async () => new Promise<void>(resolve => {
  queueMicrotask(resolve)
})

describe('party', () => {
  let game: Game
  let party: Party

  const names = (ids: string[]): string[] => ids.map(id => party.state.seats.find(seat => seat?.id === id)?.name ?? '?')
  const scores = (): string => party.state.seats.flatMap(seat => (seat ? [`${seat.name}: ${seat.score}`] : [])).join(', ')
  const idOf = (name: string): string => {
    const seat = party.state.seats.find(item => item?.name === name)
    if (!seat) {
      throw new Error(`no player ${name}`)
    }

    return seat.id
  }

  const targetOf = (name: string): string => names([party.state.bets.find(bet => bet.playerId === idOf(name))?.targetId ?? ''])[0]
  const betOn = (code: string, name: string, target: string) => {
    for (let i = 0; targetOf(name) !== target; i++) {
      expect(i).toBeLessThan(12)
      party.press(code)
    }
  }

  const finish = (places: string[][], notes = {}) => {
    party.finishGame({ stageId: TV, step: party.state.step, places: places.map(group => group.map(idOf)), notes })
  }

  const open = (games: string[], players: string[]) => {
    game = new Game('Тест')
    for (const [index, name] of players.entries()) {
      game.addPlayer({ name, keyboardKey: `Key${'ABCDEFGHIJKL'[index]}` })
    }

    game.openParty(games)
    party = game.requireParty()
    party.claimStage(TV, false)
  }

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['queueMicrotask'] })
  })

  afterEach(() => {
    game.closeGame()
    jest.useRealTimers()
  })

  test('the whole evening: intro, play, results, bets, final', () => {
    open(['duck', 'sumo'], ['Аня', 'Боря', 'Вера'])
    game.getPlayer(idOf('Аня'))?.setPartyScore(50)
    expect(game.getSnapshot().screenData).toMatchObject({ screen: Screen.Party, payload: { phase: PartyPhase.Lobby, queue: ['duck', 'sumo'] } })

    game.next()
    expect(party.state).toMatchObject({ phase: PartyPhase.Intro, current: 'duck', queue: ['sumo'], bets: [], msLeft: null })
    expect(scores()).toBe('Аня: 0, Боря: 0, Вера: 0')
    game.next()
    expect(party.state.phase).toBe(PartyPhase.Play)
    game.next()
    expect(party.state.phase).toBe(PartyPhase.Play)

    finish([['Боря'], ['Аня', 'Вера']], { [idOf('Боря')]: '4 утки' })
    expect(party.state).toMatchObject({ phase: PartyPhase.Result, current: 'duck', played: [] })
    expect(party.state.results.map(({ playerId, ...row }) => [names([playerId])[0], row])).toEqual([
      ['Боря', { place: 1, points: 10, bonus: 0, note: '4 утки' }],
      ['Аня', { place: 2, points: 7, bonus: 0, note: '' }],
      ['Вера', { place: 2, points: 7, bonus: 0, note: '' }],
    ])

    game.next()
    expect(party.state).toMatchObject({ phase: PartyPhase.Bet, current: 'sumo', played: ['duck'], queue: [], msLeft: BET_MS })
    betOn('KeyA', 'Аня', 'Вера')
    betOn('KeyB', 'Боря', 'Аня')
    jest.advanceTimersByTime(BET_MS - 1)
    expect(party.state).toMatchObject({ phase: PartyPhase.Bet, msLeft: 1 })
    jest.advanceTimersByTime(1)
    expect(party.state).toMatchObject({ phase: PartyPhase.Intro, current: 'sumo' })

    game.next()
    finish([['Вера'], ['Аня'], ['Боря']])
    expect(party.state.results.map(({ place, points, bonus }) => [place, points, bonus])).toEqual([[1, 10, 0], [2, 7, 1], [3, 5, 0]])
    expect(scores()).toBe('Аня: 15, Боря: 15, Вера: 17')
    game.next()
    expect(party.state).toMatchObject({ phase: PartyPhase.Final, current: null, played: ['duck', 'sumo'] })
    expect(() => {
      party.setGames(['duck'])
    }).toThrow('Игры уже закончились')

    game.openParty(['pie'])
    expect(party.state).toMatchObject({ phase: PartyPhase.Lobby, played: [], queue: ['pie'], results: [] })
    expect(game.players.map(player => [player.score, player.partyScore])).toEqual([[0, 15], [0, 15], [0, 17]])
  })

  test('a bet is always on a rival, the button goes round all of them', () => {
    open(['duck', 'sumo'], ['Аня', 'Боря', 'Вера', 'Гена'])
    game.next()
    game.next()
    finish([['Аня']])
    game.next()
    const { bets } = party.state
    expect(bets).toHaveLength(4)
    expect(bets.every(bet => bet.playerId !== bet.targetId)).toBe(true)

    const seen = [targetOf('Боря')]
    for (let i = 0; i < 3; i++) {
      party.press('KeyB')
      seen.push(targetOf('Боря'))
    }

    expect(new Set(seen)).toEqual(new Set(['Аня', 'Вера', 'Гена']))
    expect(seen[3]).toBe(seen[0])
    expect(party.state.bets.filter(bet => bet.playerId !== idOf('Боря'))).toEqual(bets.filter(bet => bet.playerId !== idOf('Боря')))
  })

  test('a player who leaves or comes during the bets changes only the bets they touch', () => {
    open(['duck', 'sumo'], ['Аня', 'Боря', 'Вера'])
    game.next()
    game.next()
    finish([['Аня']])
    game.next()
    betOn('KeyA', 'Аня', 'Боря')
    betOn('KeyC', 'Вера', 'Аня')
    game.removePlayer(idOf('Боря'))
    expect(party.state.bets).toHaveLength(2)
    expect([targetOf('Аня'), targetOf('Вера')]).toEqual(['Вера', 'Аня'])
    game.addPlayer({ name: 'Гена', keyboardKey: 'KeyD' })
    expect(party.state.bets).toHaveLength(3)
    expect([targetOf('Аня'), targetOf('Вера')]).toEqual(['Вера', 'Аня'])
  })

  test('two players have nobody to choose from, so there are no bets', () => {
    open(['duck', 'sumo'], ['Аня', 'Боря'])
    game.next()
    game.next()
    finish([['Аня'], ['Боря']])
    game.next()
    expect(party.state).toMatchObject({ phase: PartyPhase.Intro, current: 'sumo', bets: [] })
  })

  test('when everybody is ready the evening goes on without the host', () => {
    open(['duck'], ['Аня', 'Боря'])
    party.setBots(1)
    game.next()
    party.press('KeyA')
    expect(party.state.ready).toEqual([])
    jest.advanceTimersByTime(500)
    party.press('KeyA')
    party.press('KeyA')
    expect(party.state).toMatchObject({ phase: PartyPhase.Intro, ready: [idOf('Аня')] })
    party.press('KeyB')
    expect(party.state).toMatchObject({ phase: PartyPhase.Play, ready: [] })
    finish([['Бот 1'], ['Аня'], ['Боря']])
    expect(scores()).toBe('Аня: 7, Боря: 5, Бот 1: 10')
    jest.advanceTimersByTime(1600)
    party.press('KeyA')
    party.press('KeyB')
    expect(party.state.phase).toBe(PartyPhase.Final)
  })

  test('the host can change the rest of the list, skip and restart a game', () => {
    open(['duck', 'sumo', 'pie'], ['Аня', 'Боря', 'Вера'])
    game.next()
    party.setGames(['pie', 'duck', 'sumo', 'pie', 'cat'])
    expect(party.state.queue).toEqual(['pie', 'sumo', 'cat'])
    party.skipGame()
    expect(party.state).toMatchObject({ phase: PartyPhase.Intro, current: 'pie', played: [], queue: ['sumo', 'cat'] })
    game.next()
    const { step } = party.state
    party.restartGame()
    expect(party.state).toMatchObject({ phase: PartyPhase.Play, current: 'pie', step: step + 1 })
    party.finishGame({ stageId: TV, step, places: [[idOf('Аня')]], notes: {} })
    expect(party.state.phase).toBe(PartyPhase.Play)
    finish([['Аня']])
    party.skipGame()
    expect(party.state.phase).toBe(PartyPhase.Result)
    game.next()
    party.skipGame()
    expect(party.state).toMatchObject({ phase: PartyPhase.Bet, current: 'cat', played: ['pie'], queue: [], msLeft: BET_MS })
    party.skipGame()
    expect(party.state).toMatchObject({ phase: PartyPhase.Final, played: ['pie'] })
    jest.advanceTimersByTime(BET_MS * 2)
    expect(party.state.phase).toBe(PartyPhase.Final)
  })

  test('it does not start without players or games', () => {
    open([], ['Аня'])
    expect(() => {
      game.next()
    }).toThrow('Нужны хотя бы двое игроков')
    game.addPlayer({ name: 'Боря' })
    expect(() => {
      game.next()
    }).toThrow('Добавьте хотя бы одну игру')
  })

  test('a button in the lobby adds a player and takes the seat of a bot', async () => {
    open(['duck'], ['Аня'])
    party.setBots(2)
    expect(scores()).toBe('Аня: 0, Бот 1: 0, Бот 2: 0')
    game.playerUsedButton('KeyA')
    game.playerUsedButton('KeyB')
    game.playerUsedButton('KeyL')
    game.playerUsedButton('KeyZ')
    expect(party.state.seats.map(seat => seat?.name ?? '')).toEqual(['Аня', 'Тыква', 'Бот 2', '', '', '', '', '', '', '', '', 'Пломбир'])
    expect(game.players.map(player => player.keyboardKey)).toEqual(['KeyA', 'KeyB', 'KeyL'])
    expect(party.state.seats[2]).toMatchObject({ code: 'KeyC', isBot: true })
    await flush()
  })

  test('people take the seats before bots, the rest do not play', () => {
    open(['duck'], ['Аня'])
    party.setBots(12)
    expect(party.state.seats.filter(seat => seat?.isBot)).toHaveLength(11)
    for (let i = 0; i < 12; i++) {
      game.addPlayer({ name: `Игрок ${i}`, keyboardKey: `Digit${i}` })
    }

    expect(party.state.seats.some(seat => seat?.isBot)).toBe(false)
    expect(party.state.extraPlayers).toBe(1)
    game.next()
    game.next()
    finish([['Игрок 3']])
    expect(party.state.results.map(({ place, points }) => [place, points])).toEqual([[1, 10], ...Array.from({ length: 11 }, () => [2, 7])])
  })

  test('the players of a running game do not change, a removed one gets no result', () => {
    open(['duck'], ['Аня', 'Боря', 'Вера'])
    game.next()
    game.next()
    const { seats, step } = party.state
    const places = seats.flatMap(seat => (seat ? [[seat.id]] : []))
    game.removePlayer(idOf('Аня'))
    game.addPlayer({ name: 'Гена', keyboardKey: 'KeyA' })
    expect(party.state.seats).toEqual(seats)
    party.finishGame({ stageId: TV, step, places: [...places, ['nobody']], notes: {} })
    expect(party.state.results.map(({ playerId, points }) => [names([playerId])[0], points])).toEqual([['Боря', 10], ['Вера', 7]])
    expect(scores()).toBe('Гена: 0, Боря: 10, Вера: 7')
  })

  test('only the screen with the buttons reports the result', () => {
    open(['duck'], ['Аня', 'Боря'])
    game.next()
    game.next()
    const result = { stageId: TV, step: party.state.step, places: [[idOf('Аня')]], notes: {} }
    party.claimStage('second', false)
    party.finishGame({ ...result, stageId: 'second' })
    expect(party.state).toMatchObject({ phase: PartyPhase.Play, stageId: TV })
    party.claimStage('second', true)
    party.leaveStage(TV)
    expect(party.state.stageId).toBe('second')
    party.leaveStage('second')
    expect(party.state.stageId).toBeNull()
    party.finishGame(result)
    expect(party.state.phase).toBe(PartyPhase.Play)
    party.claimStage(TV, false)
    party.finishGame(result)
    expect(party.state.phase).toBe(PartyPhase.Result)
  })

  test('changes made together are pushed once, a closed party is silent', async () => {
    open(['duck', 'sumo'], ['Аня', 'Боря', 'Вера'])
    await flush()
    const pushes: Array<PartyPhase | null> = []
    game.on(GameEvent.UpdateParty, () => {
      pushes.push(game.party?.phase ?? null)
    })
    game.next()
    game.next()
    finish([['Аня'], ['Боря'], ['Вера']])
    await flush()
    expect(pushes).toEqual([PartyPhase.Result])
    game.next()
    await flush()
    game.closeParty()
    jest.advanceTimersByTime(BET_MS)
    await flush()
    expect(pushes).toEqual([PartyPhase.Result, PartyPhase.Bet, null])
    expect(game.screen).toBe(Screen.Initial)
    expect(() => game.requireParty()).toThrow('«Одна кнопка» не запущена')
    game.openParty(['duck'])
    game.closeGame()
    await flush()
    expect(pushes).toHaveLength(3)
  })
})

describe('party seats', () => {
  const player = (id: string, keyboardKey = '') => ({ id, keyboardKey })
  const ids = (seats: Array<{ id: string } | null>): string => seats.map(seat => seat?.id ?? '.').join('')

  test('a letter key gives its own seat, the others keep the previous one or take a free one', () => {
    const seats = assignSeats([player('1', 'Space'), player('2', 'KeyA'), player('3'), player('4', 'KeyA')], [null, null, null, '3'])
    expect(ids(seats)).toBe('2143........')
    expect(seatCodes(seats).slice(0, 5)).toEqual(['KeyA', 'Space', 'KeyC', 'KeyD', 'KeyE'])
  })
})

describe('party over the socket', () => {
  let server: TestServer
  let host: TestClient
  let tv: TestClient
  let gameId: string

  const phase = async (client: TestClient, from: number, expected: PartyPhase): Promise<PartyState> => {
    const { party } = await client.waitFor<EventUpdateParty>(Event.OnUpdateParty, { from, match: data => data.party?.phase === expected })
    if (!party) {
      throw new Error('no party')
    }

    return party
  }

  beforeEach(async () => {
    server = await startServer({ env: { ADMIN_TOKEN: 'secret' } })
    host = await new TestClient(server.base, { token: 'secret' }).connected()
    tv = await new TestClient(server.base).connected()
    gameId = server.app.defaultGame.id
    for (const client of [host, tv]) {
      // eslint-disable-next-line no-await-in-loop
      await client.request(Event.SelectGame, { gameId })
    }
  })

  afterEach(async () => {
    host.close()
    tv.close()
    await server.close()
  })

  test('the host leads, a TV without a token plays and reports', async () => {
    expect((await tv.ackError(Event.OpenParty, { games: ['duck'] })).error).toBe(AckErrorCode.Unauthorized)
    expect((await host.ackError(Event.OpenParty, { games: ['<b>'] })).error).toBe(AckErrorCode.InvalidPayload)
    expect((await host.ackError(Event.SkipPartyGame)).error).toBe(AckErrorCode.Failed)
    expect(await tv.request(Event.ClaimPartyStage, { stageId: TV })).toEqual({})

    let mark = tv.mark()
    expect(await host.request(Event.OpenParty, { games: ['duck'] })).toEqual({})
    await phase(tv, mark, PartyPhase.Lobby)
    await tv.request(Event.ClaimPartyStage, { stageId: TV })
    await tv.request(Event.KeyPress, { key: 'a', code: 'KeyA' })
    await host.request(Event.KeyPress, { key: 'b', code: 'KeyB' })

    mark = tv.mark()
    await host.request(Event.Next)
    await phase(tv, mark, PartyPhase.Intro)
    await host.request(Event.Next)
    const { step, seats, stageId } = await phase(tv, mark, PartyPhase.Play)
    expect(stageId).toBe(TV)
    const [first, second] = seats
    const result = { stageId: TV, step, places: [[second?.id], [first?.id]], notes: {} }
    mark = host.mark()
    await host.request(Event.FinishPartyGame, { ...result, stageId: 'other' })
    await tv.request(Event.FinishPartyGame, result)
    expect((await phase(host, mark, PartyPhase.Result)).seats.slice(0, 2)).toMatchObject([{ name: 'Вишня', score: 7 }, { name: 'Тыква', score: 10 }])

    mark = host.mark()
    tv.close()
    await host.waitFor<EventUpdateParty>(Event.OnUpdateParty, { from: mark, match: data => data.party?.stageId === null })
    await host.request(Event.CloseParty)
    await host.waitFor<EventUpdateParty>(Event.OnUpdateParty, { from: mark, match: data => data.party === null })
    expect((await host.request<ResponseGetGame>(Event.GetGame, { gameId })).screenData).toEqual({ screen: Screen.Initial, payload: {} })
  })
})
