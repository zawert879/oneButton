import { AckErrorCode, CREW_FINALE, CREW_GAMES, CREW_LIVES, Event, PartyMode, PartyPhase } from '../src/data'
import { Game } from '../src/entity/Game'
import type { Party } from '../src/entity/Party'
import type { EventUpdateParty } from '../src/types'
import { startServer, TestClient } from './helpers/server'

const TV = 'tv'

const minOf = (id: string): number => CREW_GAMES.find(game => game.id === id)?.min ?? 99

describe('the evening together', () => {
  let game: Game
  let party: Party

  const seats = (): string => party.state.seats.map(seat => (seat ? `${seat.name}${seat.isSecond ? '*' : ''}` : '.')).join(' ')

  const open = (players: string[], games: string[] = []) => {
    game = new Game('Тест')
    for (const [index, name] of players.entries()) {
      game.addPlayer({ name, keyboardKey: `Key${'ABCDEFGHIJKL'[index]}` })
    }

    game.openParty(games, PartyMode.Crew)
    party = game.requireParty()
    party.claimStage(TV, false)
  }

  const finish = (stars: number, note = '') => {
    party.finishGame({ stageId: TV, step: party.state.step, places: [], notes: {}, team: { stars, note } })
  }

  const play = (stars: number) => {
    expect(party.state.phase).toBe(PartyPhase.Intro)
    game.next()
    finish(stars, `звёзд: ${stars}`)
    expect(party.state.phase).toBe(PartyPhase.Result)
    game.next()
  }

  afterEach(() => {
    game.closeGame()
  })

  test('the server deals games that fit the company and ends with the finale', () => {
    open(['Аня', 'Боря'])
    expect(party.state).toMatchObject({ mode: PartyMode.Crew, phase: PartyPhase.Lobby, crew: { lives: CREW_LIVES, results: [] } })
    const { queue } = party.state
    expect(queue).toHaveLength(6)
    expect(new Set(queue).size).toBe(6)
    expect(queue.at(-1)).toBe(CREW_FINALE)
    expect(queue.every(id => minOf(id) === 2)).toBe(true)

    for (const [index, name] of ['Вера', 'Гена', 'Дима', 'Ева', 'Женя', 'Зоя', 'Ира'].entries()) {
      game.addPlayer({ name, keyboardKey: `Key${'CDEFGHI'[index]}` })
    }

    const { queue: bigger } = party.state
    expect(bigger.every(id => (CREW_GAMES.find(item => item.id === id)?.max ?? 0) >= 9)).toBe(true)
  })

  test('there are games for two and games that need more people', () => {
    expect(CREW_GAMES).toHaveLength(28)
    expect(new Set(CREW_GAMES.map(item => item.id)).size).toBe(28)
    expect(CREW_GAMES.filter(item => item.min > 2).map(item => item.id).sort()).toEqual(['alarm', 'bridge', 'count', 'fire', 'panzer', 'pirates', 'sub', 'train'])
  })

  test('a game that needs more people is replaced, not started', () => {
    open(['Аня', 'Боря'], ['pirates', 'rally'])
    expect(party.state.queue).toEqual(['pirates', 'rally'])
    game.next()
    expect(party.state.current).not.toBe('pirates')
    expect(minOf(party.state.current ?? '')).toBe(2)
    expect(party.state.queue).toEqual(['rally'])
  })

  test('when somebody leaves in the middle the rest of the list is fitted again', () => {
    open(['Аня', 'Боря', 'Вера', 'Гена'], ['rally', 'pirates'])
    game.next()
    expect(party.state).toMatchObject({ current: 'rally', queue: ['pirates'] })
    game.removePlayer(party.state.seats[3]?.id ?? '')
    play(3)
    expect(party.state.phase).toBe(PartyPhase.Intro)
    expect(party.state.current).not.toBe('pirates')
    expect(party.state.current).not.toBe('rally')
    expect(minOf(party.state.current ?? '')).toBeLessThanOrEqual(3)
  })

  test('stars are common, there are no bets and the personal score stays', () => {
    open(['Аня', 'Боря', 'Вера'], ['rally', 'sofa', 'robot'])
    game.getPlayer(party.state.seats[0]?.id ?? '')?.setPartyScore(12)
    game.next()
    play(2)
    play(0)
    play(3)
    expect(party.state).toMatchObject({
      phase: PartyPhase.Final,
      played: ['rally', 'sofa', 'robot'],
      results: [],
      crew: {
        lives: 2,
        results: [
          { game: 'rally', stars: 2, note: 'звёзд: 2' },
          { game: 'sofa', stars: 0, note: 'звёзд: 0' },
          { game: 'robot', stars: 3, note: 'звёзд: 3' },
        ],
      },
    })
    expect(game.players.map(player => player.partyScore)).toEqual([12, 0, 0])
  })

  test('the evening is over when the lives run out', () => {
    open(['Аня', 'Боря'], ['rally', 'sofa', 'maze', 'robot'])
    game.next()
    play(0)
    play(0)
    play(0)
    expect(party.state).toMatchObject({ phase: PartyPhase.Final, queue: [], crew: { lives: 0 } })
    game.openParty([], PartyMode.Crew)
    expect(party.state).toMatchObject({ phase: PartyPhase.Lobby, crew: { lives: CREW_LIVES, results: [] } })
    expect(party.state.queue).toHaveLength(6)
  })

  test('one person holds a button and takes another one', () => {
    open(['Аня', 'Боря'])
    party.linkButton('KeyA', 'KeyC')
    party.linkButton('KeyB', 'KeyA')
    party.linkButton('KeyZ', 'KeyD')
    expect(seats()).toBe('Аня Боря Аня* . . . . . . . . .')
    party.linkButton('KeyA', 'KeyF')
    expect(seats()).toBe('Аня Боря . . . Аня* . . . . . .')
    party.linkButton('KeyA', 'KeyF')
    expect(seats()).toBe('Аня Боря . . . . . . . . . .')

    party.linkButton('KeyA', 'KeyC')
    party.press('KeyC')
    expect(game.players).toHaveLength(2)
    party.press('KeyD')
    expect(seats()).toBe('Аня Боря Аня* Лайм . . . . . . . .')
  })

  test('the host gives everybody two buttons while there are enough', () => {
    open(['Аня', 'Боря', 'Вера'])
    party.setHands(2)
    expect(seats()).toBe('Аня Боря Вера Аня* Боря* Вера* . . . . . .')
    party.setBots(2)
    expect(seats()).toBe('Аня Боря Вера Аня* Боря* Вера* Бот 1 Бот 2 Бот 1* Бот 2* . .')
    party.setHands(1)
    expect(seats()).toBe('Аня Боря Вера . . . Бот 1 Бот 2 Бот 1* Бот 2* . .')
    party.setBots(0)
    for (let i = 0; i < 6; i++) {
      game.addPlayer({ name: `И${i}`, keyboardKey: `Key${'DEFGHI'[i]}` })
    }

    party.setHands(2)
    expect(seats()).toBe('Аня Боря Вера И0 И1 И2 И3 И4 И5 Аня* Боря* Вера*')
    game.addPlayer({ name: 'Лена', keyboardKey: 'KeyJ' })
    expect(seats()).toBe('Аня Боря Вера И0 И1 И2 И3 И4 И5 Лена Боря* Вера*')
  })

  test('the second button is any key, it stays with the player and may be changed', () => {
    game = new Game('Тест')
    const igor = game.addPlayer({ name: 'Игорь', keyboardKey: 'KeyA' })
    const nastya = game.addPlayer({ name: 'Настя', keyboardKey: 'Enter' })
    game.openParty(['rally'], PartyMode.Crew)
    party = game.requireParty()
    const codes = () => party.state.seats.flatMap(seat => (seat ? [`${seat.name}${seat.isSecond ? '*' : ''} ${seat.code}`] : []))
    party.linkButton('KeyA', 'KeyB')
    party.linkButton('Enter', 'Space')
    expect(codes().sort()).toEqual(['Игорь KeyA', 'Игорь* KeyB', 'Настя Enter', 'Настя* Space'])
    const taken = party.state.seats.map(seat => seat?.name)
    expect(taken.lastIndexOf('Настя')).toBe(taken.indexOf('Настя') + 1)
    party.linkButton('Enter', 'KeyB')
    party.linkButton('Enter', 'KeyA')
    party.linkButton('Enter', 'PageDown')
    expect(nastya.secondKey).toBe('Space')
    party.press('Space')
    expect(game.players).toHaveLength(2)

    game.updatePlayer(igor.id, 'Игорь', undefined, 'ArrowUp')
    expect(codes()).toContain('Игорь* ArrowUp')
    const take = (code: string) => () => {
      game.updatePlayer(igor.id, 'Игорь', undefined, code)
    }

    for (const code of ['Enter', 'Space', 'KeyA', 'PageDown']) {
      expect(take(code)).toThrow('Эта кнопка уже занята')
    }

    party.setHands(1)
    expect([igor.secondKey, nastya.secondKey]).toEqual(['', ''])
    party.setHands(2)
    expect([igor.secondKey, nastya.secondKey]).toEqual(['ArrowUp', 'Space'])
    game.openParty(['duck'])
    expect(codes()).toEqual(['Игорь KeyA', 'Настя Enter'])
    game.openParty(['rally'], PartyMode.Crew)
    expect(codes().sort()).toEqual(['Игорь KeyA', 'Игорь* ArrowUp', 'Настя Enter', 'Настя* Space'])
    game.updatePlayer(nastya.id, 'Настя', 'ArrowUp')
    expect([igor.secondKey, nastya.keyboardKey, nastya.secondKey]).toEqual(['', 'ArrowUp', 'Space'])
  })

  test('there is no room for a second button when all twelve are taken', () => {
    open(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'])
    party.linkButton('KeyA', 'Space')
    party.setHands(2)
    expect(game.players.every(player => player.secondKey === '')).toBe(true)
  })

  test('either button of a person says they are ready', () => {
    jest.useFakeTimers({ doNotFake: ['queueMicrotask'] })
    open(['Аня', 'Боря'], ['rally'])
    party.linkButton('KeyA', 'KeyC')
    game.next()
    jest.advanceTimersByTime(500)
    party.press('KeyC')
    expect(party.state.ready).toEqual([party.state.seats[0]?.id])
    party.press('KeyB')
    expect(party.state.phase).toBe(PartyPhase.Play)
    jest.useRealTimers()
  })

  test('two buttons are only for the evening together', () => {
    open(['Аня', 'Боря'])
    party.setHands(2)
    game.openParty(['duck'])
    expect(party.state).toMatchObject({ mode: PartyMode.Solo, crew: null, queue: ['duck'] })
    expect(seats()).toBe('Аня Боря . . . . . . . . . .')
    expect(() => {
      party.setHands(2)
    }).toThrow('только в режиме «Вместе»')
  })
})

describe('the evening together over the socket', () => {
  test('the host opens it, a TV without a token links buttons and reports stars', async () => {
    const server = await startServer({ env: { ADMIN_TOKEN: 'secret' } })
    const host = await new TestClient(server.base, { token: 'secret' }).connected()
    const tv = await new TestClient(server.base).connected()
    const gameId = server.app.defaultGame.id
    for (const client of [host, tv]) {
      // eslint-disable-next-line no-await-in-loop
      await client.request(Event.SelectGame, { gameId })
    }

    const wait = async (from: number, match: (party: NonNullable<EventUpdateParty['party']>) => boolean) => {
      const { party } = await tv.waitFor<EventUpdateParty>(Event.OnUpdateParty, { from, match: data => data.party !== null && match(data.party) })
      if (!party) {
        throw new Error('no party')
      }

      return party
    }

    let mark = tv.mark()
    expect((await host.ackError(Event.OpenParty, { games: [], mode: 'other' })).error).toBe(AckErrorCode.InvalidPayload)
    await host.request(Event.OpenParty, { games: ['rally'], mode: PartyMode.Crew })
    await tv.request(Event.ClaimPartyStage, { stageId: TV })
    await tv.request(Event.KeyPress, { key: 'a', code: 'KeyA' })
    await tv.request(Event.KeyPress, { key: 'b', code: 'KeyB' })
    await tv.request(Event.LinkPartyButton, { code: 'KeyA', nextCode: 'KeyD' })
    expect((await wait(mark, party => party.seats[3] !== null)).seats[3]).toMatchObject({ name: 'Вишня', code: 'KeyD', isSecond: true })
    expect((await tv.ackError(Event.SetPartyHands, { count: 2 })).error).toBe(AckErrorCode.Unauthorized)
    expect((await host.ackError(Event.SetPartyHands, { count: 3 })).error).toBe(AckErrorCode.InvalidPayload)

    mark = tv.mark()
    await host.request(Event.Next)
    await host.request(Event.Next)
    const { step } = await wait(mark, party => party.phase === PartyPhase.Play)
    const result = { stageId: TV, step, places: [], notes: {} }
    expect((await tv.ackError(Event.FinishPartyGame, { ...result, team: { stars: 4, note: '' } })).error).toBe(AckErrorCode.InvalidPayload)
    await tv.request(Event.FinishPartyGame, { ...result, team: { stars: 3, note: 'за 40 с' } })
    expect((await wait(mark, party => party.phase === PartyPhase.Result)).crew).toEqual({ lives: CREW_LIVES, results: [{ game: 'rally', stars: 3, note: 'за 40 с' }] })
    host.close()
    tv.close()
    await server.close()
  })
})
